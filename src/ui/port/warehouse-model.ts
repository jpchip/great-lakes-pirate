import { Rng } from '../../core/rng';
import type { JobDef } from '../../../data/schemas/jobs';
import { formatCents } from '../../sim/economy/knowledge';
import type { JobsDefs } from '../../sim/jobs/defs';
import type { Manifest, TallyRefusal } from '../../sim/jobs/manifest';
import type { JobWindow } from '../../sim/jobs/season';
import { knowledgeUntil } from '../../sim/jobs/season';
import type { ShiftEffects, ShiftRefusal } from '../../sim/jobs/shift';
import { knows } from '../../sim/jobs/shift';
import type { JobHand, JobsState } from '../../sim/jobs/state';
import { suspicionWord, wordText } from '../../sim/jobs/suspicion';

/**
 * What the Warehouse tab and the ledger's Winter work block show (plan 18 §5, §9, §11;
 * piece B), built from the jobs sim. The screens only read these.
 */

export const SHIFT_REFUSALS: Record<ShiftRefusal, (foreman: string) => string> = {
  closed: () => "There's no work here now.",
  barred: (f) => `${f} has no more work for you, and won't be taking you on again.`,
  wanted: (f) => `${f} won't take on a man the police would know.`,
  grudge: (f) => `${f} won't have you, after what the company's heard.`,
  burned: (f) => `${f} won't deal with you.`,
  feud: (f) => `${f} won't take on hands who've crossed the house.`,
  fired: (f) => `${f} has let you go.`,
  hours: (f) => `${f} takes on hands from seven till noon.`,
  worked: (f) => `${f} has nothing more for you this week.`,
};

export const TALLY_REFUSALS: Record<TallyRefusal, string> = {
  lines: 'The sheet is not filled in.',
  tooManySkims: 'You can set nothing aside.',
  emptyLine: 'There is nothing on that line to set aside.',
};

export interface TallyLineView {
  good: string;
  name: string;
  billed: number;
  /** The goods on the floor, in stacks: add them up. They sum to the real count. */
  floor: number[];
  /** The most the stepper counts to. */
  max: number;
}

export interface WarehouseJobView {
  id: string;
  name: string;
  foreman: string;
  wageText: string;
  /** Why no shift can be worked now. */
  refusal?: string | undefined;
  /** The refusal is only the hour: the clock can run on to seven. */
  canWaitForShift?: boolean | undefined;
  /** The bill and the floor, while a shift can be worked. */
  lines?: TallyLineView[] | undefined;
  /** Bumped every game day, so the sheet resets. */
  day: number;
  hand: {
    shifts: number;
    honest: number;
    earnedText: string;
    word: string;
    knows: string[];
    untilText?: string | undefined;
  };
  /** Today's signed sheet. */
  result?: string[] | undefined;
}

export interface WarehouseSnapshot {
  jobs: WarehouseJobView[];
}

export interface WinterWorkSnapshot {
  rows: {
    job: string;
    name: string;
    shifts: number;
    honest: number;
    earnedText: string;
    word: string;
    open: boolean;
  }[];
  totals: { shifts: number; earnedText: string };
}

/** The real count on the floor, split into one to three stacks (deterministic). */
export function floorStacks(seed: string, m: Manifest, line: number): number[] {
  const actual = m.lines[line]?.actual ?? 0;
  if (actual <= 1) return actual > 0 ? [actual] : [];
  const rng = Rng.fromSeed(`${seed}|job|floor|${m.job}|${m.day}|${line}`);
  const stacks = Math.min(actual, rng.int(1, 3));
  const out: number[] = [];
  let left = actual;
  for (let i = 0; i < stacks - 1; i++) {
    const take = rng.int(1, left - (stacks - 1 - i));
    out.push(take);
    left -= take;
  }
  out.push(left);
  return out;
}

export function wageText(job: JobDef): string {
  return `${formatCents(job.wageCents)} a week`;
}

/** The lines on the result card after a shift. */
export function shiftResultLines(e: ShiftEffects): string[] {
  const lines: string[] = [];
  const s = e.score;
  lines.push(
    s.perfect
      ? 'Every line counted right.'
      : `${s.right} of ${s.right + s.wrong} lines counted right.`,
  );
  if (s.caught > 0) lines.push("You caught the teamster's mistake.");
  lines.push(`Paid ${formatCents(e.payCents)}.`);
  for (const l of e.learned) {
    lines.push(
      l === 'rounds'
        ? "You've learned the watchman's rounds."
        : "You've learned where the good stock is kept.",
    );
  }
  return lines;
}

export interface JobViewSource {
  defs: JobsDefs;
  job: JobDef;
  /** The hand's record, or undefined when none this winter. */
  hand: JobHand | undefined;
  window: JobWindow;
  t: number;
  day: number;
  refusal: ShiftRefusal | undefined;
  manifest: Manifest;
  seed: string;
  result: string[] | undefined;
  untilText(t: number): string;
}

export function jobView(src: JobViewSource): WarehouseJobView {
  const { defs, job, hand, window: w, t } = src;
  const rules = defs.rules;
  const k = knows(hand, rules, w, t);
  const known: string[] = [];
  if (k.rounds) known.push("the watchman's rounds");
  if (k.stock) known.push('where the stock is kept');
  const refusal = src.refusal;
  const m = job.manifest;
  return {
    id: job.id,
    name: job.name,
    foreman: job.foreman.name,
    wageText: wageText(job),
    day: src.day,
    refusal: refusal ? SHIFT_REFUSALS[refusal](job.foreman.name) : undefined,
    canWaitForShift: refusal === 'hours' ? true : undefined,
    lines: refusal
      ? undefined
      : src.manifest.lines.map((l, i) => ({
          good: l.good,
          name: l.good.replace(/^good\./, '').replace(/_/g, ' '),
          billed: l.billed,
          floor: floorStacks(src.seed, src.manifest, i),
          max: l.billed + m.off[1] + 2,
        })),
    hand: {
      shifts: hand?.shifts ?? 0,
      honest: hand?.honest ?? 0,
      earnedText: formatCents(hand?.earnedCents ?? 0),
      word: wordText(rules, suspicionWord(rules, hand?.suspicion ?? 0)),
      knows: known,
      untilText: known.length ? src.untilText(knowledgeUntil(rules, w)) : undefined,
    },
    result: src.result,
  };
}

export function winterWorkSnapshot(
  state: JobsState | undefined,
  defs: JobsDefs,
  winter: number,
  open: (job: string) => boolean,
): WinterWorkSnapshot | undefined {
  if (!state || state.totals.shifts === 0) return undefined;
  const rules = defs.rules;
  const rows = defs.jobs.flatMap((job) => {
    const h = state.winter === winter ? state.hands[job.id] : undefined;
    if (!h || h.shifts === 0) return [];
    return [
      {
        job: job.id,
        name: job.name,
        shifts: h.shifts,
        honest: h.honest,
        earnedText: formatCents(h.earnedCents),
        word: wordText(rules, suspicionWord(rules, h.suspicion)),
        open: open(job.id),
      },
    ];
  });
  return {
    rows,
    totals: { shifts: state.totals.shifts, earnedText: formatCents(state.totals.earnedCents) },
  };
}
