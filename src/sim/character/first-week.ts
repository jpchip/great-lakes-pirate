import { z } from 'zod';

/**
 * The Captain's First Week checklist (plan 12 §3, Phase 4 piece C): optional, skippable,
 * in the journal, with a small tracker on the HUD. It adapts to the starting port, cargo
 * and hideout, and ticks itself off from the game's events, so it teaches by doing.
 * Step 6 (the poorly watched warehouse; Phase 7 piece F) is optional and flagged as a
 * crime: it's ticked by a burglary ashore, and the week is complete without it.
 *
 * Steps 2–4 are ticked by events from pieces F, E and K (`ContractCompleted`,
 * `StorageChanged`, `RumorHeard`). The checklist reads them by name from the bus's tap,
 * so it needs nothing from those pieces but the event.
 */

export const FIRST_WEEK_STEPS = ['sell', 'contract', 'stash', 'rumor', 'voyage'] as const;
/** Steps offered but never needed (plan 12 §3 step 6): the week is done without them. */
export const FIRST_WEEK_OPTIONAL = ['warehouse'] as const;
export type FirstWeekStep =
  (typeof FIRST_WEEK_STEPS)[number] | (typeof FIRST_WEEK_OPTIONAL)[number];
const ALL_STEPS = [...FIRST_WEEK_STEPS, ...FIRST_WEEK_OPTIONAL] as const;

/** The checklist's saved state (save v6, optional: absent for runs made without it). */
export const firstWeekSchema = z.object({
  /** Steps done, in the order they were done. */
  done: z.array(z.enum(ALL_STEPS)),
  /** The captain put the checklist away; the journal keeps it. */
  hidden: z.boolean(),
  /** The one-line mark was cleared from the journal; `done` stays for the save. */
  cleared: z.boolean().optional(),
});

export type FirstWeekState = z.infer<typeof firstWeekSchema>;

export function createFirstWeek(): FirstWeekState {
  return { done: [], hidden: false };
}

/** What the checklist names, from the captain's background (plan 12 §3 "adapts"). */
export interface FirstWeekContext {
  /** The starting port's name. */
  portName: string;
  /** The town with a warehouse to burgle: only Bayfield and Duluth have them. */
  warehouseTown: string;
  /** The starting cargo's good and its name. */
  cargoGood: string;
  cargoName: string;
  /** The starting hideout's name. */
  hideoutName: string;
}

export interface FirstWeekLine {
  step: FirstWeekStep;
  number: number;
  text: string;
  /** How it's done, in a line. */
  hint: string;
  done: boolean;
  /** Not needed for the week, and against the law. */
  optional?: true;
}

export function firstWeekLines(state: FirstWeekState, c: FirstWeekContext): FirstWeekLine[] {
  const text: Record<FirstWeekStep, [string, string]> = {
    sell: [
      `Sell your ${c.cargoName.toLowerCase()} in ${c.portName}`,
      'Dock at a pier and sell on the Market tab. A port pays a little under its asking price: that cut is how it makes a living, so the profit is in buying where a good is made.',
    ],
    contract: [
      'Take a freight contract to a nearby port',
      "Take one from a freight agent, sail it there and hand it over at that port's agent.",
    ],
    stash: [
      `Stash goods at ${c.hideoutName}`,
      'Moor at the stash and move cargo from the hold into storage.',
    ],
    rumor: ['Visit a saloon and hear a rumor', 'Buy a drink in a port with a saloon.'],
    voyage: ['Plot a voyage on the chart', 'At a zone edge press M, lay a course and set sail.'],
    warehouse: [
      `A warehouse in ${c.warehouseTown} looks poorly watched...`,
      'Optional, and a crime. Go ashore after dark, pick the lock and carry a crate to your ship.',
    ],
  };
  return ALL_STEPS.map((step, i) => ({
    step,
    number: i + 1,
    text: text[step][0],
    hint: text[step][1],
    done: state.done.includes(step),
    ...((FIRST_WEEK_OPTIONAL as readonly string[]).includes(step)
      ? { optional: true as const }
      : {}),
  }));
}

export function firstWeekComplete(state: FirstWeekState): boolean {
  return FIRST_WEEK_STEPS.every((s) => state.done.includes(s));
}

/** The first step not yet done, for the HUD tracker. */
export function nextFirstWeekLine(
  state: FirstWeekState,
  c: FirstWeekContext,
): FirstWeekLine | undefined {
  return firstWeekLines(state, c).find((l) => !l.done && !l.optional);
}

const record = (v: unknown): Record<string, unknown> =>
  typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {};

/**
 * The step an event completes, if any. Events are matched by name and payload so the
 * checklist doesn't depend on the types of the pieces that raise them.
 */
export function stepForEvent(
  type: string,
  payload: unknown,
  c: Pick<FirstWeekContext, 'cargoGood'>,
): FirstWeekStep | undefined {
  const p = record(payload);
  switch (type) {
    case 'TradeCompleted':
      // The starting cargo, sold anywhere: most sell it at home, and either way it's learned.
      return p['side'] === 'sell' && p['good'] === c.cargoGood ? 'sell' : undefined;
    case 'ContractCompleted':
      return 'contract';
    case 'StorageChanged':
      return p['direction'] === 'in' && typeof p['good'] === 'string' ? 'stash' : undefined;
    case 'RumorHeard':
      // Talk bought in a saloon, not a hailed ship's tip: the rumor carries where it came from.
      return record(p['rumor'])['source'] === 'saloon' ? 'rumor' : undefined;
    case 'VoyageStarted':
      return 'voyage';
    case 'CrimeCommitted':
      // A burglary ashore: a lock forced or a warehouse's goods carried off.
      return p['crime'] === 'crime.burglary' && !p['by'] ? 'warehouse' : undefined;
    default:
      return undefined;
  }
}

/** Ticks a step off; returns true when it wasn't done before. */
export function completeStep(state: FirstWeekState, step: FirstWeekStep): boolean {
  if (state.done.includes(step)) return false;
  state.done.push(step);
  return true;
}
