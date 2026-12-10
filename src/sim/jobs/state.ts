import { z } from 'zod';

/**
 * What the save keeps of winter warehouse jobs (plan 18 §10; piece A). Manifests, the
 * window and container contents are seeded and not saved. Optional in the save
 * (`world-state.ts`), so no version bump.
 */
const nn = z.number().int().nonnegative();

export const jobHandSchema = z.object({
  shifts: nn,
  honest: nn,
  skims: nn,
  carried: nn,
  lastDay: z.number().int().optional(),
  suspicion: z.number().min(0).max(100),
  /** The stocking (restock period) of the last skim, and skims in it. */
  stocking: z.number().int().optional(),
  stockingSkims: nn,
  rounds: z.boolean(),
  stock: z.boolean(),
  /** The night the bolt was slipped (the game day the door stays open). */
  latchNight: z.number().int().optional(),
  crimeId: z.string().optional(),
  reportId: z.string().optional(),
  hushed: z.boolean(),
  madeGood: z.boolean(),
  fired: z.boolean(),
  earnedCents: nn,
  /** What you've set aside this winter, good to qty (for the price of making it good). */
  skimmed: z.record(z.string(), nn).optional(),
});
export type JobHand = z.infer<typeof jobHandSchema>;

export const lostCrateSchema = z.object({
  job: z.string(),
  good: z.string(),
  qty: z.number().int().positive(),
  owner: z.string().optional(),
  at: z.number(),
  claimBy: z.number(),
});
export type LostCrate = z.infer<typeof lostCrateSchema>;

export const jobsStateSchema = z.object({
  /** The winter (year) the hands are for. */
  winter: z.number().int(),
  hands: z.record(z.string(), jobHandSchema),
  lost: z.array(lostCrateSchema),
  /** Jobs you're barred from, for the run. */
  barred: z.array(z.string()),
  totals: z.object({ shifts: nn, honest: nn, skims: nn, earnedCents: nn, firings: nn }),
});
export type JobsState = z.infer<typeof jobsStateSchema>;

export function createJobsState(winter: number): JobsState {
  return {
    winter,
    hands: {},
    lost: [],
    barred: [],
    totals: { shifts: 0, honest: 0, skims: 0, earnedCents: 0, firings: 0 },
  };
}

export function freshHand(): JobHand {
  return {
    shifts: 0,
    honest: 0,
    skims: 0,
    carried: 0,
    suspicion: 0,
    stockingSkims: 0,
    rounds: false,
    stock: false,
    hushed: false,
    madeGood: false,
    fired: false,
    earnedCents: 0,
  };
}

/** The hand's record for a job, made on first use. */
export function handOf(state: JobsState, job: string): JobHand {
  return (state.hands[job] ??= freshHand());
}

/**
 * A new winter clears the hands; the bar, the totals and any crate still claimable stay.
 * Returns true when it reset.
 */
export function syncWinter(state: JobsState, winter: number, t: number): boolean {
  if (state.winter === winter) return false;
  state.winter = winter;
  state.hands = {};
  state.lost = state.lost.filter((l) => l.claimBy > t);
  return true;
}
