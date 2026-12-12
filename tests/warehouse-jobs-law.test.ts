/* eslint-disable @typescript-eslint/no-non-null-assertion */
import { counterForEvent } from '../src/sim/character/ambitions';
import { boltTick, stackCrate, takeUp } from '../src/gameplay/onfoot/shift-carry';
import { describe, expect, it } from 'vitest';
import { EventBus } from '../src/core/events';
import { Rng } from '../src/core/rng';
import { SECONDS_PER_GAME_DAY, WORLD_TICK_GAME_SECONDS } from '../src/core/time';
import { attachEconomy } from '../src/gameplay/economy';
import { attachJobs } from '../src/gameplay/jobs';
import { attachLaw } from '../src/gameplay/law';
import { createSchooner } from '../src/gameplay/schooner';
import type { GameContext, GameEvents } from '../src/modes/context';
import { gameSecondsAt } from '../src/sim/ice/season';
import { tierIn } from '../src/sim/law/law';
import { gameLaw } from '../src/sim/law/defs';
import { harborSnapshotReports } from './warehouse-law-helpers';
import { createWorldState } from '../src/sim/world-state';

/** Plan 18 piece C: skimming, the foreman's report, redemption, firing and the spring count. */

const REGION = 'region.chequamegon';
const OPEN_AT = gameSecondsAt(Date.UTC(1901, 3, 1));
const dayStart = (y: number, m: number, d: number): number =>
  Math.floor(gameSecondsAt(Date.UTC(y, m, d)) / SECONDS_PER_GAME_DAY) * SECONDS_PER_GAME_DAY;
const frozen = {
  harborSeason: () => ({ closeAt: gameSecondsAt(Date.UTC(1900, 11, 1)), openAt: OPEN_AT }),
};

/** A seed whose recount lets a skim through on each of the first few shift days. */
function safeSeed(): string {
  const first = Math.floor((dayStart(1901, 0, 10) + 8 * 3600) / SECONDS_PER_GAME_DAY);
  for (let i = 0; ; i++) {
    const seed = `safe-${i}`;
    const ok = [0, 1, 2, 3].every(
      (d) => Rng.fromSeed(`${seed}|job|recount|job.hollister|${first + d}`).next() >= 0.5,
    );
    if (ok) return seed;
  }
}

function setup(seed = safeSeed()) {
  const state = createWorldState('jobs-law');
  state.environment.clock.gameSeconds = dayStart(1901, 0, 10) + 8 * 3600;
  const ctx = { state, events: new EventBus<GameEvents>() } as unknown as GameContext;
  const { hazards } = createSchooner(0, 0, 0);
  const economy = attachEconomy(ctx, hazards);
  const lawApi = attachLaw(ctx, seed);
  const notices: string[] = [];
  const log: string[] = [];
  const fired: string[] = [];
  for (const type of [
    'HandLetGo',
    'ForemanSuspicion',
    'LostCrateFetched',
    'ReportIntercepted',
  ] as const) {
    ctx.events.on(type, () => log.push(type));
  }
  const jobs = attachJobs({
    ctx,
    seed,
    ice: frozen,
    regionOf: () => REGION,
    passTime: (s) => {
      state.environment.clock.gameSeconds += s;
    },
    notice: (n) => notices.push(n),
    lawApi,
    economy,
    fire: (id) => fired.push(id),
  });
  const next = (): void => {
    const c = state.environment.clock;
    c.gameSeconds =
      (Math.floor(c.gameSeconds / SECONDS_PER_GAME_DAY) + 1) * SECONDS_PER_GAME_DAY + 8 * 3600;
  };
  const sheet = (skim: boolean) => {
    let left = skim ? 1 : 0;
    return jobs.manifest('job.hollister').lines.map((l) => {
      const flag = left > 0;
      if (flag) left--;
      return { count: l.actual, ...(flag ? { skim: true } : {}) };
    });
  };
  const hand = () => state.jobs!.hands['job.hollister']!;
  const tick = (t: number): void => {
    state.environment.clock.gameSeconds = t;
    ctx.events.emit('WorldTick', { gameSeconds: t });
  };
  return { state, ctx, jobs, lawApi, notices, log, fired, next, sheet, hand, tick, economy };
}

/** Skims until the report is queued (suspicion at 60), setting the hand directly. */
function queueReport(s: ReturnType<typeof setup>): void {
  s.jobs.work('port.bayfield', 'job.hollister', s.sheet(false));
  s.next();
  s.hand().suspicion = 58;
  // Wide margin: any skim lifts it past 60; a recount hit would fire it instead.
  s.jobs.work('port.bayfield', 'job.hollister', s.sheet(true));
}

describe('the foreman’s report', () => {
  it('is queued at Docked, lands at ice-out, and adds no heat before then', () => {
    const s = setup();
    queueReport(s);
    const h = s.hand();
    expect(h.fired).toBe(false);
    expect(h.suspicion).toBeGreaterThanOrEqual(60);
    expect(s.state.reports.inProgress).toHaveLength(1);
    const r = s.state.reports.inProgress[0]!;
    expect(r.witness.id).toBe('foreman.job.hollister');
    expect(r.eta).toBe(OPEN_AT);
    expect(h.reportId).toBe(r.id);
    expect(tierIn(gameLaw(), s.state, REGION)).toBe(0);
    expect(harborSnapshotReports(s.state, REGION)).toBe(1);
    s.tick(OPEN_AT + WORLD_TICK_GAME_SECONDS);
    expect(tierIn(gameLaw(), s.state, REGION)).toBe(1);
  });

  it('is only queued once while it is live', () => {
    const s = setup();
    queueReport(s);
    expect(s.hand().fired).toBe(false);
    s.next();
    s.hand().suspicion = 70;
    s.jobs.work('port.bayfield', 'job.hollister', s.sheet(true));
    expect(s.state.reports.inProgress.length).toBeLessThanOrEqual(1);
  });

  it('is withdrawn by redemption after honest shifts', () => {
    const s = setup();
    queueReport(s);
    expect(s.hand().fired).toBe(false);
    let n = 0;
    while (s.state.reports.inProgress.length > 0 && n++ < 12) {
      s.next();
      s.jobs.work('port.bayfield', 'job.hollister', s.sheet(false));
    }
    expect(s.state.reports.inProgress).toHaveLength(0);
    expect(s.hand().suspicion).toBeLessThan(30);
    expect(s.log).toContain('ReportIntercepted');
  });
});

describe('making it good', () => {
  it('costs three times what you put by, once, and takes the report back', () => {
    const s = setup();
    queueReport(s);
    expect(s.hand().fired).toBe(false);
    s.state.player.purse = 100_000;
    const before = s.state.player.purse;
    const susBefore = s.hand().suspicion;
    const result = s.jobs.makeGood('port.bayfield', 'job.hollister');
    expect(result).toContain('pay');
    expect(s.state.player.purse).toBeLessThan(before);
    expect(s.state.reports.inProgress).toHaveLength(0);
    expect(s.hand().suspicion).toBeCloseTo(susBefore - 30);
    expect(s.jobs.makeGood('port.bayfield', 'job.hollister')).toContain('twice');
  });

  it('is refused when you are poor, with nothing changed', () => {
    const s = setup();
    queueReport(s);
    expect(s.hand().fired).toBe(false);
    s.state.player.purse = 0;
    const text = s.jobs.makeGood('port.bayfield', 'job.hollister');
    expect(text).toContain("You'd want");
    expect(s.hand().madeGood).toBe(false);
    expect(s.state.reports.inProgress).toHaveLength(1);
  });

  it('is refused with no report, and after being fired', () => {
    const s = setup();
    s.jobs.work('port.bayfield', 'job.hollister', s.sheet(false));
    expect(s.jobs.makeGood('port.bayfield', 'job.hollister')).toContain('nothing to the police');
    s.hand().fired = true;
    expect(s.jobs.makeGood('port.bayfield', 'job.hollister')).toContain('let you go');
  });
});

describe('being let go', () => {
  it('is caught by the recount: crate lost, barred, grudge up, report queued, rumor fired', () => {
    // Find a seed whose recount catches a skim at suspicion 58+.
    let s: ReturnType<typeof setup> | undefined;
    for (let i = 0; i < 60 && !s; i++) {
      const seed = `catch-${i}`;
      const day = Math.floor((dayStart(1901, 0, 11) + 8 * 3600) / SECONDS_PER_GAME_DAY);
      if (Rng.fromSeed(`${seed}|job|recount|job.hollister|${day}`).chance(0.45)) s = setup(seed);
    }
    expect(s).toBeDefined();
    const w = s!;
    w.jobs.work('port.bayfield', 'job.hollister', w.sheet(false));
    w.next();
    w.hand().suspicion = 80;
    w.state.player.standing = { ...w.state.player.standing, 'company.hollister_fish': 20 };
    w.jobs.work('port.bayfield', 'job.hollister', w.sheet(true));
    const h = w.hand();
    expect(h.fired).toBe(true);
    expect(w.state.jobs!.barred).toContain('job.hollister');
    expect(w.state.player.grudges?.['company.hollister_fish']).toBeGreaterThanOrEqual(10);
    expect(w.fired).toEqual(['event.hand_let_go']);
    expect(w.log).toContain('HandLetGo');
    expect(w.state.reports.inProgress).toHaveLength(1);
    expect(w.jobs.refusal('job.hollister')).toBe('barred');
    expect(w.state.jobs!.lost.length).toBe(0);
  });

  it('fires at a hundred', () => {
    const s = setup();
    s.jobs.work('port.bayfield', 'job.hollister', s.sheet(false));
    s.next();
    s.hand().suspicion = 99;
    s.jobs.work('port.bayfield', 'job.hollister', s.sheet(true));
    expect(s.hand().fired).toBe(true);
    expect(s.log).toContain('HandLetGo');
  });
});

describe('the spring count and fetching what you put by', () => {
  it('finds a crate left past its deadline, and adds suspicion', () => {
    const s = setup();
    s.jobs.work('port.bayfield', 'job.hollister', s.sheet(true));
    expect(s.hand().fired).toBe(false);
    expect(s.state.jobs!.lost).toHaveLength(1);
    const before = s.hand().suspicion;
    s.tick(OPEN_AT + 5 * SECONDS_PER_GAME_DAY);
    expect(s.state.jobs!.lost).toHaveLength(0);
    expect(s.hand().suspicion).toBe(Math.min(100, before + 20));
    expect(s.notices.some((n) => n.includes('spring count'))).toBe(true);
  });

  it('lets you fetch it hot once the work is over, and not before', () => {
    const s = setup();
    s.jobs.work('port.bayfield', 'job.hollister', s.sheet(true));
    expect(s.hand().fired).toBe(false);
    expect(s.jobs.fetchLost('port.bayfield', 0)).toContain("can't fetch");
    s.state.environment.clock.gameSeconds = OPEN_AT + SECONDS_PER_GAME_DAY;
    const cargoBefore = s.state.player.cargo.length;
    expect(s.jobs.fetchLost('port.bayfield', 0)).toContain('hold');
    expect(s.state.player.cargo.length).toBe(cargoBefore + 1);
    const stack = s.state.player.cargo.at(-1)!;
    expect(stack.hot).toMatchObject({ heat: 0.4, owner: 'company.hollister_fish' });
    expect(s.state.jobs!.lost).toHaveLength(0);
    expect(s.log).toContain('LostCrateFetched');
  });
});

describe('a burglary of the employer', () => {
  it('bumps suspicion and names you to the police at 60 with the foreman as a second witness', () => {
    const s = setup();
    s.jobs.work('port.bayfield', 'job.hollister', s.sheet(false));
    s.hand().suspicion = 40;
    const t = s.state.environment.clock.gameSeconds;
    s.lawApi.commit({
      crime: 'crime.burglary',
      region: REGION,
      port: 'port.bayfield',
      witnesses: [],
      company: 'company.hollister_fish',
    });
    // 40 + 25 = 65: past naming.
    expect(s.hand().suspicion).toBe(65);
    const foreman = s.state.reports.inProgress.filter(
      (r) => r.witness.id === 'foreman.job.hollister',
    );
    expect(foreman.length).toBeGreaterThanOrEqual(1);
    void t;
  });

  it('ignores a crime against another company, or by a rival', () => {
    const s = setup();
    s.jobs.work('port.bayfield', 'job.hollister', s.sheet(false));
    const before = s.hand().suspicion;
    s.lawApi.commit({
      crime: 'crime.burglary',
      region: REGION,
      port: 'port.bayfield',
      witnesses: [],
      company: 'company.northland_packet',
    });
    expect(s.hand().suspicion).toBe(before);
  });
});

describe('the foreman’s word', () => {
  it('raises ForemanSuspicion each time the word changes', () => {
    const s = setup();
    s.jobs.work('port.bayfield', 'job.hollister', s.sheet(false));
    s.next();
    s.hand().suspicion = 25;
    s.jobs.work('port.bayfield', 'job.hollister', s.sheet(true));
    expect(s.log.filter((l) => l === 'ForemanSuspicion').length).toBeGreaterThanOrEqual(1);
  });

  it('shows the report and the crates put by in the ledger', () => {
    const s = setup();
    s.jobs.work('port.bayfield', 'job.hollister', s.sheet(true));
    const ledger = s.jobs.ledger()!;
    expect(ledger.lost).toHaveLength(1);
    expect(ledger.lost[0]!.untilText).toContain('about');
  });
});

describe('the inside man on foot (plan 18 piece D)', () => {
  const D = 'district.bayfield';
  const honest = (s: ReturnType<typeof setup>): void => {
    s.jobs.work('port.bayfield', 'job.hollister', s.sheet(false));
    s.next();
  };

  it('learns the face on the first shift, the rounds on the second, the stock on the third', () => {
    const s = setup();
    expect(s.jobs.onFoot(D).faces.size).toBe(0);
    honest(s);
    expect(s.jobs.onFoot(D).faces.has('watchman.hollister_warehouse')).toBe(true);
    expect(s.jobs.onFoot(D).rounds.size).toBe(0);
    honest(s);
    expect(s.jobs.onFoot(D).rounds.has('watchman.hollister_warehouse')).toBe(true);
    expect(s.jobs.onFoot(D).stock.size).toBe(0);
    honest(s);
    expect(s.jobs.onFoot(D).stock.has('hollister_warehouse')).toBe(true);
    expect(s.jobs.onFoot('district.duluth').faces.size).toBe(0);
  });

  it('keeps the face, and loses the rounds, once you are let go', () => {
    const s = setup();
    honest(s);
    honest(s);
    s.hand().fired = true;
    s.state.jobs!.totals.firings++;
    expect(s.jobs.onFoot(D).faces.has('watchman.hollister_warehouse')).toBe(true);
    expect(s.jobs.onFoot(D).rounds.size).toBe(0);
  });

  it('puts the foreman at the counter only while the work is open', () => {
    const s = setup();
    expect(s.jobs.counter('shop.hollister_foreman')).toMatchObject({
      id: 'job.hollister',
      foreman: 'Mr. Aho',
    });
    expect(s.jobs.counter('shop.nobody')).toBeUndefined();
    s.state.environment.clock.gameSeconds = dayStart(1901, 6, 10) + 8 * 3600;
    expect(s.jobs.counter('shop.hollister_foreman')).toBeUndefined();
  });

  it('opens the warehouse for one job at its counter', () => {
    const s = setup();
    const snap = s.jobs.snapshot('port.bayfield', 'job.hollister');
    expect(snap?.jobs.map((j) => j.id)).toEqual(['job.hollister']);
  });

  it('offers a skimmed crate at the cache by night, and claims it once', () => {
    const s = setup();
    honest(s);
    s.hand().suspicion = 10;
    s.jobs.work('port.bayfield', 'job.hollister', s.sheet(true));
    const lost = s.state.jobs!.lost[0];
    expect(lost).toBeDefined();
    if (!lost) return;
    const day = Math.floor(s.state.environment.clock.gameSeconds / SECONDS_PER_GAME_DAY);
    const noon = day * SECONDS_PER_GAME_DAY + 12 * 3600;
    const night = day * SECONDS_PER_GAME_DAY + 23 * 3600;
    expect(s.jobs.cached(D, noon)).toEqual([]);
    const crates = s.jobs.cached(D, night);
    expect(crates).toHaveLength(1);
    expect(crates[0]).toMatchObject({ job: 'job.hollister', mark: 'job.cache.hollister' });
    expect(s.jobs.cached(D, lost.claimBy + 1)).toEqual([]);
    expect(s.jobs.claimCached('job.hollister', lost.at, lost.good)).toBeDefined();
    expect(s.jobs.claimCached('job.hollister', lost.at, lost.good)).toBeUndefined();
    expect(s.jobs.cached(D, night)).toEqual([]);
  });

  it('notes the skim in the warehouse container, so the heist sees it gone', () => {
    const s = setup();
    honest(s);
    s.hand().suspicion = 10;
    s.jobs.work('port.bayfield', 'job.hollister', s.sheet(true));
    const taken = Object.values(s.state.districts ?? {}).flatMap((d) =>
      Object.values(d.containers ?? {}).flatMap((c) => Object.values(c.taken ?? {})),
    );
    expect(taken.reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
  });
});

describe('the carry stage and the latch (plan 18 piece E)', () => {
  const counter = (s: ReturnType<typeof setup>): string =>
    s.jobs.work('port.bayfield', 'job.hollister', s.sheet(false), { counter: true });
  const D = 'district.bayfield';
  const carryAll = (s: ReturnType<typeof setup>): void => {
    const c = s.jobs.carry(D)!;
    for (let i = 0; i < c.state.plan.crates; i++) {
      takeUp(c.state);
      stackCrate(c.state);
    }
  };

  it('pays the sheet at the counter, sets the carry and does not skip the day', () => {
    const s = setup();
    const t0 = s.state.environment.clock.gameSeconds;
    const purse = s.state.player.purse;
    const text = counter(s);
    expect(text).toContain('crates for you to carry');
    expect(s.state.environment.clock.gameSeconds).toBe(t0);
    expect(s.state.player.purse).toBeGreaterThan(purse);
    expect(s.jobs.carry(D)).toMatchObject({
      job: 'job.hollister',
      pickupMark: 'job.pickup.hollister',
      stackMark: 'job.stack.hollister',
      doorId: 'hollister_warehouse.door0',
    });
    // A harbor-tab shift never sets a carry.
    const h = setup();
    h.jobs.work('port.bayfield', 'job.hollister', h.sheet(false));
    expect(h.jobs.carry(D)).toBeUndefined();
  });

  it('says on the bus whether a shift set the carry, and when the carry ends', () => {
    const s = setup();
    const worked: { carry?: boolean }[] = [];
    const ended: { crates: number; outcome: string }[] = [];
    s.ctx.events.on('ShiftWorked', (e) => worked.push(e));
    s.ctx.events.on('ShiftCarryEnded', (e) => ended.push(e));
    counter(s);
    expect(worked[0]?.carry).toBe(true);
    carryAll(s);
    s.jobs.finishCarry('job.hollister');
    expect(ended).toHaveLength(1);
    expect(ended[0]).toMatchObject({ crates: 4, outcome: 'stacked' });
    const h = setup();
    const hw: { carry?: boolean }[] = [];
    h.ctx.events.on('ShiftWorked', (e) => hw.push(e));
    h.jobs.work('port.bayfield', 'job.hollister', h.sheet(false));
    expect(hw[0]?.carry).toBe(false);
  });

  it('pays a quarter a crate and counts a full carry double toward what you know', () => {
    const s = setup();
    counter(s);
    const before = s.state.player.purse;
    carryAll(s);
    s.jobs.finishCarry('job.hollister');
    expect(s.state.player.purse - before).toBe(4 * 25);
    expect(s.hand().carried).toBe(1);
    // Shift 1 plus one carried shift is two points: the rounds.
    expect(s.hand().rounds).toBe(true);
    expect(s.jobs.carry(D)).toBeUndefined();
  });

  it('swaps the "crates to carry" line on the sheet for how the carrying went', () => {
    const s = setup();
    counter(s);
    const lines = () => s.jobs.snapshot('port.bayfield', 'job.hollister')!.jobs[0]!.result ?? [];
    expect(lines().join(' ')).toContain('crates for you to carry');
    carryAll(s);
    s.jobs.finishCarry('job.hollister');
    const after = lines().join(' ');
    expect(after).not.toContain('crates for you to carry');
    expect(after).toContain('You carried 4 of 4 crates');
  });

  it('slips the bolt: the door is unlocked that night only, and no pick is needed', () => {
    const s = setup();
    s.jobs.work('port.bayfield', 'job.hollister', s.sheet(false));
    s.next();
    counter(s);
    expect(s.hand().rounds).toBe(true);
    const c = s.jobs.carry(D)!;
    expect(c.state.plan.latchKnown).toBe(true);
    carryAll(s);
    expect(c.state.phase).toBe('bolt');
    expect(boltTick(c.state, 2, true, false)).toBe('slipped');
    s.jobs.finishCarry('job.hollister');
    const day = Math.floor(s.state.environment.clock.gameSeconds / SECONDS_PER_GAME_DAY);
    expect(s.hand().latchNight).toBe(day);
    expect(s.state.districts?.[D]?.doors['hollister_warehouse.door0']).toEqual({
      how: 'picked',
      night: day,
    });
  });

  it('is paid nothing and gets no latch when seen at the bolt', () => {
    const s = setup();
    s.jobs.work('port.bayfield', 'job.hollister', s.sheet(false));
    s.next();
    counter(s);
    const before = s.state.player.purse;
    const c = s.jobs.carry(D)!;
    carryAll(s);
    expect(boltTick(c.state, 0.5, true, true)).toBe('seen');
    s.jobs.finishCarry('job.hollister');
    expect(s.state.player.purse).toBe(before);
    expect(s.hand().latchNight).toBeUndefined();
  });

  it('can be skipped only after a perfect sheet, and the day then goes by', () => {
    const s = setup();
    counter(s);
    const snap = s.jobs.snapshot('port.bayfield', 'job.hollister')!.jobs[0]!;
    expect(snap.carry?.skippable).toBe(true);
    const text = s.jobs.skipCarry('job.hollister');
    expect(text).toContain('lets you off');
    expect(s.jobs.carry(D)).toBeUndefined();
    const hour = (s.state.environment.clock.gameSeconds % SECONDS_PER_GAME_DAY) / 3600;
    expect(hour).toBe(18);
    expect(s.hand().latchNight).toBeUndefined();
    // A sheet with a wrong line can't skip.
    const w = setup();
    const lines = w.jobs.manifest('job.hollister').lines.map((l) => ({ count: l.actual + 1 }));
    w.jobs.work('port.bayfield', 'job.hollister', lines, { counter: true });
    expect(w.jobs.snapshot('port.bayfield', 'job.hollister')!.jobs[0]!.carry?.skippable).toBe(
      false,
    );
    expect(w.jobs.skipCarry('job.hollister')).toContain('wants the crates carried');
  });

  it('lapses with the shift day: crates stacked are paid, no more', () => {
    const s = setup();
    counter(s);
    const c = s.jobs.carry(D)!;
    takeUp(c.state);
    stackCrate(c.state);
    const before = s.state.player.purse;
    s.tick(c.state.plan.endAt + 3600);
    expect(s.jobs.carry(D)).toBeUndefined();
    expect(s.state.player.purse - before).toBe(25);
    expect(s.hand().carried).toBe(0);
  });
});

describe('working the winter through and the foreman’s hooks (plan 18 piece F)', () => {
  const D = 'port.bayfield';

  it('quotes the weeks left to ice-out and pays the batch rate, with no bonus and no knowledge', () => {
    const s = setup();
    const q = s.jobs.winterQuote(D)!;
    // 10 Jan to 1 Apr: the weeks left, each a game day.
    expect(q.weeks).toBeGreaterThan(8);
    expect(q.weeks).toBeLessThan(16);
    expect(q.cents).toBe(q.weeks * Math.round(600 * 0.75));
    expect(q.lostHidden).toBe(false);
    const purse = s.state.player.purse;
    const msg = s.jobs.workWinter(D)!;
    expect(msg).toContain(`${q.weeks} weeks`);
    expect(s.state.player.purse - purse).toBe(q.cents);
    expect(s.hand().shifts).toBe(q.weeks);
    expect(s.hand().honest).toBe(q.weeks);
    expect(s.hand().rounds).toBe(false);
    expect(s.hand().suspicion).toBe(0);
    // Nothing left to work through afterwards.
    expect(s.jobs.winterQuote(D)).toBeUndefined();
    expect(s.jobs.workWinter(D)).toBeUndefined();
  });

  it('is never more than 75 percent of the plain wage, and warns of the spring count', () => {
    const s = setup();
    s.jobs.work(D, 'job.hollister', s.sheet(true));
    s.next();
    const q = s.jobs.winterQuote(D)!;
    expect(q.lostHidden).toBe(true);
    expect(q.cents / q.weeks).toBeLessThanOrEqual(700 * 0.75);
  });

  it('is not offered to a hand who has been let go', () => {
    const s = setup();
    s.jobs.work(D, 'job.hollister', s.sheet(false));
    s.hand().fired = true;
    expect(s.jobs.winterQuote(D)).toBeUndefined();
  });

  it('counts batch weeks as shift events marked batch, which the ambition skips', () => {
    const s = setup();
    const seen: unknown[] = [];
    s.ctx.events.on('ShiftWorked', (e) => seen.push(e));
    s.jobs.workWinter(D);
    expect(seen).toEqual([expect.objectContaining({ batch: true, honest: true })]);
    expect(counterForEvent('ShiftWorked', seen[0], 0)).toBeUndefined();
    expect(counterForEvent('ShiftWorked', { honest: true }, 0)).toBe('winterShifts');
    expect(counterForEvent('ShiftWorked', { honest: false }, 0)).toBeUndefined();
  });

  it('writes the logbook line for being taken on', () => {
    const s = setup();
    const stats = { n: 0 };
    s.ctx.events.on('ShiftWorked', () => stats.n++);
    s.jobs.work(D, 'job.hollister', s.sheet(false));
    expect(stats.n).toBe(1);
  });

  it('sends the foreman’s letter when the wage is docked, and announces hiring at freeze-up', () => {
    const s = setup();
    s.jobs.work(D, 'job.hollister', s.sheet(false));
    s.next();
    s.hand().suspicion = 58;
    s.jobs.work(D, 'job.hollister', s.sheet(true));
    expect(s.fired).toContain('event.foreman_letter');
    const h = setup();
    h.ctx.events.emit('HarborFrozen', { port: D });
    h.ctx.events.emit('HarborFrozen', { port: 'port.ashland' });
    expect(h.fired.filter((f) => f === 'event.foreman_hiring')).toHaveLength(1);
  });
});
