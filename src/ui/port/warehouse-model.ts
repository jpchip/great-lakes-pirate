import { Rng } from '../../core/rng';
import type { JobDef } from '../../../data/schemas/jobs';
import { formatCents } from '../../sim/economy/knowledge';
import type { JobsDefs } from '../../sim/jobs/defs';
import type { Manifest, TallyRefusal } from '../../sim/jobs/manifest';
import type { JobWindow } from '../../sim/jobs/season';
import { knowledgeUntil } from '../../sim/jobs/season';
import type { ShiftEffects, ShiftRefusal } from '../../sim/jobs/shift';
import { knows } from '../../sim/jobs/shift';
import type { SuspicionWord } from '../../../data/schemas/jobs';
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
  busy: (f) => `${f} has no work for a man who's already worked a shift this week.`,
};

export const TALLY_REFUSALS: Record<TallyRefusal, string> = {
  lines: 'The sheet is not filled in.',
  tooManySkims: 'You may set only so many aside in a week.',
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

/** A crate you put by, waiting to be fetched (plan 18 §7.3). */
export interface LostCrateView {
  index: number;
  job: string;
  name: string;
  jobName: string;
  untilText: string;
  canFetch: boolean;
  why?: string | undefined;
}

export const goodName = (id: string): string => id.replace(/^good\./, '').replace(/_/g, ' ');

/** The foreman's word, as a notice when it changes. */
export const FOREMAN_WORDS: Record<SuspicionWord, (foreman: string) => string> = {
  trusted: (f) => `${f} has stopped counting behind you.`,
  counting: (f) => `${f} is counting behind you.`,
  docked: (f) => `${f} docks your wage, and has sent word to the police.`,
  letGo: (f) => `${f} lets you go.`,
};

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
  /** How many lines you may set a crate aside from (0 when no shift can be worked). */
  skimLimit: number;
  /** The foreman's word to the police, once it's sent. */
  report?: string | undefined;
  makeGood?: { costText: string; affordable: boolean } | undefined;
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
  /** The carry stage the foreman set (plan 18): after a perfect sheet it can be skipped. */
  carry?: { text: string; skippable: boolean } | undefined;
}

export interface WarehouseSnapshot {
  jobs: WarehouseJobView[];
  lost: LostCrateView[];
}

/** What a winter hand knows of a job (plan 18 section 6), for the journal. */
export interface JobKnowledgeView {
  job: string;
  title: string;
  /** "until about April 22": when it stops being worth anything. */
  untilText: string;
  watchmen?: string[] | undefined;
  stock?: string[] | undefined;
  face?: string | undefined;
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
    fired: boolean;
    report?: string | undefined;
  }[];
  lost: { name: string; jobName: string; untilText: string }[];
  /** What you know at each job, while it lasts. */
  known: JobKnowledgeView[];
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

export function wageText(job: JobDef, raiseCents = 0): string {
  return raiseCents > 0
    ? `${formatCents(job.wageCents + raiseCents)} a week (raised)`
    : `${formatCents(job.wageCents)} a week`;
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
  for (const sk of s.skims)
    lines.push(
      sk.covered
        ? `You set a crate of ${goodName(sk.good)} aside. The count still matches the bill.`
        : `You set a crate of ${goodName(sk.good)} aside.`,
    );
  if (e.recount?.caught)
    lines.push('The recount is short. The foreman has your crate, and your name.');
  lines.push(`Paid ${formatCents(e.payCents)}.`);
  if (e.fired) lines.push('You are let go, and will not be taken on here again.');
  for (const l of e.learned) {
    lines.push(
      l === 'rounds'
        ? "You've learned the watchman's rounds: he now shows on your night-time marker, even before he notices you."
        : "You've learned where the good stock is kept: at night, the boxes here tell you what's inside.",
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
  report?: string | undefined;
  makeGood?: { costText: string; affordable: boolean } | undefined;
  carry?: { text: string; skippable: boolean } | undefined;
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
    wageText: wageText(
      job,
      (hand?.honest ?? 0) >= rules.pay.raise.afterHonest ? rules.pay.raise.cents : 0,
    ),
    day: src.day,
    skimLimit: refusal ? 0 : job.skimPerShift,
    report: src.report,
    makeGood: src.makeGood,
    refusal: refusal ? SHIFT_REFUSALS[refusal](job.foreman.name) : undefined,
    canWaitForShift: refusal === 'hours' ? true : undefined,
    lines: refusal
      ? undefined
      : src.manifest.lines.map((l, i) => ({
          good: l.good,
          name: goodName(l.good),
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
    carry: src.carry,
  };
}

export interface WinterWorkExtra {
  report?(job: string): string | undefined;
  dateText?(t: number): string;
  known?(job: string): JobKnowledgeView | undefined;
}

export function winterWorkSnapshot(
  state: JobsState | undefined,
  defs: JobsDefs,
  winter: number,
  open: (job: string) => boolean,
  extra: WinterWorkExtra = {},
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
        fired: h.fired,
        report: extra.report?.(job.id),
      },
    ];
  });
  const lost = state.lost.map((l) => ({
    name: goodName(l.good),
    jobName: defs.byId.get(l.job)?.name ?? l.job,
    untilText: extra.dateText ? extra.dateText(l.claimBy) : '',
  }));
  const known = rows.flatMap((r) => {
    const k = extra.known?.(r.job);
    return k ? [k] : [];
  });
  return {
    rows,
    lost,
    known,
    totals: { shifts: state.totals.shifts, earnedText: formatCents(state.totals.earnedCents) },
  };
}
