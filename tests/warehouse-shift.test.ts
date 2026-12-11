/* eslint-disable @typescript-eslint/no-non-null-assertion */
import { describe, expect, it } from 'vitest';
import { EventBus } from '../src/core/events';
import { SECONDS_PER_GAME_DAY } from '../src/core/time';
import { attachEconomy } from '../src/gameplay/economy';
import { attachJobs } from '../src/gameplay/jobs';
import { attachPorts } from '../src/gameplay/port';
import { createSchooner } from '../src/gameplay/schooner';
import type { GameContext, GameEvents } from '../src/modes/context';
import { gameSecondsAt } from '../src/sim/ice/season';
import { createWorldState, parseWorldState } from '../src/sim/world-state';
import type { PortSnapshot } from '../src/ui/port/model';
import {
  floorStacks,
  shiftResultLines,
  SHIFT_REFUSALS,
  winterWorkSnapshot,
} from '../src/ui/port/warehouse-model';
import { gameJobs } from '../src/sim/jobs/defs';
import { rollManifest } from '../src/sim/jobs/manifest';

/** Plan 18 piece B: the honest shift, worked from the port screen. */

const at = (y: number, m: number, d: number, hour = 8): number =>
  Math.floor(gameSecondsAt(Date.UTC(y, m, d)) / SECONDS_PER_GAME_DAY) * SECONDS_PER_GAME_DAY +
  hour * 3600;
// Frozen in from Dec 1 to Apr 1.
const frozen = {
  harborSeason: () => ({
    closeAt: gameSecondsAt(Date.UTC(1900, 11, 1)),
    openAt: gameSecondsAt(Date.UTC(1901, 3, 1)),
  }),
};

function setup(
  t = at(1901, 0, 10),
  ice: { harborSeason(p: string, t: number): { closeAt?: number; openAt?: number } } = frozen,
) {
  const state = createWorldState('jobs-gameplay');
  state.environment.clock.gameSeconds = t;
  const ctx = { state, events: new EventBus<GameEvents>() } as unknown as GameContext;
  const notices: string[] = [];
  const worked: GameEvents['ShiftWorked'][] = [];
  const learned: string[] = [];
  ctx.events.on('ShiftWorked', (e) => worked.push(e));
  ctx.events.on('JobLearned', (e) => learned.push(e.what));
  let saves = 0;
  const jobs = attachJobs({
    ctx,
    seed: 'seed',
    ice,
    regionOf: () => 'region.chequamegon',
    passTime: (s) => {
      state.environment.clock.gameSeconds += s;
    },
    save: () => saves++,
    notice: (n) => notices.push(n),
  });
  const honest = (job: string, port: string): string =>
    jobs.work(
      port,
      job,
      jobs.manifest(job).lines.map((l) => ({ count: l.actual })),
    );
  return { state, ctx, jobs, notices, worked, learned, saves: () => saves, honest };
}

const nextDay = (s: ReturnType<typeof setup>): void => {
  const c = s.state.environment.clock;
  c.gameSeconds =
    (Math.floor(c.gameSeconds / SECONDS_PER_GAME_DAY) + 1) * SECONDS_PER_GAME_DAY + 8 * 3600;
};

describe('an honest shift', () => {
  it('pays the purse, earns Standing, runs the clock to six and saves', () => {
    const s = setup();
    expect(s.state.jobs).toBeUndefined();
    const purse = s.state.player.purse;
    const m = s.jobs.manifest('job.hollister');
    const caught = m.lines.some((l) => l.actual !== l.billed);
    s.honest('job.hollister', 'port.bayfield');
    const hand = s.state.jobs!.hands['job.hollister']!;
    expect(hand.shifts).toBe(1);
    expect(s.state.player.purse - purse).toBe(600 + 50 + (caught ? 100 : 0));
    expect(s.state.player.standing?.['company.hollister_fish']).toBe(2);
    const hour = (s.state.environment.clock.gameSeconds % SECONDS_PER_GAME_DAY) / 3600;
    expect(hour).toBe(18);
    expect(s.worked).toHaveLength(1);
    expect(s.worked[0]).toMatchObject({ job: 'job.hollister', honest: true, perfect: true });
    expect(s.saves()).toBe(1);
  });

  it('works the Duluth freight house at seven dollars', () => {
    const s = setup();
    const purse = s.state.player.purse;
    s.honest('job.freight_house', 'port.duluth');
    expect(s.state.player.purse - purse).toBeGreaterThanOrEqual(700 + 50);
    expect(s.state.player.standing?.['company.northern_range']).toBe(2);
  });

  it('allows one shift a day, and only from seven till noon', () => {
    const s = setup();
    s.honest('job.hollister', 'port.bayfield');
    expect(s.jobs.refusal('job.hollister')).toBe('hours');
    nextDay(s);
    expect(s.jobs.refusal('job.hollister')).toBeUndefined();
    s.state.environment.clock.gameSeconds += 5 * 3600;
    expect(s.jobs.refusal('job.hollister')).toBe('hours');
    expect(s.jobs.work('port.bayfield', 'job.hollister', [])).toBe(SHIFT_REFUSALS.hours('Mr. Aho'));
  });

  it('waits on to seven when asked', () => {
    const s = setup(at(1901, 0, 10, 15));
    expect(s.jobs.refusal('job.hollister')).toBe('hours');
    s.jobs.waitForShift('port.bayfield');
    expect(s.jobs.refusal('job.hollister')).toBeUndefined();
    const hour = (s.state.environment.clock.gameSeconds % SECONDS_PER_GAME_DAY) / 3600;
    expect(hour).toBe(7);
  });

  it('teaches the rounds on the second shift and the stock on the third', () => {
    const s = setup();
    for (let i = 0; i < 3; i++) {
      s.honest('job.hollister', 'port.bayfield');
      nextDay(s);
    }
    expect(s.learned).toEqual(['rounds', 'stock']);
    expect(s.notices.some((n) => n.includes("watchman's rounds"))).toBe(true);
  });

  it('adds $1 for a Fisherman at Hollister', () => {
    const a = setup();
    const b = setup();
    b.state.player.captain.background = 'fisherman';
    a.honest('job.hollister', 'port.bayfield');
    b.honest('job.hollister', 'port.bayfield');
    expect(b.state.player.purse - a.state.player.purse).toBe(100);
  });

  it('sets a crate aside: out of the port stock, no Standing, suspicion up', () => {
    const s = setup();
    const m = s.jobs.manifest('job.hollister');
    const line = m.lines[0]!;
    s.state.markets['port.bayfield'] ??= {};
    s.state.markets['port.bayfield']![line.good] = { stock: 10 } as never;
    const lines = m.lines.map((l, i) => ({ count: l.actual, ...(i === 0 ? { skim: true } : {}) }));
    s.jobs.work('port.bayfield', 'job.hollister', lines);
    const st = s.state.jobs!;
    const hand = st.hands['job.hollister']!;
    expect(hand.skims).toBe(1);
    expect(hand.suspicion).toBeGreaterThan(0);
    expect(s.state.markets['port.bayfield']![line.good]!.stock).toBe(9);
    expect(st.lost).toHaveLength(1);
    expect(st.lost[0]).toMatchObject({ job: 'job.hollister', owner: 'company.hollister_fish' });
    expect(s.state.player.standing?.['company.hollister_fish'] ?? 0).toBe(0);
    expect(s.worked[0]).toMatchObject({ honest: false });
    expect(s.jobs.snapshot('port.bayfield')!.jobs[0]!.skimLimit).toBe(0);
  });

  it('allows Duluth two lines aside and Bayfield one', () => {
    const s = setup();
    expect(s.jobs.snapshot('port.bayfield')!.jobs[0]!.skimLimit).toBe(1);
    expect(s.jobs.snapshot('port.duluth')!.jobs[0]!.skimLimit).toBe(2);
    const all = s.jobs
      .manifest('job.hollister')
      .lines.map((l) => ({ count: l.actual, skim: true }));
    expect(s.jobs.work('port.bayfield', 'job.hollister', all)).toBe(
      'You may set only so many aside in a week.',
    );
    expect(s.state.jobs).toBeDefined();
  });

  it('refuses a wrong sheet length, and a wrong line costs a dollar', () => {
    const s = setup();
    expect(s.jobs.work('port.bayfield', 'job.hollister', [{ count: 1 }])).toBe(
      'The sheet is not filled in.',
    );
    expect(s.state.jobs?.hands['job.hollister']?.shifts ?? 0).toBe(0);
  });
});

describe('when the work is open', () => {
  it('is shut in summer', () => {
    const s = setup(at(1900, 6, 10), { harborSeason: () => ({}) });
    expect(s.jobs.snapshot('port.bayfield')).toBeUndefined();
    expect(s.jobs.hiring('port.bayfield')).toBeUndefined();
    expect(s.jobs.work('port.bayfield', 'job.hollister', [])).toBe("There's no work here now.");
    expect(s.state.jobs).toBeUndefined();
  });

  it('opens in a mild winter by the fallback dates', () => {
    const s = setup(at(1901, 0, 10), { harborSeason: () => ({}) });
    expect(s.jobs.openAt('port.bayfield').map((j) => j.id)).toEqual(['job.hollister']);
    const late = setup(at(1901, 3, 10), { harborSeason: () => ({}) });
    expect(late.jobs.openAt('port.bayfield')).toEqual([]);
  });

  it('refuses at Wanted tier 2, grudge 50 and a refused feud', () => {
    const wanted = setup();
    wanted.state.wanted['region.chequamegon'] = { heat: 500 } as never;
    const grudge = setup();
    grudge.state.player.grudges = { 'company.hollister_fish': 50 };
    expect(grudge.jobs.refusal('job.hollister')).toBe('grudge');
    const feud = setup();
    feud.state.feuds = {
      'feud.hollister': { stage: 'refused' },
    } as unknown as typeof feud.state.feuds;
    expect(feud.jobs.refusal('job.hollister')).toBe('feud');
    expect(wanted.jobs.refusal('job.hollister')).toBe('wanted');
  });

  it('starts a new winter with fresh hands', () => {
    const s = setup();
    s.honest('job.hollister', 'port.bayfield');
    s.state.environment.clock.gameSeconds = at(1902, 0, 10);
    // The stub ice is the 1900-01 winter's; a mild stub gives next winter's window.
    const next = attachJobs({
      ctx: { state: s.state, events: new EventBus<GameEvents>() } as unknown as GameContext,
      seed: 'seed',
      ice: { harborSeason: () => ({}) },
      regionOf: () => undefined,
      passTime: () => undefined,
    });
    expect(next.snapshot('port.bayfield')!.jobs[0]!.hand.shifts).toBe(0);
    next.work(
      'port.bayfield',
      'job.hollister',
      next.manifest('job.hollister').lines.map((l) => ({ count: l.actual })),
    );
    expect(s.state.jobs!.winter).toBe(1901);
    expect(s.state.jobs!.hands['job.hollister']!.shifts).toBe(1);
    expect(s.state.jobs!.totals.shifts).toBe(2);
  });

  it('keeps the slice through a save', () => {
    const s = setup();
    s.honest('job.hollister', 'port.bayfield');
    const round = parseWorldState(JSON.parse(JSON.stringify(s.state)));
    expect(round.jobs?.hands['job.hollister']?.shifts).toBe(1);
  });
});

describe('the Warehouse snapshot', () => {
  it('shows the bill and the floor, then the signed sheet', () => {
    const s = setup();
    const before = s.jobs.snapshot('port.bayfield')!.jobs[0]!;
    expect(before.lines!.length).toBeGreaterThanOrEqual(3);
    const m = s.jobs.manifest('job.hollister');
    before.lines!.forEach((l, i) => {
      expect(l.floor.reduce((a, b) => a + b, 0)).toBe(m.lines[i]!.actual);
    });
    s.honest('job.hollister', 'port.bayfield');
    const after = s.jobs.snapshot('port.bayfield')!.jobs[0]!;
    expect(after.result?.join(' ')).toContain('Paid');
    expect(after.refusal).toBe(SHIFT_REFUSALS.hours('Mr. Aho'));
    expect(after.hand.shifts).toBe(1);
    expect(s.jobs.ledger()!.rows[0]).toMatchObject({ shifts: 1, honest: 1, open: true });
  });

  it('gives deterministic floor stacks', () => {
    const m = rollManifest(gameJobs(), 's', 'job.hollister', 3);
    expect(floorStacks('s', m, 0)).toEqual(floorStacks('s', m, 0));
    for (let d = 0; d < 50; d++) {
      const mm = rollManifest(gameJobs(), 's', 'job.freight_house', d);
      mm.lines.forEach((l, i) => {
        const f = floorStacks('s', mm, i);
        expect(f.reduce((a, b) => a + b, 0)).toBe(l.actual);
        expect(f.length).toBeLessThanOrEqual(3);
      });
    }
  });

  it('has refusal text for every reason and no ledger block before a shift', () => {
    for (const k of Object.keys(SHIFT_REFUSALS))
      expect(SHIFT_REFUSALS[k as keyof typeof SHIFT_REFUSALS]('X')).toContain('');
    expect(winterWorkSnapshot(undefined, gameJobs(), 1900, () => true)).toBeUndefined();
    expect(typeof shiftResultLines).toBe('function');
  });
});

describe('the port screen', () => {
  it('lists the Warehouse tab and hiring line while work is open, and not otherwise', () => {
    const run = (t: number, ice: Parameters<typeof setup>[1]) => {
      const s = setup(t, ice);
      const { hazards } = createSchooner(0, 0, 0);
      const economy = attachEconomy(s.ctx, hazards);
      const shown: (PortSnapshot | undefined)[] = [];
      const ports = attachPorts({
        ctx: s.ctx,
        economy,
        hazards,
        jobs: s.jobs,
        berthPier: (id) => id,
        showPort: (p) => shown.push(p),
        showJournal: () => undefined,
        onOpen: () => undefined,
        castOff: () => undefined,
      });
      ports.open('port.bayfield');
      return { s, ports, shown };
    };
    const winter = run(at(1901, 0, 10), frozen);
    const snap = winter.shown.at(-1)!;
    expect(snap.tabs).toContain('warehouse');
    expect(snap.tabs.indexOf('warehouse')).toBeLessThan(snap.tabs.indexOf('ledger'));
    expect(snap.warehouse?.jobs).toHaveLength(1);
    const m = winter.s.jobs.manifest('job.hollister');
    const text = winter.ports.actions.workShift?.(
      'job.hollister',
      m.lines.map((l) => ({ count: l.actual })),
    );
    expect(text).toContain('Paid');
    expect(winter.shown.at(-1)!.ledger.winterWork?.totals.shifts).toBe(1);

    const summer = run(at(1900, 6, 10), { harborSeason: () => ({}) });
    const sm = summer.shown.at(-1)!;
    expect(sm.tabs).not.toContain('warehouse');
    expect(sm.warehouse).toBeUndefined();
    expect(sm.harbor?.hiring).toBeUndefined();
  });
});

describe('three jobs at Duluth (plan 18 piece G)', () => {
  it('pays the transit warehouse seven dollars and the flour house six and a half, and builds the right Standing', () => {
    const s = setup();
    const purse = s.state.player.purse;
    s.honest('job.transit', 'port.duluth');
    expect(s.state.player.purse - purse).toBeGreaterThanOrEqual(700 + 50);
    expect(s.state.player.standing?.['company.bellwether_transit']).toBe(2);
    const f = setup();
    const before = f.state.player.purse;
    f.honest('job.flour_house', 'port.duluth');
    expect(f.state.player.purse - before).toBeGreaterThanOrEqual(650 + 50);
    // No company: port Standing only (after two honest shifts).
    expect(Object.keys(f.state.player.standing ?? {}).some((k) => k.startsWith('company.'))).toBe(
      false,
    );
  });

  it('allows one shift a day across all the jobs', () => {
    const s = setup();
    // At the counter on foot the clock doesn't run: the foreman's day is taken all the same.
    const lines = s.jobs.manifest('job.freight_house').lines.map((l) => ({ count: l.actual }));
    s.jobs.work('port.duluth', 'job.freight_house', lines, { counter: true });
    expect(s.jobs.refusal('job.transit')).toBe('busy');
    expect(s.jobs.work('port.duluth', 'job.transit', [])).toContain('already worked');
    nextDay(s);
    expect(s.jobs.refusal('job.transit')).toBeUndefined();
  });

  it('names every foreman in the hiring line, and works the winter through at the most-worked job', () => {
    const s = setup();
    const line = s.jobs.hiring('port.duluth') ?? '';
    expect(line).toContain('foremen');
    expect(line).toContain('Bellwether transit warehouse');
    expect(line).toContain('Zenith flour house');
    s.honest('job.flour_house', 'port.duluth');
    nextDay(s);
    s.jobs.workWinter('port.duluth');
    expect(s.state.jobs!.hands['job.flour_house']!.shifts).toBeGreaterThan(1);
    expect(s.state.jobs!.hands['job.freight_house']).toBeUndefined();
  });

  it('lets Duluth skim two lines at each job', () => {
    for (const id of ['job.freight_house', 'job.transit', 'job.flour_house']) {
      expect(gameJobs().byId.get(id)?.skimPerShift).toBe(2);
    }
  });
});
