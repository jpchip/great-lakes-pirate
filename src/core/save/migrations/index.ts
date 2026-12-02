import sitesJson from '../../../../data/sites.json';
import startersJson from '../../../../data/starters.json';
import structuresJson from '../../../../data/structures.json';
import { Rng, type RngState } from '../../rng';

/**
 * Save migrations (plan 16 §7).
 *
 * `migrations[n]` upgrades a WorldState payload from saveVersion n to n + 1.
 * Bump CURRENT_SAVE_VERSION on any WorldState schema change, add the migration
 * here, and add a fixture at tests/fixtures/saves/v<n+1>.json.
 *
 * Migrations work on plain JSON so core/ stays independent of sim/ types.
 */

export type SavePayload = Record<string, unknown>;
export type Migration = (state: SavePayload) => SavePayload;

export const CURRENT_SAVE_VERSION = 10;

/** Hours of weather a migrated save catches up on at load, like a new run's spin-up. */
const WEATHER_SPIN_UP_HOURS = 48;

/**
 * v1 → v2 (plan 04 §24): the S9 weather joins `environment`. A Phase 1 save has no
 * weather, so it gets an empty sky set two game days in the past, with its own random
 * stream derived from the run's. The game brings it up to the present on load, so the
 * player sails into weather that formed while they were away.
 */
function addWeather(state: SavePayload): SavePayload {
  const env = state['environment'] as SavePayload & {
    clock: { gameSeconds: number };
    rng: RngState;
  };
  // A copy of the run's stream: the run's own sequence is left exactly where it was.
  const weatherRng = Rng.fromSeed(`weather:${Rng.fromState(env.rng).nextUint32()}`);
  const noiseSeed = weatherRng.nextUint32();
  return {
    ...state,
    environment: {
      ...env,
      weather: {
        rng: weatherRng.getState(),
        noiseSeed,
        nextId: 1,
        tickSeconds: env.clock.gameSeconds - WEATHER_SPIN_UP_HOURS * 3600,
        systems: [],
        fogBanks: [],
      },
    },
  };
}

/**
 * v2 → v3 (plan 03 §20, Phase 3 piece A): `player.location` joins the save. Every Phase 2
 * run was in the Apostles, and none saved where the ship was, so a migrated run starts
 * at the Apostles spawn, as a reload always did before.
 */
function addLocation(state: SavePayload): SavePayload {
  const player = (state['player'] ?? {}) as SavePayload;
  return { ...state, player: { ...player, location: { mode: 'zone', zoneId: 'zone.apostles' } } };
}

/**
 * v3 → v4 (plan 03 §20, Phase 3 piece D): the `voyage` slice joins the save. A v3 run
 * saved on the chart had no voyage to keep (the chart wasn't in the game yet), so every
 * migrated run has none.
 */
function addVoyage(state: SavePayload): SavePayload {
  return { ...state, voyage: null };
}

/**
 * v4 → v5 (plan 05 §16, Phase 4 piece A): the economy joins the save. A 0.3.0 run gets a
 * default Deckhand captain (plan 12 §2.2: $150 and some rope and canvas) where it was
 * saved, and no market state: the sim fills every port's stock at its seasonal target
 * on load (`syncMarkets`), so this stays plain JSON.
 */
function addEconomy(state: SavePayload): SavePayload {
  const player = (state['player'] ?? {}) as SavePayload;
  return {
    ...state,
    player: {
      ...player,
      captain: { name: 'Captain', shipName: 'Schooner', background: 'deckhand' },
      purse: 15_000,
      cargo: [{ good: 'good.rope_canvas', qty: 5 }],
    },
    markets: {},
  };
}

/**
 * v5 → v6 (plan 05 §4.3, §7, Phase 4 piece B): price knowledge and the ship's stores
 * join the save. A migrated run knows no prices yet (it learns them at its next market)
 * and has empty lockers.
 */
function addKnowledge(state: SavePayload): SavePayload {
  const player = (state['player'] ?? {}) as SavePayload;
  return { ...state, player: { ...player, stores: {} }, knowledge: { prices: {} } };
}

/**
 * v6 → v7 (plan 06 §10, Phase 5 piece A): the law joins the save. A 0.4.0 run is Clean in
 * every region and unknown, on her first hull as the law knows it, with no reports on
 * their way and out of jail. Phase 4's crimes raised events nothing heard, so there's
 * nothing to carry over.
 */
function addLaw(state: SavePayload): SavePayload {
  const player = (state['player'] ?? {}) as SavePayload & {
    captain?: { shipName?: string };
    ship?: { classId?: string };
  };
  const env = (state['environment'] ?? {}) as { clock?: { gameSeconds?: number } };
  return {
    ...state,
    wanted: {},
    fame: { value: 0 },
    profiles: {
      ship: {
        hull: 1,
        classId: player.ship?.classId ?? 'ship.t1_schooner',
        name: player.captain?.shipName ?? 'Schooner',
        since: env.clock?.gameSeconds ?? 0,
      },
    },
    reports: { nextId: 1, inProgress: [], crimes: [] },
    jail: null,
  };
}

/**
 * v7 → v8 (plan 07 §10, Phase 6 piece A): guns and powder join the save. A 0.5.0 run
 * carries small arms only (plan 07 §14.5), mounts no ship's guns and has no loose powder:
 * any kegs of powder and shot she has stay in the hold as cargo. A run whose ship isn't
 * in the save yet gets her whole on load.
 */
function addWeapons(state: SavePayload): SavePayload {
  const player = (state['player'] ?? {}) as SavePayload & { ship?: SavePayload };
  const ship = player.ship
    ? { ...player.ship, weapons: [{ weapon: 'weapon.rifle', mount: 'hand' }] }
    : undefined;
  return {
    ...state,
    player: { ...player, ...(ship ? { ship } : {}), ammo: { charges: 0 } },
  };
}

/**
 * v8 → v9 (plan 08 §20, Phase 7 piece A): going ashore joins the save. Every 0.6.0 run
 * was aboard, at full health (nothing hurt the captain's body yet), with the boat stowed.
 */
function addAshore(state: SavePayload): SavePayload {
  const player = (state['player'] ?? {}) as SavePayload;
  return {
    ...state,
    player: { ...player, health: 100, ashore: null, rowboat: { state: 'stowed' } },
  };
}

interface PackedJson {
  palette: string[];
  built: number[];
  planned: number[];
}

/**
 * A site's starter layout laid at its corner cell, and its short pier at its own (Phase 8
 * piece C), from the data files as plain JSON: what `starterLayout` gives a new claim.
 */
function starterFor(siteId: string): PackedJson {
  type At = { id: string; col: number; row: number };
  const sites = sitesJson as { id: string; starter?: At; pier?: At }[];
  const starters = startersJson as { id: string; layout: PackedJson }[];
  const props = new Set(
    (structuresJson as { id: string; placement: string }[])
      .filter((s) => s.placement === 'prop')
      .map((s) => s.id),
  );
  const site = sites.find((s) => s.id === siteId);
  const laid = (at: At): PackedJson => {
    const layout = starters.find((s) => s.id === at.id)?.layout;
    if (!layout) return { palette: [], built: [], planned: [] };
    const shift = (a: number[]): number[] => {
      const out = [...a];
      for (let i = 0; i + 7 <= out.length; i += 7) {
        const k = props.has(layout.palette[out[i] ?? -1] ?? '') ? 8 : 1; // props step 0.25 m
        out[i + 1] = (out[i + 1] ?? 0) + at.col * k;
        out[i + 2] = (out[i + 2] ?? 0) + at.row * k;
      }
      return out;
    };
    return {
      palette: [...layout.palette],
      built: shift(layout.built),
      planned: shift(layout.planned),
    };
  };
  const shack = laid(site?.starter ?? { id: 'starter.shack', col: 1, row: 1 });
  if (!site?.pier) return shack;
  // The pier's pieces after the shack's, the palette shared (grid.ts `mergeLayouts`).
  const pier = laid(site.pier);
  // The shack's door steps give way where the pier's landing steps already stand.
  const taken = new Set<string>();
  for (let i = 0; i + 7 <= pier.built.length; i += 7)
    taken.add(`${pier.built[i + 1]},${pier.built[i + 2]},${pier.built[i + 3]}`);
  shack.built = shack.built.filter(
    (_, j) =>
      shack.palette[shack.built[j - (j % 7)] ?? -1] !== 'build.foundation_stairs' ||
      !taken.has(
        `${shack.built[j - (j % 7) + 1]},${shack.built[j - (j % 7) + 2]},${shack.built[j - (j % 7) + 3]}`,
      ),
  );
  const palette = [...shack.palette];
  const remap = (a: number[]): number[] => {
    const out = [...a];
    for (let i = 0; i + 7 <= out.length; i += 7) {
      const id = pier.palette[out[i] ?? -1] ?? '';
      let k = palette.indexOf(id);
      if (k < 0) k = palette.push(id) - 1;
      out[i] = k;
    }
    return out;
  };
  return {
    palette,
    built: [...shack.built, ...remap(pier.built)],
    planned: [...shack.planned, ...remap(pier.planned)],
  };
}

/**
 * v9 → v10 (plan 09 §16.4, Phase 8 piece A): hideouts become grid pieces. Phase 4's Stockton
 * stash was a fixed prefab (a shack, a 40 CU storage shed and a strongbox); each hideout a
 * run has gets its site's pre-built starter (data/starters.json), whose shelving holds the
 * same 40 CU and whose strongbox keeps the cash, so nothing stored is lost. The starter is
 * read from the data at migration time, so a migrated run gets the shack a new run would.
 */
function addHideoutPieces(state: SavePayload): SavePayload {
  const hideouts = state['hideouts'] as
    Record<string, SavePayload & { siteId: string }> | undefined;
  if (!hideouts) return state;
  const out: Record<string, SavePayload> = {};
  for (const [id, h] of Object.entries(hideouts)) {
    out[id] = { ...h, layout: h['layout'] ?? starterFor(h.siteId) };
  }
  return { ...state, hideouts: out };
}

export const migrations: Readonly<Record<number, Migration>> = {
  1: addWeather,
  2: addLocation,
  3: addVoyage,
  4: addEconomy,
  5: addKnowledge,
  6: addLaw,
  7: addWeapons,
  8: addAshore,
  9: addHideoutPieces,
};
