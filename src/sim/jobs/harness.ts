import { SECONDS_PER_GAME_DAY } from '../../core/time';
import type { JobsDefs } from './defs';
import { jobDef } from './defs';
import { rollManifest, type TallyEntry } from './manifest';
import type { JobWindow } from './season';
import { winterKey } from './season';
import { creditCarry, onEmployerCrime, workShift, workWinterThrough } from './shift';
import { createJobsState } from './state';

/**
 * The winter hand bots (plan 18 section 12, piece H): pure sim players that work a whole
 * winter at a job, to check the pay, the skimming and the latch against the balance
 * ceilings. No UI and no gameplay: the same calls `attachJobs` makes.
 */

const SEED = 'winter-hand-bot';
const DAWN_HOUR = 6;

/** A hard winter window of `weeks` game days (the mild fallback comes from `jobWindow`). */
export function hardWindow(weeks: number): JobWindow {
  return {
    winter: winterKey(WINTER_START),
    from: WINTER_START,
    to: WINTER_START + weeks * SECONDS_PER_GAME_DAY,
    mild: false,
  };
}

/** Game seconds from which the bot's windows start (an arbitrary January: only lengths matter). */
const WINTER_START = 1200 * SECONDS_PER_GAME_DAY;

const hour = (day: number, h: number): number => day * SECONDS_PER_GAME_DAY + h * 3600;
const firstDay = (w: JobWindow): number => Math.ceil(w.from / SECONDS_PER_GAME_DAY);
const lastDay = (w: JobWindow): number => Math.floor((w.to - 1) / SECONDS_PER_GAME_DAY);

export interface HonestResult {
  shifts: number;
  cents: number;
  /** Standing earned with the employer (0 with none). */
  companyStanding: number;
}

/** Perfect sheets every day, with the four-crate carry, to the end of the window. */
export function honestWinter(
  defs: JobsDefs,
  jobId: string,
  w: JobWindow,
  opts: { background?: string; carry?: boolean; seed?: string } = {},
): HonestResult {
  const job = jobDef(defs, jobId);
  const st = createJobsState(w.winter);
  const seed = opts.seed ?? SEED;
  let cents = 0;
  let standing = 0;
  let shifts = 0;
  for (let day = firstDay(w); day <= lastDay(w); day++) {
    const t = hour(day, 8);
    const manifest = rollManifest(defs, seed, jobId, day);
    const r = workShift(defs, st, jobId, {
      seed,
      t,
      window: w,
      manifest,
      entries: manifest.lines.map((l) => ({ count: l.actual })),
      carriedCrates: 0,
      ...(opts.background ? { background: opts.background } : {}),
      companyStanding: standing,
      dawnHour: DAWN_HOUR,
    });
    if (!r.ok) continue;
    shifts++;
    cents += r.effects.payCents;
    for (const s of r.effects.standing) if (s.id === job.employer) standing += s.delta;
    if (opts.carry !== false) {
      const c = creditCarry(defs, st, jobId, {
        crates: defs.rules.carry.crates,
        full: true,
        paid: true,
      });
      cents += c.payCents;
    }
  }
  return { shifts, cents, companyStanding: standing };
}

/** Working the winter through from the first day (plan 18 section 4). */
export function batchWinter(defs: JobsDefs, jobId: string, w: JobWindow): HonestResult {
  const st = createJobsState(w.winter);
  const r = workWinterThrough(defs, st, jobId, {
    t: hour(firstDay(w), 7),
    window: w,
    companyStanding: 0,
  });
  return { shifts: r.weeks, cents: r.payCents, companyStanding: 0 };
}

export interface SkimResult {
  shifts: number;
  /** Shifts worked when the foreman docked the wage (suspicion 60). */
  toDocked: number | undefined;
  /** Shifts worked when he let the bot go, or undefined if it never was. */
  toFired: number | undefined;
  /** Crates kept: good to count. */
  kept: Record<string, number>;
  payCents: number;
}

/** Pockets the most the job allows every shift (dearest goods, off the small lines). */
export function skimWinter(
  defs: JobsDefs,
  jobId: string,
  w: JobWindow,
  value: (good: string) => number,
  seed = SEED,
): SkimResult {
  const job = jobDef(defs, jobId);
  const st = createJobsState(w.winter);
  const out: SkimResult = {
    shifts: 0,
    toDocked: undefined,
    toFired: undefined,
    kept: {},
    payCents: 0,
  };
  for (let day = firstDay(w); day <= lastDay(w); day++) {
    const manifest = rollManifest(defs, seed, jobId, day);
    const picks = manifest.lines
      .map((l, i) => ({ l, i }))
      .filter(({ l }) => l.actual > defs.rules.suspicion.smallLine.billedAtMost)
      .sort((a, b) => value(b.l.good) - value(a.l.good))
      .slice(0, job.skimPerShift)
      .map(({ i }) => i);
    const entries: TallyEntry[] = manifest.lines.map((l, i) =>
      picks.includes(i) ? { count: l.actual, skim: true } : { count: l.actual },
    );
    const r = workShift(defs, st, jobId, {
      seed,
      t: hour(day, 8),
      window: w,
      manifest,
      entries,
      carriedCrates: 0,
      companyStanding: 0,
      dawnHour: DAWN_HOUR,
    });
    if (!r.ok) continue;
    out.shifts++;
    out.payCents += r.effects.payCents;
    for (const l of r.effects.lost) out.kept[l.good] = (out.kept[l.good] ?? 0) + l.qty;
    const sus = st.hands[jobId]?.suspicion ?? 0;
    if (out.toDocked === undefined && sus >= defs.rules.suspicion.reportAt) {
      out.toDocked = out.shifts;
    }
    if (r.effects.fired) {
      // A fired hand's last crates are the recount's: it keeps nothing of that shift.
      if (r.effects.recount?.caught) {
        for (const l of r.effects.lost) out.kept[l.good] = (out.kept[l.good] ?? 0) - l.qty;
      }
      out.toFired = out.shifts;
      break;
    }
  }
  return out;
}

/** Works every day and robs the employer through the latch every second night, until let go. */
export function latchWinter(defs: JobsDefs, jobId: string, w: JobWindow, seed = SEED): number {
  const st = createJobsState(w.winter);
  let robberies = 0;
  for (let day = firstDay(w); day <= lastDay(w); day++) {
    const manifest = rollManifest(defs, seed, jobId, day);
    const r = workShift(defs, st, jobId, {
      seed,
      t: hour(day, 8),
      window: w,
      manifest,
      entries: manifest.lines.map((l) => ({ count: l.actual })),
      carriedCrates: 0,
      companyStanding: 0,
      dawnHour: DAWN_HOUR,
    });
    if (!r.ok) break;
    if (st.hands[jobId]?.fired) break;
    if (day % 2 === 0 && st.hands[jobId]) {
      st.hands[jobId].rounds = true;
      const c = onEmployerCrime(defs, st, jobId, true, hour(day, 22), w, DAWN_HOUR);
      robberies++;
      if (c.fired) break;
    }
  }
  return robberies;
}
