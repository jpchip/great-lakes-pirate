import { SECONDS_PER_GAME_DAY } from '../../core/time';
import { gameEconomy, portInfo } from '../economy/defs';
import { HARBORS, harborZoneId, pierPort } from '../harbors';
import { hideoutPlace, startingHideouts } from '../hideouts/stash';
import { sunAt } from '../weather/celestial';
import { createWorldState, type WorldState } from '../world-state';
import { allPortraits, backgroundDef, type BackgroundKey } from './backgrounds';
import { createFirstWeek, type FirstWeekContext } from './first-week';
import { recordFishPrices } from './perks';

/**
 * A new run from character creation (plan 12 §2–3, Phase 4 piece C): the captain, the
 * schooner's name, the background's money and cargo, May 7, 1900 at dawn, docked at the
 * background's starting port, with the First Week checklist in the journal.
 */

export interface NewRunSetup {
  name: string;
  shipName: string;
  background: BackgroundKey;
  portrait: string;
  /** The run seed (plan 12 §2.1 step 5): random by default, editable to share a world. */
  seed: string;
}

export const NAME_MAX = 32;

export type SetupProblem = 'name' | 'shipName' | 'seed' | 'portrait';

/** Why a name is turned away: nothing there, too long, or no letter in it at all. */
export type NameIssue = 'blank' | 'long' | 'chars';

/** The issue with a (cleaned) name, or undefined when it will do. */
export function nameIssue(clean: string): NameIssue | undefined {
  if (!clean) return 'blank';
  if (clean.length > NAME_MAX) return 'long';
  if (!/\p{L}/u.test(clean) || /[\p{Cc}\p{Cf}]/u.test(clean)) return 'chars';
  return undefined;
}

/** Trims the names; the problems to show beside the fields, empty when it can start. */
export function checkSetup(setup: NewRunSetup): {
  setup: NewRunSetup;
  problems: SetupProblem[];
  reasons: { name?: NameIssue; shipName?: NameIssue };
} {
  const clean: NewRunSetup = {
    ...setup,
    name: setup.name.trim().replace(/\s+/g, ' '),
    shipName: setup.shipName.trim().replace(/\s+/g, ' '),
    seed: setup.seed.trim(),
  };
  const problems: SetupProblem[] = [];
  const reasons: { name?: NameIssue; shipName?: NameIssue } = {};
  const nameWhy = nameIssue(clean.name);
  if (nameWhy) {
    problems.push('name');
    reasons.name = nameWhy;
  }
  const shipWhy = nameIssue(clean.shipName);
  if (shipWhy) {
    problems.push('shipName');
    reasons.shipName = shipWhy;
  }
  if (!clean.seed || clean.seed.length > 64) problems.push('seed');
  if (!allPortraits().some((p) => p.id === clean.portrait)) problems.push('portrait');
  return { setup: clean, problems, reasons };
}

/**
 * Sunrise on the first game day (May 7, 1900 at 46.8° N): the first minute the sun's
 * center clears the horizon, about 4:40 local solar time.
 */
export function dawnSeconds(day = 0): number {
  const start = day * SECONDS_PER_GAME_DAY;
  for (let m = 3 * 60; m < 9 * 60; m++) {
    const t = start + m * 60;
    if (sunAt(t).elevationRad >= 0) return t;
  }
  return start + 5 * 3600;
}

/** The background's starting port, its zone and the pier the run opens docked at. */
export interface StartingPort {
  port: string;
  portName: string;
  zoneId: string;
  pier: string;
}

export function startingPort(key: BackgroundKey): StartingPort {
  const def = backgroundDef(key);
  const harbor = HARBORS.find((h) => h.piers.some((p) => p.id === def.startPier));
  const port = pierPort(def.startPier);
  if (!harbor || !port) throw new Error(`${def.id}: start pier ${def.startPier} has no port`);
  return {
    port,
    portName: portInfo(port)?.name ?? port,
    zoneId: harborZoneId(harbor),
    pier: def.startPier,
  };
}

/** What the First Week checklist names for this background. */
export function firstWeekContext(key: BackgroundKey): FirstWeekContext {
  const def = backgroundDef(key);
  const cargoGood = def.cargo[0]?.good ?? 'good.rope_canvas';
  return {
    portName: startingPort(key).portName,
    // Only Bayfield and Duluth have warehouses: a Duluth start sees Duluth's, everyone else Bayfield's.
    warehouseTown: startingPort(key).portName === 'Duluth' ? 'Duluth' : 'Bayfield',
    cargoGood,
    cargoName: gameEconomy().goods.get(cargoGood)?.name ?? 'cargo',
    hideoutName: hideoutPlace(def.hideout) ?? 'your hideout',
  };
}

/**
 * The new run's world: everything `createWorldState` makes, then the captain, the
 * background's purse and hold, the clock at dawn on May 7 and the ship in the starting
 * port's zone. Where she lies at the pier is the game's to place (it needs the zone's
 * terrain for the berths), so the location has no pose.
 */
export function createNewRun(input: NewRunSetup): WorldState {
  const { setup, problems } = checkSetup(input);
  if (problems.length) throw new Error(`Bad new run: ${problems.join(', ')}`);
  const def = backgroundDef(setup.background);
  const state = createWorldState(setup.seed, dawnSeconds());
  state.player.captain = {
    name: setup.name,
    shipName: setup.shipName,
    background: setup.background,
    portrait: setup.portrait,
  };
  state.profiles.ship.name = setup.shipName;
  state.player.purse = def.purseCents;
  state.player.cargo = def.cargo.map((c) => ({ good: c.good, qty: c.qty }));
  state.player.location = { mode: 'zone', zoneId: startingPort(setup.background).zoneId };
  // The background's own starting hideout (Phase 8 piece D: the Lumberjack's is Siskiwit).
  state.hideouts = startingHideouts(setup.background, state.environment.clock.gameSeconds);
  state.firstWeek = createFirstWeek();
  recordFishPrices(state, gameEconomy());
  return state;
}

/** What a new captain's Introduction is built from (read once, at the first docking). */
export interface IntroView {
  name: string;
  background: BackgroundKey;
  portrait: string;
  portName: string;
  /** The hideout's place name ("Stockton Island"), with its preposition ("on", "at"). */
  hideoutPlace: string;
  /** The port has a market to open with P. */
  market: boolean;
  /** Going ashore (G) is offered at this pier. */
  ashore: boolean;
}

/** The key names the Introduction mentions, as the player's bindings and pad give them. */
export interface IntroKeys {
  undock: string;
  port: string;
  ashore: string;
  chart: string;
  journal: string;
}

const PAST_LIFE: Record<BackgroundKey, { life: string; hideoutPrep: string }> = {
  deckhand: { life: 'serving before the mast on other men’s schooners', hideoutPrep: 'on' },
  fisherman: { life: 'fishing the reefs from Sand Island to Outer', hideoutPrep: 'on' },
  lumberjack: { life: 'driving logs down the Sioux and lumber to the dock', hideoutPrep: 'at' },
  saloon_keeper: {
    life: 'slinging drinks for the dockhands of Minnesota Point',
    hideoutPrep: 'on',
  },
  ex_navy: { life: 'laying the guns on the Michigan', hideoutPrep: 'on' },
  poacher: { life: 'working the traplines of the mainland', hideoutPrep: 'on' },
};

/** The Introduction's paragraphs (plan: new captain intro). Keys are passed in, so rebinding shows. */
export function introText(view: IntroView, keys: IntroKeys): string[] {
  const past = PAST_LIFE[view.background];
  const options = [
    `${keys.undock} will cast off`,
    view.market ? `${keys.port} opens the port` : undefined,
    view.ashore ? `${keys.ashore} takes you ashore` : undefined,
  ].filter((o): o is string => !!o);
  const last = options.pop();
  const keyLine = `${options.length ? `${options.join(', ')}, and ` : ''}${last}.`;
  return [
    `After years of ${past.life}, ${view.name} is ready to make their own fortune! With their new schooner and a safe hideout ${past.hideoutPrep} ${view.hideoutPlace}, they set sail from ${view.portName}. Whether they make their way through trade, exploration, or piracy is up to you!`,
    `Their ledger (${keys.journal}) has a checklist to get you started, but after that the seas are yours! Docked here, ${keyLine} Use the chart (${keys.chart}) to see the winds and plan your course.`,
  ];
}
