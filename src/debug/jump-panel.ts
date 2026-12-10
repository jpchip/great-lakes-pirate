import type { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js';
import { DEV_ENCOUNTERS } from '../sim/arena/encounter';
import { HARBORS } from '../sim/harbors';
import { ISLANDS } from '../sim/islands/on-foot';
import { LIGHTHOUSES } from '../sim/lighthouses';
import { SITES } from '../sim/hideouts/stash';
import { PLAYER_SHIP_IDS } from '../sim/sailing/ships';
import { ZONE_DEFS } from '../sim/terrain/zones';
import type { SaveControls } from './overlay';

/**
 * The jump list of the dev overlay: every place the URL start switches accept (zones and
 * their entry points, harbor piers, lights, hideout sites, arena encounters) plus the NPC
 * parade and the player's ship class, each one a button. A button saves the run, leaves the
 * jump's switches in sessionStorage and reloads the page as it is, so the address bar never
 * changes; `launchParams` hands them to the boot once. With "Copy link instead" on, it copies
 * the matching URL instead. The folder is also the reference for what `?zone=`, `?entry=`,
 * `?harbor=`, `?light=`, `?site=`, `?encounter=`, `?npcs` and `?ship=` take (see
 * `START_SWITCHES` in main.ts).
 */

/** Where a jump leaves its switches for the reload (this tab only). */
export const PENDING_JUMP_KEY = 'glp.dev.jump';

type JumpStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function sessionStore(): JumpStorage | undefined {
  try {
    return window.sessionStorage;
  } catch {
    return undefined;
  }
}

/**
 * The switches the game boots with: a dev jump's, left for this load by the jump panel and
 * taken once, else the address bar's. A reload after that boots from the address bar again
 * (the run was saved where the jump put it, so it continues there).
 */
export function launchParams(
  search: string = window.location.search,
  storage: JumpStorage | undefined = sessionStore(),
): URLSearchParams {
  try {
    const pending = storage?.getItem(PENDING_JUMP_KEY);
    if (pending !== null && pending !== undefined) {
      storage?.removeItem(PENDING_JUMP_KEY);
      return new URLSearchParams(pending);
    }
  } catch {
    // Storage refused: boot from the address bar.
  }
  return new URLSearchParams(search);
}

/** Leaves a jump's query for the next load; false when this tab can't keep it. */
export function storePendingJump(
  query: string,
  storage: JumpStorage | undefined = sessionStore(),
): boolean {
  try {
    if (!storage) return false;
    storage.setItem(PENDING_JUMP_KEY, query);
    return storage.getItem(PENDING_JUMP_KEY) === query;
  } catch {
    return false;
  }
}

/**
 * The switches that say where the game starts. A jump replaces all of them, so one jump
 * never stacks on the last one; everything else on the URL (`debug`, `timewarp`, `quality`,
 * the weather and the clock) carries over.
 */
export const PLACE_SWITCHES = [
  'play',
  'newrun',
  'zone',
  'entry',
  'harbor',
  'spawn',
  'light',
  'site',
  'fogbank',
  'fogkind',
  'encounter',
  'at',
  'heading',
  'cutter',
  'npcs',
  'ashore',
  'docked',
] as const;

/** The place switches that put the ship somewhere new (the rest, like `ship`, leave her be). */
const SHIP_PLACING_SWITCHES = [
  'zone',
  'entry',
  'harbor',
  'spawn',
  'light',
  'site',
  'fogbank',
  'encounter',
  'at',
  'npcs',
  'ashore',
  'docked',
] as const;

/**
 * Whether the URL moves the ship to a new place (a jump). A run saved ashore must not
 * resume there: the boat is stowed and you're back aboard at the new place.
 */
export function jumpPlacesShip(params: URLSearchParams): boolean {
  return SHIP_PLACING_SWITCHES.some((key) => params.has(key));
}

/**
 * The query string (with its `?`) for a jump: the current switches without the place
 * ones, plus `set`. A `ship` jump keeps the place switches, since it only swaps the ship.
 */
export function jumpUrl(current: URLSearchParams, set: Readonly<Record<string, string>>): string {
  const next = new URLSearchParams();
  const keepPlace = 'ship' in set && Object.keys(set).every((k) => k === 'ship' || k === 'play');
  for (const [key, value] of current) {
    if (key in set) continue;
    if (!keepPlace && (PLACE_SWITCHES as readonly string[]).includes(key)) continue;
    next.append(key, value);
  }
  for (const [key, value] of Object.entries(set)) next.set(key, value);
  const text = next.toString().replace(/%2C/gi, ',');
  return text ? `?${text}` : '?';
}

/** `?zone=` and, for an entry point, `?entry=` by its short name (`west`). */
export function zoneJump(zoneId: string, entryId?: string): Record<string, string> {
  return entryId
    ? { zone: zoneId, entry: entryId.slice(entryId.lastIndexOf('_') + 1) }
    : { zone: zoneId };
}

/**
 * `?zone=zone.siskiwit&spawn=x,z,heading`: afloat just off Quarry Point and the Flag River
 * mouth at Port Wing, bow toward the shore, for "The Townsite Money" (zone meters, degrees).
 * Near the zone's west edge, so it sits in the edge fog.
 */
export function portWingJump(): Record<string, string> {
  return { zone: 'zone.siskiwit', spawn: '-1193,1014,135' };
}

/** `?harbor=<id>,<pier>`: the ship starts off that pier by its order in data/harbors.json. */
export function harborJump(harborId: string, pier: number): Record<string, string> {
  return { harbor: `${harborId},${pier}` };
}

/**
 * `?light=<id>[,<meters>]`. The light is looked up only in the zone the game starts in,
 * so the link names that zone too.
 */
export function lightJump(
  light: { id: string; zone: string },
  distanceM: number,
): Record<string, string> {
  const distance = Number.isFinite(distanceM) && distanceM > 0 ? Math.round(distanceM) : 500;
  return {
    zone: light.zone,
    light: distance === 500 ? light.id : `${light.id},${distance}`,
  };
}

/** `?zone=<its zone>&site=<slug>`: anchored off a hideout site, landed beside its shack. */
export function siteJump(site: { id: string; zone: string }): Record<string, string> {
  return { zone: site.zone, site: site.id.slice(site.id.indexOf('.') + 1) };
}

export interface JumpPanelOptions {
  gui: GUI;
  save: Pick<SaveControls, 'saveNow'>;
  /** The switches this load booted with (`launchParams`), which a jump carries on. */
  params: URLSearchParams;
}

export function createJumpPanel(options: JumpPanelOptions): void {
  const { save } = options;
  const root = options.gui.addFolder('Jump to').close();
  const mode = { copy: false, light: 500, last: '' };

  root.add(mode, 'copy').name('Copy link instead');
  root.add(mode, 'last').name('Last link').disable().listen();

  const go = (set: Record<string, string>): void => {
    // `play` skips the main menu for a jump that names no zone (`?ashore=bayfield`).
    const query = jumpUrl(options.params, { play: '', ...set });
    const url = `${window.location.origin}${window.location.pathname}${query}`;
    mode.last = query;
    if (mode.copy) {
      console.info(`Jump link: ${url}`);
      void navigator.clipboard?.writeText(url);
      return;
    }
    void save
      .saveNow()
      .catch((err: unknown) => console.warn('Save before jump failed', err))
      .finally(() => {
        // The address bar stays as it is; without sessionStorage, fall back to the link.
        if (storePendingJump(query.slice(1))) window.location.reload();
        else window.location.assign(`${window.location.pathname}${query}`);
      });
  };
  /** `set` may be a function, for a link that reads a control when the button is pressed. */
  const button = (
    folder: GUI,
    label: string,
    set: Record<string, string> | (() => Record<string, string>),
  ): void => {
    folder.add({ go: () => go(typeof set === 'function' ? set() : set) }, 'go').name(label);
  };

  const zones = root.addFolder('Zones').close();
  for (const def of ZONE_DEFS) {
    const folder = zones.addFolder(def.name).close();
    button(folder, `${def.name} (spawn)`, zoneJump(def.id));
    for (const entry of def.entries) {
      const short = entry.id.slice(entry.id.lastIndexOf('_') + 1);
      button(folder, `Entry: ${short}`, zoneJump(def.id, entry.id));
    }
  }

  button(zones, 'Port Wing, off Quarry Point (Townsite Money)', portWingJump());

  const harbors = root.addFolder('Harbors').close();
  for (const harbor of HARBORS) {
    const folder = harbors.addFolder(harbor.name).close();
    harbor.piers.forEach((pier, i) => {
      button(folder, `${pier.name} (pier ${i})`, harborJump(harbor.id, i));
    });
  }

  const lights = root.addFolder('Lights').close();
  lights.add(mode, 'light', 100, 6000, 50).name('Distance (m)');
  for (const light of LIGHTHOUSES) {
    button(lights, light.name, () => lightJump(light, mode.light));
  }

  const ashore = root.addFolder('Ashore').close();
  button(ashore, 'Bayfield (fish pier, on foot)', { ashore: 'bayfield' });
  button(ashore, 'Duluth (merchandise dock, on foot)', { harbor: 'duluth', ashore: 'duluth' });
  button(ashore, 'Stockton (anchored off the quarry, landed)', { ashore: 'stockton' });
  button(ashore, 'Siskiwit Bay (anchored off the logging camp, landed)', { ashore: 'siskiwit' });
  // Every other walkable island, landed on its beach (Phase 9 piece R).
  const islands = ashore.addFolder('Islands').close();
  for (const def of ISLANDS) {
    if (!def.onFoot || def.mainland || def.id === 'island.stockton') continue;
    const slug = def.id.slice('island.'.length);
    button(islands, `${def.name} (${def.tier ?? 'walkable'})`, { ashore: slug });
  }

  // Every hideout site (Phase 9 piece W): anchored off it, rowed in and stepped ashore.
  const hideouts = root.addFolder('Hideouts').close();
  for (const site of SITES) button(hideouts, site.name, siteJump(site));

  const encounters = root.addFolder('Encounters').close();
  for (const id of DEV_ENCOUNTERS) button(encounters, id, { encounter: id });

  const other = root.addFolder('Ships and traffic').close();
  button(other, 'NPC parade ahead', { npcs: '' });
  button(other, 'NPC parade lying to', { npcs: 'stop' });
  button(other, 'NPC parade meeting you', { npcs: 'meet' });
  for (const key of Object.keys(PLAYER_SHIP_IDS)) {
    button(other, `Your ship: ${key}`, { ship: key });
  }
}
