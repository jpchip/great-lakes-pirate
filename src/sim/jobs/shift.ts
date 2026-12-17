import { Rng } from '../../core/rng';
import { dayAndHour } from '../../core/time';
import type { JobDef, JobsRules, SuspicionWord } from '../../../data/schemas/jobs';
import type { JobsDefs } from './defs';
import { jobDef } from './defs';
import type { Manifest, TallyEntry, TallyRefusal, TallyScore } from './manifest';
import { scoreTally } from './manifest';
import { claimBy, jobOpen, knowledgeUntil, reportAt, shiftHours, type JobWindow } from './season';
import { handOf, type JobHand, type JobsState, type LostCrate } from './state';
import {
  bump,
  employerCrimeBump,
  makeGoodCents,
  skimCost,
  suspicionWord,
  wageMul,
} from './suspicion';

/**
 * A shift and what it costs or earns (plan 18 §5–§7, piece A). Pure apart from the jobs
 * slice it is handed: it returns effects (pay, Standing, suspicion, things learned, lost
 * crates, a report to queue) for gameplay to apply, as `contracts.ts` does.
 */

export type HireRefusal = 'closed' | 'barred' | 'wanted' | 'grudge' | 'burned' | 'feud';
export type ShiftRefusal = HireRefusal | 'hours' | 'worked' | 'fired' | 'busy';

export interface HireContext {
  window: JobWindow | undefined;
  t: number;
  /** Wanted tier in the port's region. */
  wantedTier: number;
  /** Grudge with the employer (0 when it has none). */
  grudge: number;
  /** Companies burned by contract theft. */
  burned: readonly string[];
  /** Stage of the employer's feud, if it has one. */
  feudStage?: string;
}

export function hireRefusal(
  defs: JobsDefs,
  state: JobsState,
  job: JobDef,
  ctx: HireContext,
): HireRefusal | undefined {
  const r = defs.rules.consequences.refuse;
  if (!jobOpen(ctx.window, ctx.t)) return 'closed';
  if (state.barred.includes(job.id)) return 'barred';
  if (ctx.wantedTier >= r.wantedTier) return 'wanted';
  if (job.employer) {
    if (ctx.grudge >= r.grudge) return 'grudge';
    if (ctx.burned.includes(job.employer)) return 'burned';
    if (ctx.feudStage && r.feudStages.includes(ctx.feudStage)) return 'feud';
  }
  return undefined;
}

/** Hire refusals plus: one shift a game day, started in the morning. */
export function shiftRefusal(
  defs: JobsDefs,
  state: JobsState,
  job: JobDef,
  ctx: HireContext,
): ShiftRefusal | undefined {
  const hire = hireRefusal(defs, state, job, ctx);
  if (hire) return hire;
  const hand = state.hands[job.id];
  if (hand?.fired) return 'fired';
  const h = shiftHours(defs.rules, ctx.t);
  if (!h.canStart) return 'hours';
  if (hand?.lastDay === h.day) return 'worked';
  // One shift a day in all: another job's foreman has the day already (plan 18 section 3).
  if (Object.values(state.hands).some((o) => o.lastDay === h.day)) return 'busy';
  return undefined;
}

export interface StandingDelta {
  id: string;
  delta: number;
}
export interface FireEffects {
  company?: string | undefined;
  grudge: number;
  standing: StandingDelta[];
}
export interface ReportQueue {
  reportAt: number;
}
export interface SuspicionChange {
  from: number;
  to: number;
}

export interface ShiftInput {
  seed: string;
  t: number;
  window: JobWindow;
  manifest: Manifest;
  entries: readonly TallyEntry[];
  /** Crates carried in the on-foot stage (piece E); 0 from the port screen. */
  carriedCrates: number;
  background?: string;
  companyStanding: number;
  dawnHour: number;
}
export interface ShiftEffects {
  payCents: number;
  standing: StandingDelta[];
  suspicion: SuspicionChange;
  word?: { from: SuspicionWord; to: SuspicionWord } | undefined;
  learned: ('rounds' | 'stock')[];
  lost: LostCrate[];
  recount?: { chance: number; caught: boolean } | undefined;
  fired?: FireEffects | undefined;
  queueReport?: ReportQueue | undefined;
  /** Redemption: intercept this report (it may not have an id yet if gameplay hasn't noted it). */
  hush?: { reportId?: string | undefined } | undefined;
  /** Game seconds the shift ends. */
  endAt: number;
  score: TallyScore;
}

/** A report is live while queued and not hushed. */
function liveReport(hand: JobHand): boolean {
  return hand.crimeId !== undefined && !hand.hushed;
}

function queue(
  defs: JobsDefs,
  hand: JobHand,
  w: JobWindow,
  t: number,
  dawnHour: number,
): ReportQueue | undefined {
  if (liveReport(hand)) return undefined;
  hand.crimeId = defs.rules.consequences.crime;
  hand.reportId = undefined;
  hand.hushed = false;
  return { reportAt: reportAt(w, t, dawnHour) };
}

export function fireHand(defs: JobsDefs, state: JobsState, jobId: string): FireEffects {
  const job = jobDef(defs, jobId);
  const hand = handOf(state, jobId);
  const f = defs.rules.consequences.fire;
  hand.fired = true;
  hand.rounds = false;
  hand.stock = false;
  hand.latchNight = undefined;
  if (!state.barred.includes(jobId)) state.barred.push(jobId);
  state.totals.firings++;
  return {
    company: job.employer,
    grudge: job.employer ? f.grudge : 0,
    standing: job.employer ? [{ id: job.employer, delta: f.standing }] : [],
  };
}

/** Gameplay records the law ids once the crime and its witness report exist. */
export function noteReport(
  state: JobsState,
  jobId: string,
  crimeId: string,
  reportId: string,
): void {
  const hand = handOf(state, jobId);
  hand.crimeId = crimeId;
  hand.reportId = reportId;
}

export function workShift(
  defs: JobsDefs,
  state: JobsState,
  jobId: string,
  input: ShiftInput,
): { ok: true; effects: ShiftEffects } | { ok: false; reason: TallyRefusal } {
  const rules = defs.rules;
  const job = jobDef(defs, jobId);
  const scored = scoreTally(input.manifest, input.entries, job.skimPerShift);
  if (!scored.ok) return scored;
  const score = scored.score;
  const hand = handOf(state, jobId);
  const hours = shiftHours(rules, input.t);
  const wordBefore = suspicionWord(rules, hand.suspicion);
  const skimmed = score.skims.length > 0;

  // Pay.
  const raise = hand.honest >= rules.pay.raise.afterHonest ? rules.pay.raise.cents : 0;
  let pay = (job.wageCents + raise) * wageMul(rules, hand.suspicion);
  if (score.perfect) pay += rules.pay.perfectCents;
  if (score.caught > 0) pay += rules.pay.teamsterCents;
  pay -= score.wrong * rules.pay.wrongLineCents;
  if (job.perk && input.background === job.perk.background) pay += job.perk.cents;
  pay += input.carriedCrates * rules.pay.carryCrateCents;
  const payCents = Math.max(0, Math.round(pay));

  // Standing: honest shifts only.
  const standing: StandingDelta[] = [];
  if (!skimmed) {
    const s = rules.standing;
    if (job.employer) {
      const room = Math.max(0, s.companyCap - input.companyStanding);
      const d = Math.min(s.company, room);
      if (d > 0) standing.push({ id: job.employer, delta: d });
    }
    if ((hand.honest + 1) % s.portEvery === 0) standing.push({ id: job.port, delta: s.port });
  }

  // Suspicion.
  const sus = rules.suspicion;
  let delta = 0;
  if (!skimmed) delta -= sus.honestDrop;
  if (score.caught > 0) delta -= sus.teamsterDrop;
  const stocking = Math.floor(hours.day / defs.stockingDays);
  let further = hand.stocking === stocking && hand.stockingSkims > 0;
  const word = wordBefore;
  for (const sk of score.skims) {
    delta += skimCost(rules, sk, further, word);
    further = true;
  }
  const from = hand.suspicion;
  hand.suspicion = Math.min(100, Math.max(0, from + delta));
  if (skimmed) {
    hand.stockingSkims = (hand.stocking === stocking ? hand.stockingSkims : 0) + score.skims.length;
    hand.stocking = stocking;
  }

  // Counters and knowledge.
  hand.shifts++;
  if (!skimmed) hand.honest++;
  hand.skims += score.skims.length;
  if (input.carriedCrates > 0) hand.carried++;
  hand.lastDay = hours.day;
  const learned = learn(hand, rules);

  // Lost crates.
  const lost: LostCrate[] = score.skims.map((sk) => ({
    job: jobId,
    good: sk.good,
    qty: 1,
    owner: job.employer,
    at: input.t,
    claimBy: claimBy(rules, input.window),
  }));

  // The recount.
  let recount: ShiftEffects['recount'];
  let fired: FireEffects | undefined;
  if (skimmed) {
    // The recount counts the floor: a shift of only covered skims leaves it matching the sheet.
    const covered = score.skims.every((sk) => sk.covered);
    const chance =
      Math.min(1, hand.suspicion / sus.recountDivisor) * (covered ? sus.surplus.recountMul : 1);
    const caught = Rng.fromSeed(`${input.seed}|job|recount|${jobId}|${hours.day}`).chance(chance);
    recount = { chance, caught };
    if (caught) {
      lost.length = 0;
      fired = fireHand(defs, state, jobId);
    }
  }
  if (!fired && hand.suspicion >= sus.fireAt) fired = fireHand(defs, state, jobId);

  // What you set aside, for making it good later.
  if (!fired || !recount?.caught) {
    for (const l of lost) {
      hand.skimmed = { ...hand.skimmed, [l.good]: (hand.skimmed?.[l.good] ?? 0) + l.qty };
    }
  }

  // The report.
  let queueReport: ReportQueue | undefined;
  let hush: ShiftEffects['hush'];
  if (fired || hand.suspicion >= sus.reportAt) {
    queueReport = queue(defs, hand, input.window, input.t, input.dawnHour);
  } else if (liveReport(hand) && hand.suspicion < sus.hushBelow) {
    hand.hushed = true;
    hush = { reportId: hand.reportId };
  }

  hand.earnedCents += payCents;
  state.totals.shifts++;
  if (!skimmed) state.totals.honest++;
  state.totals.skims += score.skims.length;
  state.totals.earnedCents += payCents;
  state.lost.push(...lost);

  const wordAfter = suspicionWord(rules, hand.suspicion);
  return {
    ok: true,
    effects: {
      payCents,
      standing: fired ? [...standing, ...fired.standing] : standing,
      suspicion: { from, to: hand.suspicion },
      word: wordAfter !== wordBefore ? { from: wordBefore, to: wordAfter } : undefined,
      learned,
      lost,
      recount,
      fired,
      queueReport,
      hush,
      endAt: hours.endAt,
      score,
    },
  };
}

/** A burglary or sabotage of the employer while you work there (plan 18 §7.1, §7.4). */
export function onEmployerCrime(
  defs: JobsDefs,
  state: JobsState,
  jobId: string,
  viaLatch: boolean,
  t: number,
  w: JobWindow,
  dawnHour: number,
): {
  suspicion: SuspicionChange;
  namesYou: boolean;
  queueReport?: ReportQueue | undefined;
  fired?: FireEffects | undefined;
} {
  const rules = defs.rules;
  const hand = handOf(state, jobId);
  const suspicion = bump(hand, employerCrimeBump(rules, viaLatch));
  const namesYou = suspicion.to >= rules.suspicion.namesYouAt;
  let fired: FireEffects | undefined;
  if (suspicion.to >= rules.suspicion.fireAt && !hand.fired) fired = fireHand(defs, state, jobId);
  const queueReport =
    fired || suspicion.to >= rules.suspicion.reportAt
      ? queue(defs, hand, w, t, dawnHour)
      : undefined;
  return { suspicion, namesYou, queueReport, fired };
}

/** Pay to make it good: intercept the queued report and ease suspicion, once a winter. */
export function makeGood(
  defs: JobsDefs,
  state: JobsState,
  jobId: string,
  valueCents: number,
  discount: number,
):
  | { ok: true; costCents: number; hush: { reportId?: string | undefined } }
  | { ok: false; reason: 'none' | 'used' | 'fired' } {
  const hand = handOf(state, jobId);
  if (hand.fired) return { ok: false, reason: 'fired' };
  if (hand.madeGood) return { ok: false, reason: 'used' };
  if (!liveReport(hand)) return { ok: false, reason: 'none' };
  hand.madeGood = true;
  hand.hushed = true;
  bump(hand, -defs.rules.consequences.makeGood.drop);
  return {
    ok: true,
    costCents: makeGoodCents(defs.rules, valueCents, discount),
    hush: { reportId: hand.reportId },
  };
}

export interface BatchInput {
  t: number;
  window: JobWindow;
  companyStanding: number;
}

export interface BatchEffects {
  weeks: number;
  payCents: number;
  standing: StandingDelta[];
}

/** The weeks a hand could still work, from today if today's isn't worked yet, to ice-out. */
export function weeksLeft(
  rules: JobsRules,
  hand: JobHand | undefined,
  t: number,
  w: JobWindow,
): number {
  const { day, hour } = dayAndHour(t);
  const worked = hand?.lastDay ?? -1;
  const todayOpen = worked < day && hour < rules.hours.endAt;
  const first = Math.max(todayOpen ? day : day + 1, worked + 1);
  const last = dayAndHour(Math.max(w.from, w.to - 1)).day;
  return Math.max(0, last - first + 1);
}

/** What working the whole winter through at the batch rate is worth (plan 18 section 4). */
export function batchQuote(
  defs: JobsDefs,
  jobId: string,
  hand: JobHand | undefined,
  input: BatchInput,
): BatchEffects {
  const rules = defs.rules;
  const job = jobDef(defs, jobId);
  const weeks = weeksLeft(rules, hand, input.t, input.window);
  const each = Math.round(
    job.wageCents * rules.batchWageMul * wageMul(rules, hand?.suspicion ?? 0),
  );
  const standing: StandingDelta[] = [];
  const s = rules.standing;
  if (job.employer && weeks > 0) {
    const room = Math.max(0, s.companyCap - input.companyStanding);
    const d = Math.min(s.company * weeks, room);
    if (d > 0) standing.push({ id: job.employer, delta: d });
  }
  const honest = hand?.honest ?? 0;
  const portWeeks = Math.floor((honest + weeks) / s.portEvery) - Math.floor(honest / s.portEvery);
  if (portWeeks > 0) standing.push({ id: job.port, delta: s.port * portWeeks });
  return { weeks, payCents: each * weeks, standing };
}

/**
 * Works the winter through (plan 18 section 4): every week left at the batch rate. No bonus,
 * raise or perk, and it doesn't touch suspicion, knowledge or the report. The weeks count as
 * shifts and honest shifts, and the clock is run on by gameplay.
 */
export function workWinterThrough(
  defs: JobsDefs,
  state: JobsState,
  jobId: string,
  input: BatchInput,
): BatchEffects {
  const hand = handOf(state, jobId);
  const q = batchQuote(defs, jobId, hand, input);
  if (hand.fired || q.weeks <= 0) return { weeks: 0, payCents: 0, standing: [] };
  hand.shifts += q.weeks;
  hand.honest += q.weeks;
  hand.earnedCents += q.payCents;
  hand.lastDay = dayAndHour(Math.max(input.window.from, input.window.to - 1)).day;
  state.totals.shifts += q.weeks;
  state.totals.honest += q.weeks;
  state.totals.earnedCents += q.payCents;
  return q;
}

/** Marks rounds and stock as learned once the points are there; returns what is new. */
function learn(hand: JobHand, rules: JobsRules): ('rounds' | 'stock')[] {
  const points = hand.shifts + hand.carried * (rules.knowledge.carriedWeight - 1);
  const learned: ('rounds' | 'stock')[] = [];
  if (!hand.rounds && points >= rules.knowledge.rounds) {
    hand.rounds = true;
    learned.push('rounds');
  }
  if (!hand.stock && points >= rules.knowledge.stock) {
    hand.stock = true;
    learned.push('stock');
  }
  return learned;
}

export interface CarryCredit {
  payCents: number;
  learned: ('rounds' | 'stock')[];
}

/**
 * The carry stage settled (plan 18 section 5.2): so much a crate stacked; a full carry (all of
 * the crates) counts once more toward what you know. Nothing at all for a hand let go.
 * `paid` is false when you were seen at the bolt: no bonus.
 */
export function creditCarry(
  defs: JobsDefs,
  state: JobsState,
  jobId: string,
  carry: { crates: number; full: boolean; paid: boolean },
): CarryCredit {
  const hand = state.hands[jobId];
  if (!hand || hand.fired) return { payCents: 0, learned: [] };
  const payCents = carry.paid ? carry.crates * defs.rules.pay.carryCrateCents : 0;
  hand.earnedCents += payCents;
  state.totals.earnedCents += payCents;
  if (carry.full && carry.paid) hand.carried++;
  return { payCents, learned: carry.full && carry.paid ? learn(hand, defs.rules) : [] };
}

/** The night a bolt slipped by day or evening holds for: the game day it is slipped on. */
export function latchNightOf(t: number): number {
  return dayAndHour(t).day;
}

/** Slipping the bolt at the side door (piece E calls this): needs the rounds. */
export function slipLatch(state: JobsState, jobId: string, night: number): boolean {
  const hand = state.hands[jobId];
  if (!hand || hand.fired || !hand.rounds) return false;
  hand.latchNight = night;
  return true;
}

/** What you know of a job at `t`: gone after ice-out plus a day. */
export function knows(
  hand: JobHand | undefined,
  rules: JobsRules,
  w: JobWindow,
  t: number,
): { rounds: boolean; stock: boolean; latch?: number | undefined } {
  if (!hand || hand.fired || t >= knowledgeUntil(rules, w)) return { rounds: false, stock: false };
  return { rounds: hand.rounds, stock: hand.stock, latch: hand.latchNight };
}

/** The spring stocktaking: unclaimed crates past their deadline are found. */
export function springCount(
  defs: JobsDefs,
  state: JobsState,
  t: number,
  windowOf: (job: string) => JobWindow | undefined,
  dawnHour: number,
): {
  found: LostCrate[];
  byJob: Record<string, { suspicion: SuspicionChange; queueReport?: ReportQueue }>;
} {
  const found = state.lost.filter((l) => l.claimBy <= t);
  state.lost = state.lost.filter((l) => l.claimBy > t);
  const byJob: Record<string, { suspicion: SuspicionChange; queueReport?: ReportQueue }> = {};
  for (const l of found) {
    const hand = handOf(state, l.job);
    const w = windowOf(l.job);
    const suspicion = bump(hand, defs.rules.lost.foundSuspicion);
    const entry = (byJob[l.job] ??= { suspicion: { from: suspicion.from, to: suspicion.to } });
    entry.suspicion.to = hand.suspicion;
    if (w && hand.suspicion >= defs.rules.suspicion.reportAt && !entry.queueReport) {
      const q = queue(defs, hand, w, t, dawnHour);
      if (q) entry.queueReport = q;
    }
  }
  return { found, byJob };
}

/** Takes a lost crate out of the list when you fetch it. */
export function claimLost(state: JobsState, index: number): LostCrate | undefined {
  return state.lost.splice(index, 1)[0];
}
