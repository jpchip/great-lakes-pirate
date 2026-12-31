import { Rng } from '../../core/rng';
import { dayAndHour } from '../../core/time';
import type { LighthouseDef } from '../../../data/schemas/lighthouses';
import type { LightStationRules } from '../../../data/schemas/light_stations';
import {
  STATION_RULES,
  houseCash,
  houseStocked,
  lampOut,
  living,
  logbookHere,
  logSighting,
  loggedTie,
  noteLoneDeath,
  oilLeft,
  onDuty,
  stationKeepers,
  welcomeAt,
  type PlacedPoint,
  type PlacedStation,
} from '../../sim/light-stations';
import type { LightStationState } from '../../sim/world-state';
import type { PlacedResident } from '../../sim/islands/on-foot';
import type { Identification, Witness } from '../../sim/law/witness';
import { footToolsHud, type FootToolsSnapshot } from '../../ui/hud/foot-tools-model';
import type { AshoreScene } from './ashore-scene';
import { CONDUCT_WORDS, isNight, type Conduct, type ConductReason } from './conduct';
import { DEFAULT_CONTROLLER, type CharacterState, type ControllerParams } from './controller';
import { createFootLaw, nextDawn, type FootLawHooks } from './foot-law';
import { compileNpcs, gameNpcs, type GuardSpawn, type NpcDefs, type Route } from './guards';
import type { Crate } from './heist';
import { LampSet } from './light';
import { NavGrid, type NavQuery, type XZ } from './nav';
import {
  LocalNavs,
  ownName,
  residentGrids,
  residentLine,
  talkedOut,
  residentSpawns,
  residentsAbout,
  residentToTalk,
  residentYard,
  syncResidentFates,
  type ResidentFate,
} from './residents';
import { createStealth, isDown, type Guard } from './stealth';
import { createTools, gameTools, type Pockets, type ToolContext } from './tools';
import { skyAt, type Watch, type WatchConditions } from './watch';

/**
 * A lighthouse station on foot (plan 11 §10, §18.4 piece H; plan 06 §6.2): the keepers who
 * live there walking the station by day and keeping the lamp by night, and what you can
 * do there. It answers the district watch's `Watch`, so the tool belt, the HUD's prompt,
 * the stealth readout and the voices work here as they do in Bayfield.
 *
 * - **Keepers** are guards on the watch's machinery: they see and hear as the watch does,
 *   don't chase, and report as their station's reporting speed says. By day every keeper
 *   at his post walks the station; by night the one on watch keeps the lantern room and
 *   the rest are asleep in the house.
 * - **The tower:** F at its door climbs the stair (a skeleton tower's ladder) to the
 *   gallery, and F there, looking away from the lamp, comes down again.
 * - **The lamp:** at night, looking at it from the gallery, hold F to put it out (crime
 *   `crime.light_doused`); out, hold F to light it. A keeper at his post lights it again
 *   after a while (`settleStation`).
 * - **The oil house:** kerosene, a can at a time in your arms to the boat, hot.
 * - **The house:** the keepers' savings, the logbook (read, or taken), and at night the
 *   keepers asleep there, tied up where they lie with a rope apiece.
 * - **Day visits:** at low Wanted a keeper welcomes you by day: F, face to face, talks of
 *   the weather and the ships, and lets you look at the log.
 * - **What becomes of a keeper** (coshed, tied, drunk, bribed or killed) is the save's,
 *   so the light at sea goes unwatched, and dark when doused, until he's back.
 * - **The island's residents** (piece Q): with the rest of the island walkable round the
 *   station, its fishermen and farmers are out on their rounds by day on the same
 *   machinery, and what they see goes to the law as the keepers' word does.
 */

export interface StationHooks {
  /** A can of kerosene into the hold, hot; the refusal if it won't go. */
  stow(crate: Crate): string | undefined;
  /** A shipping line from the log: the next sailings the keepers have noted. */
  schedule(): string | undefined;
  /** The keepers' weather: what the glass and the sky say for tomorrow. */
  weather(): string;
  notice(text: string): void;
  /** Cash found (the logbook line and the stats). */
  found?(cents: number): void;
  /** Something at the station changed (a lamp out or lit): the light at sea redraws. */
  changed?(): void;
  /**
   * The log read or taken (Phase 9 piece O): the shoals and wrecks it notes go on your
   * chart; the line to add, when there were any new.
   */
  logbook?(): string | undefined;
  /** Something done at the station, heard (Phase 9 piece J). */
  sound?(cue: StationCue): void;
}

/** What the station's sounds play for (piece J). */
export type StationCue =
  'light' | 'douse' | 'climb' | 'talk' | 'oil' | 'tie' | 'search' | 'logbook' | 'stow';

/**
 * What the station's beds read each frame (piece J), offsets from you in meters: the lamp
 * (its clockwork turns while it burns at night), and the house with any keepers asleep in it.
 */
export interface StationSoundView {
  lamp: { dx: number; dy: number; dz: number };
  turning: boolean;
  aloft: boolean;
  house: { dx: number; dy: number; dz: number };
  sleepers: number;
  carrying: boolean;
}

export interface StationWatchOptions {
  station: PlacedStation;
  scene: AshoreScene;
  /** The save's record for this light (made if absent). */
  record(): LightStationState;
  conditions(): WatchConditions;
  /** The keeper's key is yours (a find's `rewards.key`): he welcomes you by day whatever you're wanted for. */
  keyed?(): boolean;
  tier: number;
  seed: string;
  runSeed(): number;
  pockets: Pockets;
  hasWeapon?(id: string): boolean;
  law?: FootLawHooks & { region(): string };
  hooks: StationHooks;
  rules?: LightStationRules;
  /** Overrides conduct when it returns a value (the dev hook `__glpFoot.suspect`). */
  suspect?(): boolean | undefined;
  /** The island's residents (piece Q): on their rounds by day, seeing and reporting. */
  residents?: readonly PlacedResident[];
  /** Their fates in the save (`residents`), made if absent. */
  residentFates?(): Record<string, ResidentFate>;
}

/** What F does at the station now. */
export interface StationOffer {
  label: string;
  ok: boolean;
  why?: string;
  holdS: number;
  act(): void;
}

export interface StationOnFoot {
  readonly station: PlacedStation;
  /** The can of kerosene in your arms. */
  readonly carrying: Crate | undefined;
  /** Cans of kerosene you've set down on the island, in the pad's local meters. */
  readonly dropped: readonly (Crate & { x: number; y: number; z: number; heading: number })[];
  offer(player: CharacterState): StationOffer | undefined;
  /** At the rowboat with a can: put it in the hold. */
  boatPrompt(): { text: string; act(): void } | undefined;
  /** Up on the gallery. */
  aloft(player: CharacterState): boolean;
  /** What the station's beds read (piece J). */
  sound(player: CharacterState): StationSoundView;
}

/** What a keeper reads in his glass for tomorrow (plan 11 §10: weather knowledge). */
export function keeperWeather(
  trend: 'rising fast' | 'rising' | 'steady' | 'falling' | 'falling fast' | undefined,
): string {
  switch (trend) {
    case 'falling fast':
      return "Glass is dropping hard. There'll be a blow before morning.";
    case 'falling':
      return 'Glass is going down. Weather coming.';
    case 'rising fast':
      return 'Glass is climbing fast. Wind behind the clearing, mind.';
    case 'rising':
      return "Glass is on the rise. It'll be fair tomorrow.";
    case 'steady':
      return 'Glass is holding steady.';
    default:
      return '';
  }
}

/** How a keeper opens when you come up to him by day, one a day in turn. */
const KEEPER_GREETINGS = [
  "Morning to you. Wipe your boots, I've only just done the brass.",
  "Come up out of the wind. I'll not keep you.",
  'Good day. Not many call here but the oil boat.',
] as const;

/** You can reach a door or a keeper from this far. */
const REACH_M = 1.9;
/** The lantern room is up here: anything over this above the ground by the tower. */
const ALOFT_M = 4;
/** A can of kerosene is a load: slower, no running. */
const CAN_SPEED = 0.75;

/** Your own entry in a station's log, as you read it there. */
const LOGGED_AS: Record<Identification, string> = {
  unknown: '',
  schooner:
    "There's a schooner in it, near enough to be yours. Take the book and it's gone with you.",
  ship: "Your ship is in it, by name. Take the book and it's gone with you.",
  person: "You're in it, by name, a visitor. Take the book and it's gone with you.",
};

function spotNoticeForReporting(reporting: LighthouseDef['reporting']): string {
  switch (reporting) {
    case 'fast':
      return 'He can signal the town within the hour.';
    case 'medium':
      return 'Word will reach town in a few hours.';
    case 'slow':
      return 'He will row to town at dawn.';
  }
}
/** The nav grid round a station: this far either side of the tower. */
const NAV_HALF_M = 70;
const KEROSENE = 'good.kerosene';

function headingTo(a: XZ, b: XZ): number {
  return Math.atan2(b.x - a.x, -(b.z - a.z));
}

function wrap(a: number): number {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

/** The keeper type with this station's loyalty: how far a man here can be bought. */
function stationNpcs(loyalty: number): NpcDefs {
  const base = gameNpcs();
  return compileNpcs({
    ...base.file,
    types: base.file.types.map((t) => (t.id === 'npc.keeper' ? { ...t, bribeChance: loyalty } : t)),
  });
}

/** The walkable point nearest `p` within a few meters (a door's step can be a wall's cell). */
export function snapWalkable(nav: NavGrid, p: XZ, reachM = 4): XZ | undefined {
  if (nav.walkable(p)) return p;
  for (let r = 0.5; r <= reachM; r += 0.5) {
    const n = Math.max(8, Math.round((2 * Math.PI * r) / 0.5));
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      const q = { x: p.x + Math.sin(a) * r, z: p.z - Math.cos(a) * r };
      if (nav.walkable(q)) return q;
    }
  }
  return undefined;
}

/** A keeper's round of the station by day: the house, the oil house, the tower, the landing. */
export function dayRound(st: PlacedStation, nav: NavGrid): Route | undefined {
  const pts: XZ[] = [st.doors.house, st.doors.oil, st.doors.tower];
  if (st.landing && !st.bluff) {
    const fx = Math.sin(st.light.seaward);
    const fz = -Math.cos(st.light.seaward);
    // The landing's inner end, where it meets the beach.
    pts.push({
      x: st.landing.x - fx * (st.landing.d / 2 - 1.5),
      z: st.landing.z - fz * (st.landing.d / 2 - 1.5),
    });
  }
  const points = pts
    .map((p) => snapWalkable(nav, p))
    .filter((p): p is XZ => p !== undefined)
    .map((p) => ({ x: p.x, z: p.z, waitS: 6 }));
  return points.length >= 2 ? { points, loop: true } : undefined;
}

/**
 * The keeper on watch walks round the lantern, looking out from each corner of the gallery.
 * His posts sit between the quarters, so the stair top (where you arrive) is never one of them.
 */
export function watchRound(st: PlacedStation): Route {
  const l = st.gallery.lamp;
  const s = st.gallery.stand;
  const r = Math.hypot(s.x - l.x, s.z - l.z);
  const a0 = headingTo(l, s) + Math.PI / 4;
  const points = [0, 1, 2, 3].map((k) => {
    const a = a0 + (k * Math.PI) / 2;
    return { x: l.x + Math.sin(a) * r, z: l.z - Math.cos(a) * r, waitS: 18, face: a };
  });
  return { points, loop: true };
}

/** Where on the round he starts a night watch: the far side of the lantern from the stair. */
export const WATCH_START = 1;

const RING_STEP = Math.PI / 12;

/**
 * The gallery is a ring, too narrow for the station's 1 m grid: the keeper walks the circle
 * round the lamp that runs between the lantern and the rail, a corner every 15 degrees (the
 * chords between them stay clear of both).
 */
export function galleryNav(st: PlacedStation): NavQuery {
  const l = st.gallery.lamp;
  const r = Math.hypot(st.gallery.stand.x - l.x, st.gallery.stand.z - l.z);
  const angleOf = (p: XZ): number => Math.atan2(p.x - l.x, -(p.z - l.z));
  const at = (a: number): XZ => ({ x: l.x + Math.sin(a) * r, z: l.z - Math.cos(a) * r });
  return {
    findPath(from, to) {
      const a = angleOf(from);
      const b = angleOf(to);
      const d = wrap(b - a);
      const n = Math.max(1, Math.ceil(Math.abs(d) / RING_STEP));
      const path: XZ[] = [];
      for (let i = 1; i < n; i++) path.push(at(a + (d * i) / n));
      path.push(at(b));
      return path;
    },
    walkable(p) {
      return Math.abs(Math.hypot(p.x - l.x, p.z - l.z) - r) <= 0.25;
    },
    randomNear(p, radiusM, rng) {
      const spread = Math.min(Math.PI, radiusM / r);
      return at(angleOf(p) + (rng.next() * 2 - 1) * spread);
    },
  };
}

export function createStationWatch(opts: StationWatchOptions): Watch & {
  readonly station: StationOnFoot;
} {
  const { station: st, scene } = opts;
  const rules = opts.rules ?? STATION_RULES;
  const light = st.light.def;
  const short = light.name.replace(/ Light$/, '');
  const record = opts.record;
  const now = (): number => opts.conditions().gameSeconds;
  const t0 = now();
  const nightAtLanding = isNight(skyAt(t0, opts.conditions().cloud01));

  const stationNav = new NavGrid(scene, {
    minX: st.light.x - NAV_HALF_M,
    minZ: st.light.z - NAV_HALF_M,
    maxX: st.light.x + NAV_HALF_M,
    maxZ: st.light.z + NAV_HALF_M,
    cellM: 1,
    // The gallery is a floor too, for the keeper on watch (not joined to the ground).
    maxRiseM: light.tower.heightM + 2,
  });
  // The island's people up and about by day (piece Q), each on his own patch of ground.
  const residents = nightAtLanding
    ? []
    : residentsAbout(opts.residents ?? [], opts.residentFates?.(), t0);
  const nav: NavQuery = residents.length
    ? new LocalNavs([stationNav, ...residentGrids(scene, residents)])
    : stationNav;

  // Who's where: living keepers at their posts. By night one keeps the lamp, the rest sleep.
  const keepers = stationKeepers(light).filter((k) => living(record(), k.id, t0, rules));
  const fit = keepers.filter((k) => {
    const f = record().keepers[k.id];
    return !(f?.downUntil !== undefined && t0 < f.downUntil);
  });
  const spawns: GuardSpawn[] = [];
  const sleepers: string[] = [];
  const round = dayRound(st, stationNav);
  if (nightAtLanding) {
    const [onWatch, ...rest] = fit;
    if (onWatch) {
      spawns.push({
        id: onWatch.id,
        type: 'npc.keeper',
        name: `the keeper, ${onWatch.name}`,
        route: watchRound(st),
        startAt: WATCH_START,
        nav: galleryNav(st),
      });
    }
    sleepers.push(...rest.map((k) => k.id));
  } else if (round) {
    fit.forEach((k, i) =>
      spawns.push({
        id: k.id,
        type: 'npc.keeper',
        name: `the keeper, ${k.name}`,
        route: round,
        startAt: i % round.points.length,
      }),
    );
  }
  spawns.push(...residentSpawns(residents, nav, nightAtLanding));
  const defs = stationNpcs(opts.station.def.loyalty);
  const stealth = createStealth(
    {
      zone: scene,
      nav,
      lamps: new LampSet([]),
      rng: Rng.fromSeed(`${opts.seed}:station:${light.id}`),
    },
    defs,
    spawns,
    opts.tier,
  );
  for (const g of stealth.guards) {
    const p = g.body.position;
    p.y = nightAtLanding ? st.gallery.stand.y : Math.max(scene.ground.heightAt(p.x, p.z), p.y);
    g.previous.y = p.y;
    const f = record().keepers[g.id];
    if (f?.bribedUntil !== undefined && t0 < f.bribedUntil) stealth.bribe(g.id, f.bribedUntil);
  }

  let carrying: Crate | undefined;
  const dropped: (Crate & { x: number; y: number; z: number; heading: number })[] = [];
  const tools = createTools(
    stealth,
    opts.pockets,
    scene,
    Rng.fromSeed(`${opts.seed}:tools:${light.id}`),
    gameTools(),
    {
      ...(opts.hasWeapon ? { hasWeapon: opts.hasWeapon } : {}),
      handsFull: () => carrying !== undefined,
    },
  );

  let lastConduct: Conduct | undefined;
  const footLaw = opts.law
    ? createFootLaw(
        stealth,
        tools,
        opts.law,
        {
          get region() {
            return opts.law?.region() ?? '';
          },
          reporting: light.reporting,
        },
        () => lastConduct?.reason,
      )
    : undefined;

  // --- The station's own crimes: found by the keepers, reported as the station reports.
  const incidents = new Map<string, string>();
  const keepersFind = (t: number): Witness => ({
    id: `evidence.${light.id}`,
    kind: 'keeper',
    name: `the ${short} keepers`,
    identification: 'unknown',
    reporting: light.reporting,
    reportAt: nextDawn(t),
  });
  const seenNow = (): Witness[] =>
    stealth.witnessAct().map((g) => ({
      id: g.id,
      // A keeper, or one of the island's people who carries word to him.
      kind: g.type.witness,
      name: g.name,
      identification: g.identified ? ('person' as const) : ('unknown' as const),
      reporting: light.reporting,
    }));
  const crime = (
    key: string,
    id: string,
    details?: { goods?: { good: string; qty: number }[]; cashCents?: number; victim?: string },
  ): void => {
    const law = opts.law;
    const region = law?.region();
    if (!law || !region) return;
    const witnesses = [keepersFind(now()), ...seenNow()];
    const open = incidents.get(key);
    if (open) {
      for (const w of witnesses.slice(1)) law.addWitness(open, w);
      return;
    }
    const evs = law.commit({
      crime: id,
      region,
      witnesses,
      details: { victim: light.name, ...details },
    });
    const c = evs.find((e) => e.type === 'CrimeCommitted');
    if (c?.type === 'CrimeCommitted') incidents.set(key, c.crimeId);
  };

  // --- Where you are.
  const nearPt = (p: CharacterState, q: PlacedPoint, reach = REACH_M): boolean =>
    Math.hypot(p.position.x - q.x, p.position.z - q.z) <= reach &&
    Math.abs(p.position.y - q.y) < 1.2;
  const aloft = (p: CharacterState): boolean =>
    p.position.y > st.light.groundM + ALOFT_M &&
    Math.hypot(p.position.x - st.gallery.lamp.x, p.position.z - st.gallery.lamp.z) < 4;
  const onGrounds = (p: CharacterState): boolean =>
    Math.hypot(p.position.x - st.light.x, p.position.z - st.light.z) <= rules.groundsM;
  const night = (): boolean => isNight(skyAt(now(), opts.conditions().cloud01));
  const welcome = (): boolean =>
    !night() && (opts.keyed?.() === true || welcomeAt(opts.conditions().wantedTier, rules));

  const conductNow = (p: CharacterState): Conduct => {
    let reason: ConductReason | undefined;
    if (tools.carrying) reason = 'body';
    else if (carrying) reason = 'loot';
    else if (tools.armed()) reason = 'armed';
    else if (aloft(p)) reason = 'trespass';
    else if (onGrounds(p) && !welcome()) reason = 'trespass';
    // A known face in a resident's yard isn't welcome there either (piece Q).
    else if (!welcome() && residentYard(residents, p.position)) reason = 'trespass';
    return reason
      ? { suspect: true, reason, words: CONDUCT_WORDS[reason], area: undefined }
      : { suspect: false, reason: undefined, words: '', area: undefined };
  };

  /** Keepers' fates into the save, as they happen: the light at sea reads them. */
  const syncFates = (t: number): void => {
    const rec = record();
    const fates = opts.residentFates?.();
    if (fates) syncResidentFates(stealth.guards, fates, t, nextDawn);
    for (const g of stealth.guards) {
      if (g.type.id !== 'npc.keeper') continue;
      const f = (rec.keepers[g.id] ??= {});
      if (g.state === 'dead') f.diedAt ??= t;
      else if (isDown(g.state)) f.downUntil = Math.max(g.untilGame, t + 60);
      else if (g.state === 'drunk') f.downUntil = Math.max(g.untilGame, g.sleepUntil, nextDawn(t));
      else if (g.state === 'bribed') f.bribedUntil = g.untilGame;
      if (Object.keys(f).length === 0) Reflect.deleteProperty(rec.keepers, g.id);
    }
    // The last of them dead: nobody tells it until he's found.
    noteLoneDeath(light, rec, t, opts.seed, rules);
  };

  const toolContext = (player: CharacterState): ToolContext => {
    const c = opts.conditions();
    return {
      player,
      gameSeconds: c.gameSeconds,
      wantedTier: c.wantedTier,
      fame01: c.fame01,
      light01: stealth.readout().light.level01,
    };
  };

  const teleport = (p: CharacterState, to: PlacedPoint, heading: number): void => {
    p.position.x = to.x;
    p.position.y = to.y + 0.05;
    p.position.z = to.z;
    p.velocity.x = 0;
    p.velocity.y = 0;
    p.velocity.z = 0;
    p.heading = heading;
  };

  const sleepersTied = (): boolean => sleepers.every((id) => !onDuty(record(), id, now(), rules));
  /** The log's news; read from the book yourself, you see your own entry too. */
  const readLog = (yourself = false, keeper?: string): void => {
    const line = opts.hooks.schedule();
    if (keeper) {
      // Talking to him: the keeper tells it in his own words, not the book's.
      const greet = KEEPER_GREETINGS[dayAndHour(now()).day % KEEPER_GREETINGS.length] ?? '';
      const tale = line
        ? `${line.replace(/[.!]$/, '')}.`
        : "Nothing's passed lately that's worth the ink.";
      const charted = opts.hooks.logbook?.();
      const said = [greet, tale, opts.hooks.weather()].filter(Boolean).join(' ');
      opts.hooks.notice([`${keeper}: "${said}"`, charted].filter(Boolean).join(' '));
      return;
    }
    const news = line
      ? `The ${short} log: ${line}. ${opts.hooks.weather()}`
      : `The ${short} log: nothing passing worth noting. ${opts.hooks.weather()}`;
    const you = yourself ? LOGGED_AS[loggedTie(record(), now(), rules)] : '';
    const charted = opts.hooks.logbook?.();
    opts.hooks.notice([news, you, charted].filter(Boolean).join(' '));
  };
  let readThisLanding = false;

  /** The keeper face to face with you, standing, by day. */
  const keeperWatching = (): boolean => stealth.guards.some((g) => g.state === 'alerted');

  const blockedByWatcher = (label: string): StationOffer => ({
    label,
    ok: false,
    why: 'The keeper is watching',
    holdS: 0,
    act() {},
  });

  const keeperToTalk = (p: CharacterState): Guard | undefined => {
    if (!welcome()) return undefined;
    for (const g of stealth.guards) {
      if (g.type.id !== 'npc.keeper') continue;
      if (g.state !== 'patrol' && g.state !== 'return') continue;
      const gp = g.body.position;
      if (Math.hypot(gp.x - p.position.x, gp.z - p.position.z) > 2.2) continue;
      return g;
    }
    return undefined;
  };
  /** The residents you've had a word with this landing. */
  const talkedTo = new Map<string, number>();

  const offer = (p: CharacterState): StationOffer | undefined => {
    if (tools.carrying || !p.grounded || p.swimming) return undefined;
    if (carrying) {
      const can = carrying;
      return {
        label: 'Put the can down',
        ok: true,
        holdS: 0,
        act: () => {
          const h = p.heading;
          dropped.push({
            ...can,
            x: p.position.x + Math.sin(h) * 0.8,
            y: p.position.y,
            z: p.position.z - Math.cos(h) * 0.8,
            heading: h,
          });
          carrying = undefined;
          opts.hooks.sound?.('stow');
          stealth.noiseAt('crate', p.position);
        },
      };
    }
    const nearest = dropped.find(
      (c) =>
        Math.hypot(c.x - p.position.x, c.z - p.position.z) <= 1.6 &&
        Math.abs(c.y - p.position.y) < 1.5,
    );
    if (nearest) {
      return {
        label: 'Pick up the can of kerosene',
        ok: true,
        holdS: 0.5,
        act: () => {
          const k = dropped.indexOf(nearest);
          if (k < 0) return;
          dropped.splice(k, 1);
          carrying = {
            good: nearest.good,
            owner: nearest.owner,
            building: nearest.building,
            since: nearest.since,
          };
          opts.hooks.sound?.('oil');
        },
      };
    }
    const t = now();
    const rec = record();
    if (aloft(p)) {
      const lamp = st.gallery.lamp;
      const facing =
        Math.abs(wrap(p.heading - headingTo(p.position, lamp))) < Math.PI / 3 &&
        Math.hypot(p.position.x - lamp.x, p.position.z - lamp.z) <= st.gallery.reachM;
      if (facing) {
        if (keeperWatching()) {
          return blockedByWatcher(lampOut(rec) ? 'Light the lamp' : 'Put out the lamp');
        }
        if (lampOut(rec)) {
          return {
            label: 'Light the lamp',
            ok: true,
            holdS: rules.lightS,
            act: () => {
              delete rec.dousedAt;
              opts.hooks.sound?.('light');
              opts.hooks.notice(`${short} burns again`);
            },
          };
        }
        if (!night()) {
          return {
            label: 'Put out the lamp',
            ok: false,
            why: 'It burns from dusk',
            holdS: 0,
            act() {},
          };
        }
        return {
          label: 'Put out the lamp',
          ok: true,
          holdS: rules.douseS,
          act: () => {
            rec.dousedAt = now();
            opts.hooks.sound?.('douse');
            stealth.noiseAt('douse', lamp);
            crime(`douse:${light.id}`, 'crime.light_doused');
            opts.hooks.notice(`${short} is dark`);
          },
        };
      }
      return {
        label: st.ladder ? 'Climb down the ladder' : 'Go down the stair',
        ok: true,
        holdS: rules.climbS,
        act: () => {
          opts.hooks.sound?.('climb');
          teleport(p, st.doors.tower, headingTo(st.gallery.lamp, st.doors.tower));
        },
      };
    }
    const talk = keeperToTalk(p);
    const today = dayAndHour(t).day;
    const talked = rec.talkedAt !== undefined && dayAndHour(rec.talkedAt).day === today;
    // Once he's told you the news, F falls through to the doors behind him.
    if (talk && !talked) {
      return {
        label: `Talk with ${talk.name.replace(/^the keeper, /, '')}`,
        ok: true,
        holdS: 0,
        act: () => {
          rec.talkedAt = now();
          opts.hooks.sound?.('talk');
          // A visitor goes in the log, by name.
          logSighting(rec, now(), 'person');
          const c = opts.conditions();
          stealth.faceToFace(talk.id, stealth.readout().light.level01, c.fame01);
          readLog(false, ownName(talk.name));
        },
      };
    }
    // A word with a fisherman or a farmer at his work, by day (piece Q).
    const local = welcome() ? residentToTalk(stealth, residents, p.position) : undefined;
    if (local && !talkedOut(local.resident, talkedTo.get(local.resident.id) ?? 0)) {
      const { guard, resident } = local;
      return {
        label: `Talk with ${ownName(guard.name)}`,
        ok: true,
        holdS: 0,
        act: () => {
          const heard = talkedTo.get(resident.id) ?? 0;
          talkedTo.set(resident.id, heard + 1);
          opts.hooks.sound?.('talk');
          const c = opts.conditions();
          stealth.faceToFace(guard.id, stealth.readout().light.level01, c.fame01);
          opts.hooks.notice(`${ownName(guard.name)}: "${residentLine(resident, today, heard)}"`);
        },
      };
    }
    const bluff = st.bluff;
    if (bluff && nearPt(p, bluff.foot, 2.4)) {
      return {
        label: 'Climb the stair up the bluff',
        ok: true,
        holdS: rules.climbS,
        act: () => teleport(p, bluff.head, headingTo(bluff.head, st.light)),
      };
    }
    if (bluff && nearPt(p, bluff.head, 2.4)) {
      return {
        label: 'Go down to the landing',
        ok: true,
        holdS: rules.climbS,
        act: () => teleport(p, bluff.foot, headingTo(st.light, bluff.foot)),
      };
    }
    if (nearPt(p, st.doors.tower)) {
      return {
        label: st.ladder
          ? 'Climb the ladder to the lantern'
          : 'Climb the stair to the lantern room',
        ok: true,
        holdS: rules.climbS,
        act: () => {
          opts.hooks.sound?.('climb');
          teleport(p, st.gallery.stand, headingTo(st.gallery.stand, st.gallery.lamp) + Math.PI);
        },
      };
    }
    if (nearPt(p, st.doors.oil)) {
      const left = oilLeft(st.def, rec, t, rules);
      const oilLabel = `Take a can of kerosene (${left} left)`;
      if (keeperWatching()) return blockedByWatcher(oilLabel);
      return {
        label: oilLabel,
        ok: left > 0,
        ...(left > 0 ? {} : { why: 'The oil house is empty' }),
        holdS: rules.oilS,
        act: () => {
          const tt = now();
          const o = rec.oilTaken;
          rec.oilTaken =
            o && tt - o.since < rules.restockDays * 86400
              ? { count: o.count + 1, since: o.since }
              : { count: 1, since: tt };
          carrying = { good: KEROSENE, owner: undefined, building: light.id, since: tt };
          opts.hooks.sound?.('oil');
          stealth.noiseAt('crate', st.doors.oil);
          crime(`oil:${light.id}`, 'crime.petty_theft', {
            goods: [{ good: KEROSENE, qty: rec.oilTaken.count }],
          });
        },
      };
    }
    if (nearPt(p, st.doors.house)) {
      if (keeperWatching()) {
        if (night() && sleepers.length && !sleepersTied()) {
          return blockedByWatcher(`Tie up the sleeping keeper${sleepers.length > 1 ? 's' : ''}`);
        }
        if (!readThisLanding && logbookHere(rec, t, rules)) {
          return blockedByWatcher('Read the logbook');
        }
        if (houseStocked(rec, t, rules)) {
          return blockedByWatcher("Search the keepers' house");
        }
        if (logbookHere(rec, t, rules)) {
          return blockedByWatcher('Take the logbook');
        }
        return blockedByWatcher("Search the keepers' house");
      }
      // At night the keepers off watch are asleep in there.
      if (night() && sleepers.length && !sleepersTied()) {
        const need = sleepers.filter((id) => onDuty(rec, id, t, rules)).length;
        const rope = opts.pockets.stores['store.rope'] ?? 0;
        return {
          label: `Tie up the sleeping keeper${need > 1 ? 's' : ''}`,
          ok: rope >= need,
          ...(rope >= need ? {} : { why: `${need} length${need > 1 ? 's' : ''} of rope` }),
          holdS: rules.houseS,
          act: () => {
            const tt = now();
            opts.pockets.stores['store.rope'] = rope - need;
            for (const id of sleepers) {
              const f = (rec.keepers[id] ??= {});
              f.downUntil = tt + 6 * 3600;
            }
            opts.hooks.sound?.('tie');
            opts.hooks.notice(keepersBoundText(need));
            stealth.noiseAt('blow', st.doors.house);
            crime(`sleepers:${light.id}`, 'crime.assault', { victim: `the ${short} keepers` });
          },
        };
      }
      if (!readThisLanding && logbookHere(rec, t, rules)) {
        return {
          label: 'Read the logbook',
          ok: true,
          holdS: rules.readS,
          act: () => {
            readThisLanding = true;
            opts.hooks.sound?.('logbook');
            readLog(true);
          },
        };
      }
      if (houseStocked(rec, t, rules)) {
        return {
          label: "Search the keepers' house",
          ok: true,
          holdS: rules.houseS,
          act: () => {
            const tt = now();
            const cents = houseCash(st.def, opts.runSeed(), tt, rules);
            rec.houseRobbedAt = tt;
            opts.pockets.purse += cents;
            opts.hooks.sound?.('search');
            opts.hooks.found?.(cents);
            stealth.noiseAt('crate', st.doors.house);
            crime(`house:${light.id}`, 'crime.burglary', { cashCents: cents });
            opts.hooks.notice(`$${(cents / 100).toFixed(2)} in the keepers' tin box`);
          },
        };
      }
      if (logbookHere(rec, t, rules)) {
        return {
          label: 'Take the logbook',
          ok: true,
          holdS: rules.takeS,
          act: () => {
            rec.logbookTakenAt = now();
            opts.hooks.sound?.('logbook');
            crime(`log:${light.id}`, 'crime.petty_theft');
            const charted = opts.hooks.logbook?.();
            opts.hooks.notice(`The ${short} logbook is yours${charted ? `. ${charted}` : ''}`);
          },
        };
      }
      return {
        label: "Search the keepers' house",
        ok: false,
        why: 'Nothing left worth taking',
        holdS: 0,
        act() {},
      };
    }
    return undefined;
  };

  // --- F, held and pressed.
  let holdS = -1;
  let stationHoldS = -1;
  let heldLabel: string | undefined;

  const stationOnFoot: StationOnFoot = {
    station: st,
    get carrying() {
      return carrying;
    },
    dropped,
    offer,
    aloft,
    sound(p) {
      const at = p.position;
      const off = (q: PlacedPoint) => ({ dx: q.x - at.x, dy: q.y - at.y, dz: q.z - at.z });
      const t = now();
      return {
        lamp: off(st.gallery.lamp),
        turning: night() && !lampOut(record()),
        aloft: aloft(p),
        house: off(st.doors.house),
        sleepers: night() ? sleepers.filter((id) => onDuty(record(), id, t, rules)).length : 0,
        carrying: carrying !== undefined,
      };
    },
    boatPrompt() {
      if (!carrying) return undefined;
      const crate = carrying;
      return {
        text: 'Put the kerosene in the boat',
        act: () => {
          const refused = opts.hooks.stow(crate);
          if (refused) opts.hooks.notice(refused);
          else {
            carrying = undefined;
            opts.hooks.sound?.('stow');
            opts.hooks.notice('The can of kerosene goes into the hold.');
          }
        },
      };
    },
  };

  let spotWarned = false;
  stealth.on((e) => {
    if (e.type !== 'PlayerSpotted' || spotWarned) return;
    spotWarned = true;
    opts.hooks.notice(`You've been seen. ${spotNoticeForReporting(light.reporting)}`);
  });

  /** A hostile tool beats the station; a word or a coin to a keeper waits for the talk. */
  const toolFirst = (player: CharacterState): boolean => {
    const o = tools.offer(toolContext(player));
    if (!o || tools.lowPriority(o)) return false;
    // A word that would come to nothing doesn't stand between you and the station's work.
    if (!o.ok && (o.verb === 'bribe' || o.verb === 'whiskey') && offer(player)) return false;
    if ((o.verb === 'bribe' || o.verb === 'whiskey') && offer(player)?.label.startsWith('Talk'))
      return false;
    return true;
  };

  return {
    stealth,
    tier: opts.tier,
    station: stationOnFoot,
    get pursued() {
      return false;
    },
    get searched() {
      return stealth.guards.some((g) => g.state === 'search');
    },
    step(dt, player, lean) {
      const c = opts.conditions();
      lastConduct = conductNow(player);
      const forced = opts.suspect?.();
      stealth.step(dt, {
        player,
        playerParams: DEFAULT_CONTROLLER,
        ...(scene.surfaceAt
          ? { surface: scene.surfaceAt(player.position.x, player.position.z) }
          : {}),
        sky: skyAt(c.gameSeconds, c.cloud01),
        fogM: c.fogM,
        rain01: c.rain01,
        gameSeconds: c.gameSeconds,
        carrying: carrying !== undefined || tools.carrying !== undefined,
        suspect: forced ?? lastConduct.suspect,
        fame01: c.fame01,
        wantedTier: c.wantedTier,
        ...(lean ? { lean } : {}),
      });
      tools.step(toolContext(player));
      syncFates(c.gameSeconds);
    },
    readout: () => stealth.readout(),
    on: (fn) => stealth.on(fn),
    tools,
    footLaw,
    get conduct() {
      return lastConduct;
    },
    arrestReason: () => lastConduct?.reason,
    offer: (player) => tools.offer(toolContext(player)),
    interact(dt, player, down, pressed, otherPrompt = false) {
      if (toolFirst(player)) {
        stationHoldS = -1;
        const o = tools.offer(toolContext(player));
        if (!o) return false;
        if (pressed) {
          if (o.holdS > 0) holdS = 0;
          else tools.use(toolContext(player));
          return true;
        }
        if (holdS >= 0) {
          if (!down || !o.ok || o.holdS <= 0) holdS = -1;
          else if ((holdS += dt) >= o.holdS) {
            tools.use(toolContext(player));
            holdS = -1;
          }
        }
        return true;
      }
      holdS = -1;
      const s = otherPrompt ? undefined : offer(player);
      if (!s) {
        stationHoldS = -1;
        // A throw, last of all.
        const o = tools.offer(toolContext(player));
        if (o && !otherPrompt && pressed && o.ok) tools.use(toolContext(player));
        return !!o && !otherPrompt;
      }
      if (pressed && s.ok) {
        if (s.holdS <= 0) {
          s.act();
          opts.hooks.changed?.();
        } else {
          stationHoldS = 0;
          heldLabel = s.label;
        }
        return true;
      }
      if (stationHoldS >= 0) {
        if (!down || !s.ok || s.label !== heldLabel) stationHoldS = -1;
        else if ((stationHoldS += dt) >= s.holdS) {
          stationHoldS = -1;
          s.act();
          opts.hooks.changed?.();
        }
      }
      return true;
    },
    heist: undefined,
    jailbreak: undefined,
    moored: [],
    alongside: () => false,
    crews: () => [],
    crowd: () => [],
    standCrew: () => 'Not now',
    params(base: ControllerParams): ControllerParams {
      return carrying
        ? { ...base, walkSpeed: base.walkSpeed * CAN_SPEED, runSpeed: base.walkSpeed * CAN_SPEED }
        : base;
    },
    onHeist: () => () => undefined,
    toolsHud(player, otherPrompt = false): FootToolsSnapshot | undefined {
      const o = tools.offer(toolContext(player));
      const first = toolFirst(player);
      const s = first || otherPrompt ? undefined : offer(player);
      const shown =
        first || !s ? (o && (!tools.lowPriority(o) || !otherPrompt) ? o : undefined) : undefined;
      const hold01 = shown && shown.holdS > 0 && holdS >= 0 ? holdS / shown.holdS : 0;
      return footToolsHud(
        tools,
        lastConduct ?? conductNow(player),
        shown,
        hold01,
        opts.pockets.purse,
        {
          prompt: s
            ? {
                key: 'F',
                label: s.label,
                ok: s.ok,
                why: s.why ?? '',
                hold01:
                  stationHoldS >= 0 && s.holdS > 0 && s.label === heldLabel
                    ? Math.min(1, stationHoldS / s.holdS)
                    : 0,
              }
            : undefined,
          load: carrying ? 'Carrying a can of kerosene' : '',
        },
      );
    },
    onTool: (fn) => tools.on(fn),
    lamps: [],
    douseOffer: () => undefined,
    douseLamp: () => undefined,
  };
}

/** What the player is told once the sleeping keepers are tied: how many, and the rope it took. */
export function keepersBoundText(need: number): string {
  return need > 1
    ? `The keepers are bound in their bunks (${need} lengths of rope)`
    : 'The keeper is bound in his bunk (1 length of rope)';
}
