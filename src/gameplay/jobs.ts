import type { JobDef, SuspicionWord } from '../../data/schemas/jobs';
import { dayAndHour, SECONDS_PER_GAME_DAY } from '../core/time';
import type { GameContext } from '../modes/context';
import { adjustStanding, standingOf } from '../sim/economy/contracts';
import { holdFree } from '../sim/economy/hold';
import { formatCents } from '../sim/economy/knowledge';
import { nightOf } from '../sim/economy/smuggler';
import { feudOfCompany } from '../sim/events/feuds';
import { gameJobs, jobDef, jobsAt, type JobsDefs } from '../sim/jobs/defs';
import { rollManifest, type Manifest, type TallyEntry } from '../sim/jobs/manifest';
import {
  jobOpen,
  jobWindow,
  knowledgeUntil,
  reportAt as reportTime,
  winterKey,
  type HarborSeasonSource,
  type JobWindow,
} from '../sim/jobs/season';
import {
  batchQuote,
  claimLost,
  creditCarry,
  knows,
  latchNightOf,
  makeGood as simMakeGood,
  noteReport,
  onEmployerCrime,
  shiftRefusal,
  slipLatch as simSlipLatch,
  springCount as simSpringCount,
  workShift,
  workWinterThrough,
  type FireEffects,
  type HireContext,
  type ShiftRefusal,
} from '../sim/jobs/shift';
import {
  createJobsState,
  syncWinter,
  type JobHand,
  type JobsState,
  type LostCrate,
} from '../sim/jobs/state';
import { makeGoodCents, suspicionWord } from '../sim/jobs/suspicion';
import { gameLaw, type LawDefs } from '../sim/law/defs';
import { tierIn } from '../sim/law/law';
import type { Witness } from '../sim/law/witness';
import {
  FOREMAN_WORDS,
  goodName,
  jobView,
  shiftResultLines,
  SHIFT_REFUSALS,
  TALLY_REFUSALS,
  winterWorkSnapshot,
  type JobKnowledgeView,
  type LostCrateView,
  type WarehouseSnapshot,
  type WinterWorkSnapshot,
} from '../ui/port/warehouse-model';
import { contractsOf } from './contracts';
import type { GameEconomy } from './economy';
import { aboutDate } from './ice';
import type { GameLaw } from './law';
import { gameHeist } from './onfoot/heist';
import { withinHours } from './onfoot/conduct';
import { DISTRICTS } from './district/ground';
import { abandon, settle, startCarry, type CarryState } from './onfoot/shift-carry';
import type { ShopJob } from './onfoot/shops';

/**
 * Winter warehouse jobs in the running game (plan 18; Phase 10, pieces B and C). The sim
 * (`sim/jobs`) says what a shift is worth, what it teaches and what skimming costs; this
 * applies it: the purse and Standing, the clock run on to the end of the shift, the
 * crates put by (out of the port's stock), the foreman's report to the police (queued at
 * ice-out), redemption and making it good, being let go, the spring stocktaking and
 * fetching what you put by. The slice in the save appears with the first shift worked.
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
  /** The law's pipeline: the foreman's report, redemption, the grudge on firing. */
  lawApi?: Pick<GameLaw, 'commit' | 'addWitness' | 'intercept' | 'grudge'> | undefined;
  /** The hold and the markets: crates put by, and what they were worth. */
  economy?: Pick<GameEconomy, 'defs' | 'capacity' | 'syncLoad' | 'prices'> | undefined;
  /** Fires a sandbox event (the rumor of a hand let go). */
  fire?(eventId: string, port: string): void;
}

export interface GameJobs {
  window(job: string): JobWindow | undefined;
  /** Jobs at a port whose work is open now. */
  openAt(port: string): readonly JobDef[];
  refusal(job: string): ShiftRefusal | undefined;
  /** This week's bill of lading. */
  manifest(job: string): Manifest;
  /**
   * What the winter's work has taught you about a district's guards and stock (plan 18 §6),
   * for the HUD, stealth and the heist: guard ids whose rounds you know, whose face knows
   * you, and the buildings whose stock you know.
   */
  onFoot(district: string): OnFootKnowledge;
  /**
   * Crates you put by that wait at a job's cache mark tonight (plan 18 section 7.3): after the
   * warehouse locks and before the morning shift. The heist offers them for the night claim.
   */
  cached(district: string, t: number): CachedCrateRef[];
  /** The crate you took up from its cache is stowed aboard: it leaves the list. */
  claimCached(job: string, at: number, good: string): LostCrate | undefined;
  /** The Harbor tab's line, when there's work. */
  hiring(port: string): string | undefined;
  /** The Warehouse tab; `only` narrows it to one job (the foreman's counter on foot). */
  snapshot(port: string, only?: string): WarehouseSnapshot | undefined;
  /** The foreman at a counter mark on foot, while his work is open (plan 18 §5.1). */
  counter(markId: string): ShopJob | undefined;
  /**
   * Works today's shift: the result, or why not. At the foreman's counter on foot (`counter`)
   * the sheet is paid but the day isn't skipped: the foreman sets the carry stage (plan 18
   * section 5.2 step 6), which can be skipped after a perfect sheet.
   */
  work(
    port: string,
    job: string,
    entries: readonly TallyEntry[],
    opts?: { counter?: boolean },
  ): string;
  /** The carry stage waiting on foot in a district, if the foreman set one. */
  carry(district: string): ActiveCarry | undefined;
  /** The carry has ended (stacked, bolt slipped, seen, left): settle it. */
  finishCarry(job: string): void;
  /**
   * Working the winter through at a frozen port (plan 18 section 4): what it is worth and
   * how many weeks, or undefined when there is no job to work through. `lostHidden`: crates
   * you put by that the spring count would find.
   */
  winterQuote(port: string): { weeks: number; cents: number; lostHidden: boolean } | undefined;
  /** Does it: pay and Standing for every week left. The clock runs on in the caller. */
  workWinter(port: string): string | undefined;
  /** Skips the carry after a perfect sheet: the day goes by, no latch, nothing learned. */
  skipCarry(job: string): string;
  /** Runs the clock on to the next seven o'clock. */
  waitForShift(port: string): string | undefined;
  /** Pays to make it good with the foreman: the result. */
  makeGood(port: string, job: string): string;
  /** Fetches a crate you put by, once the work is over: the result. */
  fetchLost(port: string, index: number): string;
  /** The spring stocktaking now (the world tick does it; the dev hook and the tests). */
  springCount(): void;
  ledger(): WinterWorkSnapshot | undefined;
  dispose(): void;
  readonly state: JobsState | undefined;
}

/** The carry stage the foreman set, with where it is walked. */
export interface ActiveCarry {
  job: string;
  state: CarryState;
  pickupMark: string;
  stackMark: string;
  doorId: string;
  building: string;
  /** Guard ids that would see the bolt slipped. */
  watchmen: string[];
}

/** A put-by crate at its cache mark (the heist places it from the mark's position). */
export interface CachedCrateRef {
  key: string;
  job: string;
  at: number;
  good: string;
  owner: string | undefined;
  building: string;
  mark: string;
}

export interface OnFootKnowledge {
  rounds: ReadonlySet<string>;
  faces: ReadonlySet<string>;
  stock: ReadonlySet<string>;
}
const NOTHING: OnFootKnowledge = {
  rounds: new Set(),
  faces: new Set(),
  stock: new Set(),
};

const SHIFT_CLOSED = "There's no work here now.";

function refusedText(job: JobDef, why: ShiftRefusal): string {
  return SHIFT_REFUSALS[why](job.foreman.name);
}

export function attachJobs(opts: JobsOptions): GameJobs {
  const { ctx } = opts;
  const defs = opts.defs ?? gameJobs();
  const rules = defs.rules;
  const law = opts.law ?? gameLaw();
  const now = (): number => ctx.state.environment.clock.gameSeconds;
  const today = (): number => dayAndHour(now()).day;
  /** The last sheet signed: shown for the rest of the day, not saved. */
  const signed = new Map<string, { day: number; lines: string[]; carryLine?: string }>();
  /** The night a burglary already bumped a job's suspicion (a burglary a night per job). */
  const bumped = new Map<string, number>();
  /** The carry stage set at the counter: lives until it ends, the shift's day does, or a reload. */
  const carries = new Map<string, { state: CarryState; perfect: boolean }>();

  const window = (job: string): JobWindow | undefined =>
    jobWindow(rules, opts.ice, jobDef(defs, job).port, now());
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

  // --- What you know on foot ---
  const known = new Map<string, { key: string; value: OnFootKnowledge }>();
  const onFoot = (district: string): OnFootKnowledge => {
    const st = ctx.state.jobs;
    if (!st) return NOTHING;
    const key = `${Math.floor(now() / 3600)}|${st.winter}|${st.totals.shifts}|${st.totals.firings}`;
    const hit = known.get(district);
    if (hit?.key === key) return hit.value;
    const rounds = new Set<string>();
    const faces = new Set<string>();
    const stock = new Set<string>();
    for (const job of defs.jobs) {
      if (job.district !== district) continue;
      const hand = handOf(job.id);
      const w = window(job.id);
      if (!hand || !w) continue;
      // The watchman knows your face for the winter, even if you're let go.
      if (hand.shifts > 0) for (const b of job.buildings) faces.add(`watchman.${b}`);
      const k = knows(hand, rules, w, now());
      if (k.rounds) for (const b of job.buildings) rounds.add(`watchman.${b}`);
      if (k.stock) for (const b of job.buildings) stock.add(b);
    }
    const value = { rounds, faces, stock };
    known.set(district, { key, value });
    return value;
  };

  /** What you know at a job, in words, for the journal. */
  const knowledgeView = (job: JobDef): JobKnowledgeView | undefined => {
    const hand = handOf(job.id);
    const w = window(job.id);
    if (!hand || !w) return undefined;
    const k = knows(hand, rules, w, now());
    const face = hand.shifts > 0;
    if (!k.rounds && !k.stock && !face) return undefined;
    const district = DISTRICTS.find((d) => d.id === job.district);
    const watchman = (building: string): string =>
      district?.watchNames?.[`watchman.${building}`] ??
      `the ${building.replace(/_/g, ' ')}'s watchman`;
    const names = job.buildings.map(watchman);
    const heist = gameHeist();
    const stock = (district?.targets ?? [])
      .filter((t) => job.buildings.includes(t.building))
      .flatMap((t) =>
        t.containers.map((c) => {
          const table = heist.tables.get(c.table);
          return table ? `${t.building.replace(/_/g, ' ')}: ${table.name}` : undefined;
        }),
      )
      .filter((s): s is string => !!s);
    return {
      job: job.id,
      title: `What you know at ${job.name}`,
      untilText: `This holds until ${aboutDate(knowledgeUntil(rules, w))}.`,
      ...(k.rounds ? { watchmen: names.map((n) => `${n} walks his rounds: you know them.`) } : {}),
      ...(k.stock ? { stock } : {}),
      ...(face
        ? { face: `${names.join(' and ')} ${names.length > 1 ? 'know' : 'knows'} your face.` }
        : {}),
    };
  };

  // --- The foreman and the law ---
  const foreman = (job: JobDef, at: number): Witness => ({
    id: `foreman.${job.id}`,
    kind: rules.consequences.witnessKind,
    name: `${job.foreman.name}, the foreman`,
    identification: 'person',
    reportAt: at,
  });
  /** A report in the law's hands that hasn't reached the police yet. */
  const reportLive = (hand: JobHand | undefined): boolean =>
    !!hand?.reportId && ctx.state.reports.inProgress.some((r) => r.id === hand.reportId);
  const reportEta = (hand: JobHand | undefined): number | undefined =>
    ctx.state.reports.inProgress.find((r) => r.id === hand?.reportId)?.eta;

  /** The foreman's word goes to the police: pilfering, one witness, landing at `at`. */
  const commitPilfering = (job: JobDef, at: number): void => {
    const region = opts.regionOf(job.port);
    const st = ctx.state.jobs;
    if (!region || !st || !opts.lawApi) return;
    const events = opts.lawApi.commit({
      crime: rules.consequences.crime,
      region,
      port: job.port,
      witnesses: [foreman(job, at)],
      ...(job.employer ? { company: job.employer } : {}),
    });
    const crime = events.find((e) => e.type === 'CrimeCommitted');
    const witnessed = events.find((e) => e.type === 'Witnessed');
    if (crime?.type === 'CrimeCommitted' && witnessed?.type === 'Witnessed') {
      noteReport(st, job.id, crime.crimeId, witnessed.reportId);
    }
  };
  const applyWord = (
    job: JobDef,
    from: number,
    to: number,
    cause: 'shift' | 'crime' | 'springCount' | 'madeGood',
  ): void => {
    const was: SuspicionWord = suspicionWord(rules, from);
    const word: SuspicionWord = suspicionWord(rules, to);
    if (was === word) return;
    ctx.events.emit('ForemanSuspicion', {
      job: job.id,
      port: job.port,
      from,
      to,
      was,
      word,
      cause,
    });
    // Being let go has its own notice.
    if (word !== 'letGo') opts.notice?.(FOREMAN_WORDS[word](job.foreman.name));
    // Docked: a letter from the foreman waits at the harbor master's.
    if (word === 'docked') opts.fire?.('event.foreman_letter', job.port);
  };
  const applyFire = (job: JobDef, f: FireEffects, caught: boolean): void => {
    if (f.company && f.grudge > 0) opts.lawApi?.grudge(f.company, f.grudge);
    ctx.events.emit('HandLetGo', {
      job: job.id,
      port: job.port,
      company: job.employer,
      caught,
    });
    opts.notice?.(
      caught
        ? `The recount is short. ${job.foreman.name} lets you go, and keeps your crate.`
        : `${job.foreman.name} lets you go. You'll not be taken on at ${job.name} again.`,
    );
    opts.fire?.('event.hand_let_go', job.port);
  };
  /** A skimmed crate is gone from the building's container record, as a lifted one is. */
  const takeFromContainer = (job: JobDef, good: string, t: number): void => {
    const district = DISTRICTS.find((d) => d.id === job.district);
    if (!district) return;
    const heist = gameHeist();
    const cycleS = heist.loot.restockDays * SECONDS_PER_GAME_DAY;
    const world = ((ctx.state.districts ??= {})[job.district] ??= { containers: {}, doors: {} });
    for (const target of district.targets) {
      if (!job.buildings.includes(target.building)) continue;
      for (const box of target.containers) {
        const table = heist.tables.get(box.table);
        if (!table?.crates.some((c) => c.good === good)) continue;
        let r = world.containers[box.mark];
        if (!r || t >= r.restockAt) {
          r = {
            taken: {},
            cash: false,
            documents: false,
            opened: false,
            restockAt: (Math.floor(t / cycleS) + 1) * cycleS,
          };
          world.containers[box.mark] = r;
        }
        r.taken[good] = (r.taken[good] ?? 0) + 1;
        return;
      }
    }
  };
  const takeStock = (port: string, good: string, qty: number): void => {
    const s = ctx.state.markets[port]?.[good];
    if (s) s.stock = Math.max(0, s.stock - qty);
  };
  const discount = (): number =>
    ctx.state.player.captain.background === 'saloon_keeper'
      ? 1 - law.actors.harborMaster.saloonKeeperDiscount
      : 1;
  /** What you set aside is worth at the port's price now. */
  const skimValueCents = (job: JobDef, hand: JobHand | undefined): number => {
    let total = 0;
    const prices = opts.economy?.prices(job.port) ?? [];
    for (const [good, qty] of Object.entries(hand?.skimmed ?? {})) {
      const price =
        prices.find((p) => p.good === good)?.buyCents ??
        opts.economy?.defs.goods.get(good)?.basePriceCents ??
        0;
      total += qty * price;
    }
    return total;
  };

  const makeGoodView = (job: JobDef, hand: JobHand | undefined) => {
    if (!hand || hand.fired || hand.madeGood || !reportLive(hand)) return undefined;
    const cost = makeGoodCents(rules, skimValueCents(job, hand), discount());
    return { costText: formatCents(cost), affordable: ctx.state.player.purse >= cost };
  };
  const reportText = (job: JobDef, hand: JobHand | undefined): string | undefined => {
    const eta = reportEta(hand);
    if (eta === undefined) return undefined;
    return `${job.foreman.name} has sent word to the police. It reaches them ${aboutDate(eta)}.`;
  };

  // --- Crates put by ---
  const lostViews = (port: string): LostCrateView[] => {
    const st = ctx.state.jobs;
    if (!st) return [];
    const t = now();
    const out: LostCrateView[] = [];
    st.lost.forEach((l, index) => {
      const job = defs.byId.get(l.job);
      if (!job || job.port !== port || t >= l.claimBy) return;
      // The work is over when the window it was put by in closed: claimDays before the deadline.
      const over = t >= l.claimBy - rules.lost.claimDays * SECONDS_PER_GAME_DAY;
      const full = holdFree(ctx.state.player.cargo, opts.economy?.capacity ?? 0) < l.qty;
      const why = !over
        ? "You can't fetch it while the work lasts."
        : full
          ? 'No room in the hold.'
          : undefined;
      out.push({
        index,
        job: l.job,
        name: goodName(l.good),
        jobName: job.name,
        untilText: aboutDate(l.claimBy),
        canFetch: !why,
        ...(why ? { why } : {}),
      });
    });
    return out;
  };

  /** The job to work through: open, not let go and not refused (only the hour or today's shift is in the way). */
  const batchJob = (port: string): JobDef | undefined =>
    // The job you've worked most, else the first (a port can have several).
    [...openAt(port)]
      .sort((a, b) => (handOf(b.id)?.shifts ?? 0) - (handOf(a.id)?.shifts ?? 0))
      .find((j) => {
        const why = refusal(j.id);
        return why === undefined || why === 'hours' || why === 'worked' || why === 'busy';
      });
  const batchInput = (job: JobDef) => {
    const { captain } = contractsOf(ctx.state);
    return {
      t: now(),
      window: window(job.id) as JobWindow,
      companyStanding: job.employer ? standingOf(captain.standing, job.employer) : 0,
    };
  };
  const carryView = (id: string): { text: string; skippable: boolean } | undefined => {
    const c = carries.get(id);
    if (!c) return undefined;
    const left = c.state.plan.crates - c.state.stacked;
    return {
      text: `${jobDef(defs, id).foreman.name} has ${left} crate${left === 1 ? '' : 's'} left for you to carry.`,
      skippable: c.perfect && c.state.stacked === 0,
    };
  };

  const snapshot = (port: string, only?: string): WarehouseSnapshot | undefined => {
    const open = openAt(port).filter((j) => !only || j.id === only);
    const lost = lostViews(port).filter((l) => !only || l.job === only);
    if (open.length === 0 && lost.length === 0) return undefined;
    return {
      lost,
      jobs: open.map((job) => {
        const w = window(job.id);
        const result = signed.get(job.id);
        const hand = handOf(job.id);
        return jobView({
          defs,
          job,
          hand,
          window: w as JobWindow,
          t: now(),
          day: today(),
          refusal: refusal(job.id),
          manifest: manifest(job.id),
          seed: opts.seed,
          result: result && result.day === today() ? result.lines : undefined,
          untilText: aboutDate,
          report: reportText(job, hand),
          makeGood: makeGoodView(job, hand),
          carry: carryView(job.id),
        });
      }),
    };
  };

  /** Unclaimed crates past their deadline are found in the spring stocktaking. */
  const stocktaking = (): void => {
    const st = ctx.state.jobs;
    const t = now();
    if (!st || !st.lost.some((l) => l.claimBy <= t)) return;
    if (st.winter !== winterKey(t)) {
      // An older winter's hands are gone; its crates just lapse.
      st.lost = st.lost.filter((l) => l.claimBy > t);
      return;
    }
    const r = simSpringCount(defs, st, t, window, law.actors.dawnHour);
    for (const l of r.found) {
      const job = jobDef(defs, l.job);
      opts.notice?.(`${job.foreman.name}'s spring count turned up the crate you put by.`);
    }
    for (const [id, o] of Object.entries(r.byJob)) {
      const job = jobDef(defs, id);
      applyWord(job, o.suspicion.from, o.suspicion.to, 'springCount');
      if (o.queueReport) commitPilfering(job, o.queueReport.reportAt);
    }
    opts.save?.();
  };
  /** The carry ends: the crates are paid, and the bolt, if slipped, holds tonight. */
  const finishCarry = (id: string): void => {
    const c = carries.get(id);
    const st = ctx.state.jobs;
    if (!c || !st) return;
    carries.delete(id);
    const job = jobDef(defs, id);
    const done = settle(c.state);
    const credit = creditCarry(defs, st, id, done);
    ctx.state.player.purse += credit.payCents;
    // The sheet's "crates to carry" line is over: say how the carrying went instead.
    const sheet = signed.get(id);
    if (sheet?.carryLine) {
      const at = sheet.lines.indexOf(sheet.carryLine);
      const after =
        done.crates === 0
          ? `You carried no crates for ${job.foreman.name}.`
          : credit.payCents > 0
            ? `You carried ${done.crates} of ${rules.carry.crates} crates for ${job.foreman.name}: paid ${formatCents(credit.payCents)}.`
            : `You carried ${done.crates} of ${rules.carry.crates} crates for ${job.foreman.name}: no pay for it.`;
      if (at >= 0) sheet.lines.splice(at, 1, after);
      delete sheet.carryLine;
    }
    if (done.crates > 0) {
      opts.notice?.(
        credit.payCents > 0
          ? `${job.foreman.name} pays you ${formatCents(credit.payCents)} for the carrying.`
          : `${job.foreman.name} pays you nothing for the carrying.`,
      );
    }
    ctx.events.emit('ShiftCarryEnded', {
      job: id,
      port: job.port,
      crates: done.crates,
      payCents: credit.payCents,
      outcome: c.state.outcome ?? 'abandoned',
    });
    for (const what of credit.learned) {
      ctx.events.emit('JobLearned', { job: id, port: job.port, what });
      opts.notice?.(
        what === 'rounds'
          ? `You know the watchman's rounds at ${job.name} now.`
          : `You know where the stock is kept at ${job.name} now.`,
      );
    }
    if (done.latch) {
      const night = latchNightOf(c.state.plan.endAt);
      if (simSlipLatch(st, id, night)) {
        const world = ((ctx.state.districts ??= {})[job.district] ??= {
          containers: {},
          doors: {},
        });
        world.doors[job.doorForLatch] = { how: 'picked', night };
        opts.notice?.('The bolt is slipped. The side door will be open tonight.');
      }
    } else if (c.state.outcome === 'seen') {
      opts.notice?.(`The watchman saw you at the bolt. ${job.foreman.name} hears of it: no bonus.`);
    }
    opts.save?.();
  };
  /** A carry runs out with the shift's day. */
  const expireCarries = (t: number): void => {
    for (const [id, c] of carries) {
      if (t < c.state.plan.endAt) continue;
      abandon(c.state);
      finishCarry(id);
    }
  };
  let lastHour = -1;
  const offTick = ctx.events.on('WorldTick', ({ gameSeconds }) => {
    const hour = Math.floor(gameSeconds / 3600);
    if (hour === lastHour) return;
    lastHour = hour;
    stocktaking();
    expireCarries(gameSeconds);
  });

  // The harbor freezes: the foreman is taking on hands (a rumor; a mild winter has no freeze-up).
  const offFrozen = ctx.events.on('HarborFrozen', ({ port }) => {
    if (jobsAt(defs, port).length > 0) opts.fire?.('event.foreman_hiring', port);
  });

  // A burglary or sabotage of the employer's buildings while you work there (plan 18 §7.1).
  const offCrime = ctx.events.on('CrimeCommitted', (e) => {
    if (e.by || !e.company || !e.port) return;
    if (e.crime !== 'crime.burglary' && e.crime !== 'crime.sabotage') return;
    const st = ctx.state.jobs;
    if (!st || st.winter !== winterKey(e.at)) return;
    const night = nightOf(e.at);
    for (const job of jobsAt(defs, e.port)) {
      if (job.employer !== e.company) continue;
      const hand = st.hands[job.id];
      const w = jobWindow(rules, opts.ice, job.port, e.at);
      if (!hand || hand.fired || hand.shifts === 0 || !w) continue;
      if (!(e.at >= w.from && e.at < knowledgeUntil(rules, w))) continue;
      if (bumped.get(job.id) === night) continue;
      bumped.set(job.id, night);
      const viaLatch = hand.latchNight === night;
      const at = reportTime(w, e.at, law.actors.dawnHour);
      const r = onEmployerCrime(defs, st, job.id, viaLatch, e.at, w, law.actors.dawnHour);
      if (r.namesYou) opts.lawApi?.addWitness(e.crimeId, foreman(job, at));
      if (r.fired) applyFire(job, r.fired, false);
      if (r.queueReport) commitPilfering(job, r.queueReport.reportAt);
      applyWord(job, r.suspicion.from, r.suspicion.to, 'crime');
      opts.save?.();
    }
  });
  const offFiled = ctx.events.on('ReportFiled', (e) => {
    const st = ctx.state.jobs;
    if (!st) return;
    for (const [id, hand] of Object.entries(st.hands)) {
      if (hand.reportId && hand.reportId === e.reportId) {
        opts.notice?.("The foreman's word has gone to the police.");
        void id;
      }
    }
  });

  return {
    window,
    openAt,
    refusal,
    manifest,
    snapshot,
    onFoot,
    cached(district, t) {
      const st = ctx.state.jobs;
      if (!st) return [];
      const { hour } = dayAndHour(t);
      const h = rules.hours;
      if (withinHours(hour, [h.startFrom, h.locksAt])) return [];
      const seen = new Map<string, number>();
      const out: CachedCrateRef[] = [];
      for (const l of st.lost) {
        const job = defs.byId.get(l.job);
        if (!job || job.district !== district || !job.cacheMark || t >= l.claimBy) continue;
        const base = `${l.job}|${l.at}|${l.good}`;
        const k = seen.get(base) ?? 0;
        seen.set(base, k + 1);
        out.push({
          key: `${base}#${k}`,
          job: l.job,
          at: l.at,
          good: l.good,
          owner: l.owner,
          building: job.buildings[0] ?? '',
          mark: job.cacheMark,
        });
      }
      return out;
    },
    claimCached(job, at, good) {
      const st = ctx.state.jobs;
      if (!st) return undefined;
      const i = st.lost.findIndex((l) => l.job === job && l.at === at && l.good === good);
      const crate = i >= 0 ? claimLost(st, i) : undefined;
      if (crate) {
        ctx.events.emit('LostCrateFetched', {
          job,
          port: jobDef(defs, job).port,
          good,
          qty: crate.qty,
          owner: crate.owner,
        });
        opts.save?.();
      }
      return crate;
    },
    counter(markId) {
      const job = defs.jobs.find((j) => j.mark === markId);
      if (!job || !jobOpen(window(job.id), now())) return undefined;
      const why = refusal(job.id);
      return {
        id: job.id,
        foreman: job.foreman.name,
        title: job.name.replace(/^./, (c) => c.toUpperCase()),
        ...(why ? { refusal: refusedText(job, why) } : {}),
      };
    },
    get state() {
      return ctx.state.jobs;
    },
    hiring(port) {
      const open = openAt(port);
      const first = open[0];
      if (!first) return undefined;
      if (open.length === 1) {
        return `The foreman at ${first.name} is taking on hands for the winter.`;
      }
      const names = open.map((j) => j.name.replace(/^the /, ''));
      const last = names.pop();
      return `The foremen at ${names.join(', ')} and ${last} are taking on hands for the winter.`;
    },
    work(port, jobId, entries, workOpts) {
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
        entries,
        carriedCrates: 0,
        background: `background.${ctx.state.player.captain.background}`,
        companyStanding: job.employer ? standingOf(captain.standing, job.employer) : 0,
        dawnHour: law.actors.dawnHour,
      });
      if (!r.ok) return TALLY_REFUSALS[r.reason];
      const e = r.effects;
      // The state is committed. At the counter on foot the foreman sets the carry stage and the
      // day runs on in real time; otherwise the day goes by, and the pay comes at the end of it.
      const carryPlan =
        workOpts?.counter && !e.fired && job.pickupMark && job.stackMark
          ? job.buildings[0]
          : undefined;
      if (carryPlan) {
        const first = job.manifest.tables[0];
        const table = first ? gameHeist().tables.get(first) : undefined;
        carries.set(jobId, {
          perfect: e.score.perfect,
          state: startCarry({
            job: jobId,
            building: carryPlan,
            good: table?.crates[0]?.good ?? manifest(jobId).lines[0]?.good ?? 'good.salt',
            owner: job.employer,
            crates: rules.carry.crates,
            boltS: rules.carry.boltS,
            leaveM: rules.carry.leaveM,
            latchKnown: !!handOf(jobId)?.rounds,
            endAt: e.endAt,
          }),
        });
      } else {
        opts.passTime(Math.max(0, e.endAt - t));
      }
      ctx.state.player.purse += e.payCents;
      const { contracts } = contractsOf(ctx.state);
      for (const s of e.standing) adjustStanding(captain.standing, contracts, s.id, s.delta);
      for (const l of e.lost) {
        takeStock(port, l.good, l.qty);
        takeFromContainer(job, l.good, t);
      }
      const lines = shiftResultLines(e);
      let carryLine: string | undefined;
      if (carryPlan) {
        carryLine =
          `${job.foreman.name} has ${rules.carry.crates} crates for you to carry to the stack by the door.` +
          (handOf(jobId)?.rounds
            ? ' You know the rounds: you could slip the bolt on your way out.'
            : '');
        lines.push(carryLine);
      }
      signed.set(jobId, { day, lines, ...(carryLine ? { carryLine } : {}) });
      ctx.events.emit('ShiftWorked', {
        job: jobId,
        port,
        day,
        payCents: e.payCents,
        honest: e.score.skims.length === 0,
        perfect: e.score.perfect,
        caught: e.score.caught,
        carried: 0,
        carry: !!carryPlan,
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
      if (e.fired) applyFire(job, e.fired, !!e.recount?.caught);
      if (e.queueReport) commitPilfering(job, e.queueReport.reportAt);
      if (e.hush) {
        if (e.hush.reportId) opts.lawApi?.intercept(e.hush.reportId);
        opts.notice?.(`${job.foreman.name} lets it go.`);
      }
      applyWord(job, e.suspicion.from, e.suspicion.to, 'shift');
      opts.save?.();
      return lines.join(' ');
    },
    carry(district) {
      for (const [id, c] of carries) {
        const job = jobDef(defs, id);
        if (job.district !== district || !job.pickupMark || !job.stackMark) continue;
        return {
          job: id,
          state: c.state,
          pickupMark: job.pickupMark,
          stackMark: job.stackMark,
          doorId: job.doorForLatch,
          building: c.state.plan.building,
          watchmen: job.buildings.map((b) => `watchman.${b}`),
        };
      }
      return undefined;
    },
    finishCarry: (id) => finishCarry(id),
    winterQuote(port) {
      const job = batchJob(port);
      if (!job) return undefined;
      const q = batchQuote(defs, job.id, handOf(job.id), batchInput(job));
      if (q.weeks <= 0) return undefined;
      const lostHidden = !!ctx.state.jobs?.lost.some((l) => l.job === job.id);
      return { weeks: q.weeks, cents: q.payCents, lostHidden };
    },
    workWinter(port) {
      const job = batchJob(port);
      const w = job && window(job.id);
      if (!job || !w) return undefined;
      const st = (ctx.state.jobs ??= createJobsState(w.winter));
      syncWinter(st, w.winter, now());
      const r = workWinterThrough(defs, st, job.id, batchInput(job));
      if (r.weeks <= 0) return undefined;
      ctx.state.player.purse += r.payCents;
      const { captain, contracts } = contractsOf(ctx.state);
      for (const s of r.standing) adjustStanding(captain.standing, contracts, s.id, s.delta);
      carries.delete(job.id);
      ctx.events.emit('ShiftWorked', {
        job: job.id,
        port,
        day: today(),
        payCents: r.payCents,
        honest: true,
        perfect: false,
        caught: 0,
        carried: 0,
        batch: true,
        weeks: r.weeks,
      });
      opts.save?.();
      return `You work the winter through for ${job.foreman.name}: ${r.weeks} weeks, ${formatCents(r.payCents)}.`;
    },
    skipCarry(id) {
      const c = carries.get(id);
      const job = jobDef(defs, id);
      if (!c) return 'There is nothing to skip.';
      if (!c.perfect || c.state.stacked > 0) {
        return `${job.foreman.name} wants the crates carried.`;
      }
      carries.delete(id);
      opts.passTime(Math.max(0, c.state.plan.endAt - now()));
      signed.delete(id);
      return `${job.foreman.name} lets you off the carrying. The day goes by.`;
    },
    waitForShift(port) {
      const open = openAt(port)[0];
      if (!open) return SHIFT_CLOSED;
      const { day, hour } = dayAndHour(now());
      const from = rules.hours.startFrom;
      const target = (hour < from ? day : day + 1) * SECONDS_PER_GAME_DAY + from * 3600;
      opts.passTime(target - now());
      return undefined;
    },
    makeGood(port, jobId) {
      const job = jobDef(defs, jobId);
      const w = window(jobId);
      const st = ctx.state.jobs;
      const hand = handOf(jobId);
      if (job.port !== port || !st || !hand || !jobOpen(w, now())) return SHIFT_CLOSED;
      if (hand.fired) return `${job.foreman.name} has let you go: it's too late for that.`;
      if (hand.madeGood) return `${job.foreman.name} won't be paid twice.`;
      if (!reportLive(hand)) return `${job.foreman.name} has said nothing to the police.`;
      const cost = makeGoodCents(rules, skimValueCents(job, hand), discount());
      if (ctx.state.player.purse < cost) return `You'd want ${formatCents(cost)} to hand.`;
      const before = hand.suspicion;
      const r = simMakeGood(defs, st, jobId, skimValueCents(job, hand), discount());
      if (!r.ok) return `${job.foreman.name} won't have it.`;
      ctx.state.player.purse -= r.costCents;
      if (r.hush.reportId) opts.lawApi?.intercept(r.hush.reportId);
      applyWord(job, before, hand.suspicion, 'madeGood');
      opts.save?.();
      return `You pay ${job.foreman.name} ${formatCents(r.costCents)} for what's gone missing, and he lets it go.`;
    },
    fetchLost(port, index) {
      const st = ctx.state.jobs;
      const view = lostViews(port).find((v) => v.index === index);
      const l = st?.lost[index];
      if (!st || !l || !view) return 'There is nothing put by.';
      if (!view.canFetch) return view.why ?? "It isn't time to fetch it.";
      const crate = claimLost(st, index);
      if (!crate) return 'There is nothing put by.';
      const cargo = ctx.state.player.cargo;
      const region = opts.regionOf(port);
      cargo.push({
        good: crate.good,
        qty: crate.qty,
        hot: {
          region: region ?? port,
          heat: rules.lost.heat,
          traceability: opts.economy?.defs.goods.get(crate.good)?.traceability ?? 0.5,
          since: now(),
          ...(crate.owner ? { owner: crate.owner } : {}),
        },
      });
      opts.economy?.syncLoad();
      ctx.events.emit('LostCrateFetched', {
        job: crate.job,
        port,
        good: crate.good,
        qty: crate.qty,
        owner: crate.owner,
      });
      opts.save?.();
      return `You fetch the ${goodName(crate.good)} you put by. It is hot, and it is in your hold.`;
    },
    springCount: stocktaking,
    ledger() {
      return winterWorkSnapshot(
        ctx.state.jobs,
        defs,
        winterKey(now()),
        (job) => jobOpen(window(job), now()),
        {
          dateText: aboutDate,
          known: (job) => knowledgeView(jobDef(defs, job)),
          report: (job) => {
            const hand = handOf(job);
            return reportText(jobDef(defs, job), hand);
          },
        },
      );
    },
    dispose() {
      offTick();
      offFrozen();
      offCrime();
      offFiled();
    },
  };
}
