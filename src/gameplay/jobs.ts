import type { JobDef } from '../../data/schemas/jobs';
import { dayAndHour, SECONDS_PER_GAME_DAY } from '../core/time';
import type { GameContext } from '../modes/context';
import { adjustStanding, standingOf } from '../sim/economy/contracts';
import { formatCents } from '../sim/economy/knowledge';
import { feudOfCompany } from '../sim/events/feuds';
import { gameJobs, jobDef, jobsAt, type JobsDefs } from '../sim/jobs/defs';
import { rollManifest, type Manifest, type TallyEntry } from '../sim/jobs/manifest';
import {
  jobOpen,
  jobWindow,
  winterKey,
  type HarborSeasonSource,
  type JobWindow,
} from '../sim/jobs/season';
import { shiftRefusal, workShift, type HireContext, type ShiftRefusal } from '../sim/jobs/shift';
import { createJobsState, syncWinter, type JobHand, type JobsState } from '../sim/jobs/state';
import { gameLaw, type LawDefs } from '../sim/law/defs';
import { tierIn } from '../sim/law/law';
import {
  jobView,
  shiftResultLines,
  SHIFT_REFUSALS,
  TALLY_REFUSALS,
  winterWorkSnapshot,
  type WarehouseSnapshot,
  type WinterWorkSnapshot,
} from '../ui/port/warehouse-model';
import { contractsOf } from './contracts';
import { aboutDate } from './ice';

/**
 * Winter warehouse jobs in the running game (plan 18; Phase 10, piece B): the honest shift
 * worked from the port screen's Warehouse tab. The sim (`sim/jobs`) says what a shift is
 * worth and what it teaches; this applies it: the purse and Standing, the clock run on to
 * the end of the shift, the notices and the save. The slice in the save appears with the
 * first shift worked. Skimming, the foreman's report and the rest are piece C's.
 */

export interface JobsOptions {
  ctx: GameContext;
  /** The run's seed (the traffic's), so a week's bill is the same after a reload. */
  seed: string;
  /** The lake ice (`LakeIce` satisfies it; the tests stub it). */
  ice: HarborSeasonSource;
  regionOf(port: string): string | undefined;
  /** Runs the world on this many game seconds. */
  passTime(seconds: number): void;
  save?(): void;
  notice?(text: string): void;
  defs?: JobsDefs;
  law?: LawDefs;
}

export interface GameJobs {
  window(job: string): JobWindow | undefined;
  /** Jobs at a port whose work is open now. */
  openAt(port: string): readonly JobDef[];
  refusal(job: string): ShiftRefusal | undefined;
  /** This week's bill of lading. */
  manifest(job: string): Manifest;
  /** The Harbor tab's line, when there's work. */
  hiring(port: string): string | undefined;
  snapshot(port: string): WarehouseSnapshot | undefined;
  /** Works today's shift: the result, or why not. */
  work(port: string, job: string, entries: readonly TallyEntry[]): string;
  /** Runs the clock on to the next seven o'clock. */
  waitForShift(port: string): string | undefined;
  ledger(): WinterWorkSnapshot | undefined;
  readonly state: JobsState | undefined;
}

export function attachJobs(opts: JobsOptions): GameJobs {
  const { ctx } = opts;
  const defs = opts.defs ?? gameJobs();
  const law = opts.law ?? gameLaw();
  const now = (): number => ctx.state.environment.clock.gameSeconds;
  const today = (): number => dayAndHour(now()).day;
  /** The last sheet signed: shown for the rest of the day, not saved. */
  const signed = new Map<string, { day: number; lines: string[] }>();

  const window = (job: string): JobWindow | undefined =>
    jobWindow(defs.rules, opts.ice, jobDef(defs, job).port, now());
  const openAt = (port: string): readonly JobDef[] =>
    jobsAt(defs, port).filter((j) => jobOpen(window(j.id), now()));
  /** The hand for this winter, if any: a stale winter's hands are not shown. */
  const handOf = (job: string): JobHand | undefined => {
    const st = ctx.state.jobs;
    return st && st.winter === winterKey(now()) ? st.hands[job] : undefined;
  };
  const hireContext = (job: JobDef): HireContext => {
    const region = opts.regionOf(job.port);
    const feud = job.employer ? feudOfCompany(job.employer) : undefined;
    const stage = feud ? ctx.state.feuds?.[feud.id]?.stage : undefined;
    return {
      window: window(job.id),
      t: now(),
      wantedTier: region ? tierIn(law, ctx.state, region) : 0,
      grudge: job.employer ? (ctx.state.player.grudges?.[job.employer] ?? 0) : 0,
      burned: ctx.state.contracts?.burned ?? [],
      ...(stage ? { feudStage: stage } : {}),
    };
  };
  const refusal = (job: string): ShiftRefusal | undefined => {
    const def = jobDef(defs, job);
    // Read-only: a winter that hasn't started has no hands, so judge against a fresh slice.
    const st = ctx.state.jobs?.winter === winterKey(now()) ? ctx.state.jobs : undefined;
    return shiftRefusal(defs, st ?? createJobsState(winterKey(now())), def, hireContext(def));
  };
  const manifest = (job: string): Manifest => rollManifest(defs, opts.seed, job, today());

  const snapshot = (port: string): WarehouseSnapshot | undefined => {
    const open = openAt(port);
    if (open.length === 0) return undefined;
    return {
      jobs: open.map((job) => {
        const w = window(job.id);
        const result = signed.get(job.id);
        return jobView({
          defs,
          job,
          hand: handOf(job.id),
          window: w as JobWindow,
          t: now(),
          day: today(),
          refusal: refusal(job.id),
          manifest: manifest(job.id),
          seed: opts.seed,
          result: result && result.day === today() ? result.lines : undefined,
          untilText: aboutDate,
        });
      }),
    };
  };

  return {
    window,
    openAt,
    refusal,
    manifest,
    snapshot,
    get state() {
      return ctx.state.jobs;
    },
    hiring(port) {
      const open = openAt(port);
      const first = open[0];
      return first ? `The foreman at ${first.name} is taking on hands for the winter.` : undefined;
    },
    work(port, jobId, entries) {
      const job = jobDef(defs, jobId);
      const w = window(jobId);
      if (job.port !== port || !w || !jobOpen(w, now())) return SHIFT_CLOSED;
      const why = refusal(jobId);
      if (why) return refusedText(job, why);
      const st = (ctx.state.jobs ??= createJobsState(w.winter));
      syncWinter(st, w.winter, now());
      const t = now();
      const day = today();
      const { captain } = contractsOf(ctx.state);
      const r = workShift(defs, st, jobId, {
        seed: opts.seed,
        t,
        window: w,
        manifest: manifest(jobId),
        // Setting a crate aside is piece C's: the sheet is counted as written, and no more.
        entries: entries.map((e) => ({ count: e.count })),
        carriedCrates: 0,
        background: `background.${ctx.state.player.captain.background}`,
        companyStanding: job.employer ? standingOf(captain.standing, job.employer) : 0,
        dawnHour: law.actors.dawnHour,
      });
      if (!r.ok) return TALLY_REFUSALS[r.reason];
      const e = r.effects;
      // The state is committed; now the day goes by, and the pay comes at the end of it.
      opts.passTime(Math.max(0, e.endAt - t));
      ctx.state.player.purse += e.payCents;
      const { contracts } = contractsOf(ctx.state);
      for (const s of e.standing) adjustStanding(captain.standing, contracts, s.id, s.delta);
      const lines = shiftResultLines(e);
      signed.set(jobId, { day, lines });
      ctx.events.emit('ShiftWorked', {
        job: jobId,
        port,
        day,
        payCents: e.payCents,
        honest: e.score.skims.length === 0,
        perfect: e.score.perfect,
        caught: e.score.caught,
        carried: 0,
      });
      for (const what of e.learned) {
        ctx.events.emit('JobLearned', { job: jobId, port, what });
        opts.notice?.(
          what === 'rounds'
            ? `You know the watchman's rounds at ${job.name} now.`
            : `You know where the stock is kept at ${job.name} now.`,
        );
      }
      opts.notice?.(`${job.foreman.name} pays you ${formatCents(e.payCents)} for the week.`);
      opts.save?.();
      return lines.join(' ');
    },
    waitForShift(port) {
      const open = openAt(port)[0];
      if (!open) return SHIFT_CLOSED;
      const { day, hour } = dayAndHour(now());
      const from = defs.rules.hours.startFrom;
      const target = (hour < from ? day : day + 1) * SECONDS_PER_GAME_DAY + from * 3600;
      opts.passTime(target - now());
      return undefined;
    },
    ledger() {
      return winterWorkSnapshot(ctx.state.jobs, defs, winterKey(now()), (job) =>
        jobOpen(window(job), now()),
      );
    },
  };
}

const SHIFT_CLOSED = "There's no work here now.";

function refusedText(job: JobDef, why: ShiftRefusal): string {
  return SHIFT_REFUSALS[why](job.foreman.name);
}
