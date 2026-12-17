/* eslint-disable @typescript-eslint/no-non-null-assertion */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import bayfieldLayout from '../data/districts/bayfield.json';
import duluthLayout from '../data/districts/duluth.json';
import { districtsFileSchema } from '../data/schemas/districts';
import { crimesFileSchema } from '../data/schemas/law';
import { SECONDS_PER_GAME_DAY } from '../src/core/time';
import { gameSecondsAt } from '../src/sim/ice/season';
import { lakeIceFor } from '../src/sim/ice/ice';
import { gameJobs, jobDef, jobsAt } from '../src/sim/jobs/defs';
import {
  rollManifest,
  scoreTally,
  type Manifest,
  type TallyEntry,
  type TallyScore,
} from '../src/sim/jobs/manifest';
import {
  jobOpen,
  jobWindow,
  knowledgeUntil,
  reportAt,
  shiftHours,
  type JobWindow,
} from '../src/sim/jobs/season';
import {
  fireHand,
  hireRefusal,
  knows,
  makeGood,
  onEmployerCrime,
  shiftRefusal,
  slipLatch,
  springCount,
  workShift,
  type HireContext,
  type ShiftInput,
} from '../src/sim/jobs/shift';
import { createJobsState, handOf, syncWinter } from '../src/sim/jobs/state';
import { makeGoodCents, recountChance, suspicionWord, wageMul } from '../src/sim/jobs/suspicion';
import { createWorldState, worldStateSchema } from '../src/sim/world-state';

const defs = gameJobs();
const rules = defs.rules;
const read = (f: string): unknown =>
  JSON.parse(readFileSync(join(import.meta.dirname, '..', 'data', f), 'utf8'));

// A January window: a stub ice that is closed from Dec 1 to Apr 1.
const jan = gameSecondsAt(Date.UTC(1901, 0, 10));
const win: JobWindow = {
  winter: 1900,
  from: gameSecondsAt(Date.UTC(1900, 11, 1)),
  to: gameSecondsAt(Date.UTC(1901, 3, 1)),
  mild: false,
};
const dayOf = (n: number): number => Math.floor(win.from / SECONDS_PER_GAME_DAY) + n;
const at = (day: number, hour = 8): number => day * SECONDS_PER_GAME_DAY + hour * 3600;

const manifest = (lines: [number, number][]): Manifest => ({
  job: 'job.hollister',
  day: 0,
  lines: lines.map(([billed, actual]) => ({
    table: 'loot.fish_warehouse',
    good: 'good.salt',
    billed,
    actual,
  })),
});
const honest = (m: Manifest): TallyEntry[] => m.lines.map((l) => ({ count: l.actual }));

function shift(
  state: ReturnType<typeof createJobsState>,
  jobId: string,
  day: number,
  m: Manifest,
  entries: TallyEntry[],
  extra: Partial<ShiftInput> = {},
) {
  const r = workShift(defs, state, jobId, {
    seed: 'seed',
    t: at(day),
    window: win,
    manifest: m,
    entries,
    carriedCrates: 0,
    companyStanding: 0,
    dawnHour: 6,
    ...extra,
  });
  if (!r.ok) throw new Error(r.reason);
  return r.effects;
}

describe('jobs data', () => {
  it('points at real ports, districts, buildings, posts and crimes', () => {
    const districts = districtsFileSchema.parse(read('districts.json'));
    const layouts: Record<string, { buildings: { id: string }[]; marks: { id: string }[] }> = {
      'district.bayfield': bayfieldLayout,
      'district.duluth': duluthLayout,
    };
    const crimes = crimesFileSchema.parse(read('crimes.json'));
    expect(crimes.some((c) => c.id === rules.consequences.crime)).toBe(true);
    for (const job of defs.jobs) {
      const d = districts.find((x) => x.id === job.district)!;
      expect(d.port, job.id).toBe(job.port);
      const layout = layouts[job.district]!;
      for (const b of job.buildings) {
        expect(
          layout.buildings.map((x) => x.id),
          b,
        ).toContain(b);
        const target = d.targets.find((t) => t.building === b)!;
        expect(target.owner, b).toBe(job.employer);
        expect(target.lock.hours[0], b).toBe(rules.hours.locksAt);
      }
      for (const p of job.posts)
        expect(
          layout.marks.map((m) => m.id),
          p,
        ).toContain(p);
    }
  });

  it('indexes the jobs by port', () => {
    expect(jobsAt(defs, 'port.bayfield').map((j) => j.id)).toEqual(['job.hollister']);
    expect(jobsAt(defs, 'port.duluth').map((j) => j.id)).toEqual([
      'job.freight_house',
      'job.transit',
      'job.flour_house',
    ]);
    expect(() => jobDef(defs, 'job.nope')).toThrow();
  });
});

describe('the winter window', () => {
  it('follows the ice, and falls back to Dec 20 – Mar 31 in a mild winter', () => {
    const ice = lakeIceFor('test');
    const w = jobWindow(rules, ice, 'port.duluth', jan);
    expect(w).toBeDefined();
    const { closeAt, openAt } = ice.harborSeason('port.duluth', jan);
    if (closeAt !== undefined) {
      expect(w!.from).toBe(closeAt);
      expect(w!.mild).toBe(false);
      if (openAt !== undefined) expect(w!.to).toBe(openAt);
    }
    const mild = jobWindow(rules, { harborSeason: () => ({}) }, 'port.bayfield', jan)!;
    expect(mild.mild).toBe(true);
    expect(mild.from).toBe(gameSecondsAt(Date.UTC(1900, 11, 20)));
    expect(mild.to).toBe(gameSecondsAt(Date.UTC(1901, 2, 31)));
    expect(jobOpen(mild, jan)).toBe(true);
    expect(jobOpen(mild, mild.to)).toBe(false);
  });

  it('lands a report at ice-out, or the next dawn after it', () => {
    expect(reportAt(win, win.from + 100, 6)).toBe(win.to);
    const after = reportAt(win, win.to + 10, 6);
    expect(after).toBeGreaterThan(win.to);
    expect((after % SECONDS_PER_GAME_DAY) / 3600).toBe(6);
  });

  it('starts shifts between 7 and 12', () => {
    expect(shiftHours(rules, at(5, 6)).canStart).toBe(false);
    expect(shiftHours(rules, at(5, 9)).canStart).toBe(true);
    expect(shiftHours(rules, at(5, 15)).canStart).toBe(false);
    expect(shiftHours(rules, at(5, 9)).endAt).toBe(at(5, 18));
  });
});

describe('manifests and tally sheets', () => {
  it('are deterministic, in range and about 30% off', () => {
    const a = rollManifest(defs, 's', 'job.hollister', 40);
    expect(rollManifest(defs, 's', 'job.hollister', 40)).toEqual(a);
    expect(rollManifest(defs, 's', 'job.hollister', 41)).not.toEqual(a);
    let off = 0;
    let n = 0;
    for (let d = 0; d < 1000; d++) {
      const m = rollManifest(defs, 's', 'job.freight_house', d);
      expect(m.lines.length).toBeGreaterThanOrEqual(3);
      expect(m.lines.length).toBeLessThanOrEqual(5);
      for (const l of m.lines) {
        expect(l.billed).toBeGreaterThanOrEqual(3);
        expect(l.billed).toBeLessThanOrEqual(12);
        expect(l.actual).toBeGreaterThanOrEqual(1);
        if (l.actual !== l.billed) off++;
        n++;
      }
    }
    expect(off / n).toBeGreaterThan(0.24);
    expect(off / n).toBeLessThan(0.36);
  });

  it('scores right, wrong, caught errors and skims', () => {
    const m = manifest([
      [5, 5],
      [6, 4],
      [8, 8],
    ]);
    const perfect = scoreTally(m, honest(m), 1);
    expect(perfect).toMatchObject({ ok: true, score: { perfect: true, caught: 1, wrong: 0 } });
    const wrong = scoreTally(m, [{ count: 5 }, { count: 6 }, { count: 8 }], 1);
    expect(wrong).toMatchObject({ ok: true, score: { perfect: false, wrong: 1, caught: 0 } });
    const skim = scoreTally(m, [{ count: 5 }, { count: 4, skim: true }, { count: 8 }], 1);
    expect(skim).toMatchObject({ ok: true, score: { skims: [{ line: 1, short: true }] } });
    expect(skim).toMatchObject({
      ok: true,
      score: { skims: [{ line: 1, short: true, covered: false }] },
    });
    expect(scoreTally(m, [{ count: 5 }], 1)).toEqual({ ok: false, reason: 'lines' });
    const two = [{ count: 5, skim: true }, { count: 4, skim: true }, { count: 8 }];
    expect(scoreTally(m, two, 1)).toEqual({ ok: false, reason: 'tooManySkims' });
    expect(scoreTally(m, two, 2).ok).toBe(true);
  });
});

describe("a skim covered by the teamster's extra crate", () => {
  const sc = (lines: [number, number][], e: TallyEntry[]) =>
    scoreTally(manifest(lines), e, 1) as { ok: true; score: TallyScore };

  it('is right when the count left matches the bill, and is not a caught error', () => {
    const r = sc([[5, 6]], [{ count: 5, skim: true }]).score;
    expect(r).toMatchObject({ perfect: true, caught: 0, wrong: 0 });
    expect(r.skims[0]).toMatchObject({ covered: true, short: false });
  });

  it('still scores the plain skim of a surplus line, and wrong counts as before', () => {
    const plain = sc([[5, 6]], [{ count: 6, skim: true }]).score;
    expect(plain).toMatchObject({ caught: 1, wrong: 0 });
    expect(plain.skims[0]?.covered).toBe(false);
    expect(sc([[5, 6]], [{ count: 5 }]).score.wrong).toBe(1);
    expect(sc([[5, 7]], [{ count: 5, skim: true }]).score.wrong).toBe(1);
    expect(sc([[5, 5]], [{ count: 4, skim: true }]).score.skims[0]?.covered).toBe(false);
  });

  it('on a line two over still reports one extra crate', () => {
    const r = sc([[5, 7]], [{ count: 6, skim: true }]).score;
    expect(r).toMatchObject({ caught: 1, wrong: 0 });
    expect(r.skims[0]?.covered).toBe(true);
  });

  it('costs 3 suspicion, 4.5 while he counts, with no small-line or further add', () => {
    const m = manifest([
      [3, 4],
      [4, 5],
    ]);
    const s = createJobsState(1900);
    const e = shift(s, 'job.hollister', dayOf(1), m, [{ count: 3, skim: true }, { count: 4 }], {
      seed: 'safe-1',
    });
    expect(e.suspicion.to).toBe(3);
    expect(e.lost).toHaveLength(1);
    expect(handOf(s, 'job.hollister').honest).toBe(0);
    expect(e.standing).toEqual([]);
    const c = createJobsState(1900);
    handOf(c, 'job.hollister').suspicion = 30;
    const f = shift(c, 'job.hollister', dayOf(1), m, [{ count: 3, skim: true }, { count: 4 }], {
      seed: 'safe-1',
    });
    expect(f.suspicion.to).toBe(34.5);
  });

  it('is never found by the recount, even at 99', () => {
    const m = manifest([[6, 7]]);
    for (let i = 0; i < 60; i++) {
      const s = createJobsState(1900);
      handOf(s, 'job.hollister').suspicion = 90;
      const e = shift(s, 'job.hollister', dayOf(1), m, [{ count: 6, skim: true }], {
        seed: `cov${i}`,
      });
      expect(e.recount).toMatchObject({ chance: 0, caught: false });
    }
  });

  it('a shift that also skims a plain line is recounted as usual', () => {
    const m = manifest([
      [6, 7],
      [6, 6],
    ]);
    const s = createJobsState(1900);
    handOf(s, 'job.freight_house').suspicion = 60;
    const e = shift(
      s,
      'job.freight_house',
      dayOf(1),
      m,
      [
        { count: 6, skim: true },
        { count: 6, skim: true },
      ],
      { seed: 'mix' },
    );
    expect(e.recount!.chance).toBeGreaterThan(0.2);
  });
});

describe('an honest shift', () => {
  const m = manifest([
    [5, 5],
    [6, 4],
    [8, 8],
  ]);

  it('pays the wage and bonuses, and earns Standing', () => {
    const s = createJobsState(1900);
    const e = shift(s, 'job.hollister', dayOf(1), m, honest(m));
    expect(e.payCents).toBe(600 + 50 + 100);
    expect(e.standing).toEqual([{ id: 'company.hollister_fish', delta: 2 }]);
    const e2 = shift(s, 'job.hollister', dayOf(2), m, honest(m));
    expect(e2.standing).toContainEqual({ id: 'port.bayfield', delta: 1 });
  });

  it('docks a wrong line, adds the Fisherman perk, and raises after four honest shifts', () => {
    const s = createJobsState(1900);
    const e = shift(s, 'job.hollister', dayOf(1), m, [{ count: 5 }, { count: 6 }, { count: 8 }], {
      background: 'background.fisherman',
    });
    expect(e.payCents).toBe(600 - 100 + 100);
    for (let i = 2; i <= 4; i++) shift(s, 'job.hollister', dayOf(i), m, honest(m));
    const raised = shift(s, 'job.hollister', dayOf(5), m, honest(m));
    expect(raised.payCents).toBe(650 + 50 + 100);
  });

  it('never pushes company Standing past the cap or takes it away', () => {
    const s = createJobsState(1900);
    expect(
      shift(s, 'job.hollister', dayOf(1), m, honest(m), { companyStanding: 39 }).standing[0],
    ).toEqual({
      id: 'company.hollister_fish',
      delta: 1,
    });
    expect(
      shift(s, 'job.hollister', dayOf(2), m, honest(m), { companyStanding: 60 }).standing.find(
        (x) => x.id.startsWith('company'),
      ),
    ).toBeUndefined();
  });

  it('teaches the rounds after two shifts (one if carried) and the stock after three', () => {
    const s = createJobsState(1900);
    expect(shift(s, 'job.hollister', dayOf(1), m, honest(m)).learned).toEqual([]);
    expect(shift(s, 'job.hollister', dayOf(2), m, honest(m)).learned).toEqual(['rounds']);
    expect(shift(s, 'job.hollister', dayOf(3), m, honest(m)).learned).toEqual(['stock']);
    const c = createJobsState(1900);
    expect(shift(c, 'job.hollister', dayOf(1), m, honest(m), { carriedCrates: 4 }).learned).toEqual(
      ['rounds'],
    );
    const hand = handOf(s, 'job.hollister');
    expect(knows(hand, rules, win, win.to - 1)).toMatchObject({ rounds: true, stock: true });
    expect(knows(hand, rules, win, knowledgeUntil(rules, win) + 1)).toEqual({
      rounds: false,
      stock: false,
    });
  });

  it('allows one shift a day and refuses outside the hours', () => {
    const s = createJobsState(1900);
    const job = jobDef(defs, 'job.hollister');
    const ctx = (t: number): HireContext => ({
      window: win,
      t,
      wantedTier: 0,
      grudge: 0,
      burned: [],
    });
    expect(shiftRefusal(defs, s, job, ctx(at(dayOf(1))))).toBeUndefined();
    shift(s, 'job.hollister', dayOf(1), m, honest(m));
    expect(shiftRefusal(defs, s, job, ctx(at(dayOf(1), 10)))).toBe('worked');
    expect(shiftRefusal(defs, s, job, ctx(at(dayOf(2), 15)))).toBe('hours');
  });
});

describe('hiring', () => {
  it('refuses by window, bar, Wanted tier, grudge, burning and feud', () => {
    const s = createJobsState(1900);
    const job = jobDef(defs, 'job.hollister');
    const ok: HireContext = {
      window: win,
      t: win.from + 10,
      wantedTier: 1,
      grudge: 49,
      burned: [],
    };
    expect(hireRefusal(defs, s, job, ok)).toBeUndefined();
    expect(hireRefusal(defs, s, job, { ...ok, t: win.to + 1 })).toBe('closed');
    expect(hireRefusal(defs, s, job, { ...ok, window: undefined })).toBe('closed');
    expect(hireRefusal(defs, s, job, { ...ok, wantedTier: 2 })).toBe('wanted');
    expect(hireRefusal(defs, s, job, { ...ok, grudge: 50 })).toBe('grudge');
    expect(hireRefusal(defs, s, job, { ...ok, burned: ['company.hollister_fish'] })).toBe('burned');
    expect(hireRefusal(defs, s, job, { ...ok, feudStage: 'refused' })).toBe('feud');
    expect(hireRefusal(defs, s, job, { ...ok, feudStage: 'undercut' })).toBeUndefined();
    s.barred.push('job.hollister');
    expect(hireRefusal(defs, s, job, ok)).toBe('barred');
  });
});

describe('skimming and suspicion', () => {
  const m = manifest([
    [8, 8],
    [9, 9],
    [3, 3],
  ]);
  const skimLine = (i: number): TallyEntry[] =>
    m.lines.map((l, j) => ({ count: l.actual, skim: i === j }));

  it('has the words and the recount odds of the plan', () => {
    expect(suspicionWord(rules, 0)).toBe('trusted');
    expect(suspicionWord(rules, 30)).toBe('counting');
    expect(suspicionWord(rules, 60)).toBe('docked');
    expect(suspicionWord(rules, 100)).toBe('letGo');
    expect(recountChance(rules, 60)).toBeCloseTo(0.3);
    expect(wageMul(rules, 60)).toBe(0.75);
    expect(wageMul(rules, 59)).toBe(1);
  });

  it('adds 15 for a skim, 10 more for a small line, and records the lost crate', () => {
    const s = createJobsState(1900);
    const e = shift(s, 'job.hollister', dayOf(1), m, skimLine(0), { seed: 'safe-1' });
    expect(e.suspicion.to).toBe(15);
    expect(e.lost).toHaveLength(1);
    expect(s.lost[0]).toMatchObject({ job: 'job.hollister', owner: 'company.hollister_fish' });
    expect(e.standing).toEqual([]);
    const small = createJobsState(1900);
    expect(
      shift(small, 'job.hollister', dayOf(1), m, skimLine(2), { seed: 'safe-1' }).suspicion.to,
    ).toBe(25);
  });

  it('is deterministic in the recount, and a caught hand is fired, barred and loses the crate', () => {
    const outcomes = new Set<boolean>();
    for (let i = 0; i < 80; i++) {
      const s = createJobsState(1900);
      handOf(s, 'job.hollister').suspicion = 55;
      const e = shift(s, 'job.hollister', dayOf(1), m, skimLine(2), { seed: `r${i}` });
      outcomes.add(e.recount!.caught);
      const again = createJobsState(1900);
      handOf(again, 'job.hollister').suspicion = 55;
      expect(
        shift(again, 'job.hollister', dayOf(1), m, skimLine(2), { seed: `r${i}` }).recount,
      ).toEqual(e.recount);
      if (e.recount!.caught) {
        expect(e.fired).toMatchObject({
          grudge: 10,
          standing: [{ id: 'company.hollister_fish', delta: -10 }],
        });
        expect(e.lost).toEqual([]);
        expect(s.barred).toContain('job.hollister');
        expect(e.queueReport).toBeDefined();
      }
    }
    expect(outcomes.size).toBe(2);
  });

  it('queues one report at 60, hushes it by redemption, and bars on firing at 100', () => {
    const s = createJobsState(1900);
    const hand = handOf(s, 'job.hollister');
    hand.suspicion = 58;
    const e = shift(s, 'job.hollister', dayOf(1), manifest([[9, 9]]), [{ count: 9, skim: true }], {
      seed: 'safe-2',
    });
    expect(e.suspicion.to).toBeGreaterThanOrEqual(60);
    if (!e.fired) {
      expect(e.queueReport?.reportAt).toBe(win.to);
      const again = shift(
        s,
        'job.hollister',
        dayOf(2),
        manifest([[9, 9]]),
        [{ count: 9, skim: true }],
        { seed: 'safe-2' },
      );
      expect(again.queueReport).toBeUndefined();
    }
    const calm = createJobsState(1900);
    const ch = handOf(calm, 'job.hollister');
    ch.suspicion = 62;
    ch.crimeId = 'crime.pilfering';
    ch.reportId = 'r1';
    const hm = manifest([[9, 9]]);
    let hush: { reportId?: string | undefined } | undefined;
    for (let i = 1; i <= 8 && !hush; i++)
      hush = shift(calm, 'job.hollister', dayOf(i), hm, honest(hm)).hush;
    expect(hush?.reportId).toBe('r1');
    expect(ch.suspicion).toBeLessThan(30);

    const f = createJobsState(1900);
    expect(fireHand(defs, f, 'job.freight_house').company).toBe('company.northern_range');
    expect(f.barred).toEqual(['job.freight_house']);
    expect(f.totals.firings).toBe(1);
  });

  it('slips the latch only once the rounds are known, and never after firing', () => {
    const s = createJobsState(1900);
    expect(slipLatch(s, 'job.hollister', 5)).toBe(false);
    handOf(s, 'job.hollister').rounds = true;
    expect(slipLatch(s, 'job.hollister', 5)).toBe(true);
    expect(handOf(s, 'job.hollister').latchNight).toBe(5);
    fireHand(defs, s, 'job.hollister');
    expect(slipLatch(s, 'job.hollister', 6)).toBe(false);
  });

  it('bumps suspicion for a burglary, more through the latch, and names you at 60', () => {
    const s = createJobsState(1900);
    const a = onEmployerCrime(defs, s, 'job.hollister', false, win.from + 100, win, 6);
    expect(a.suspicion.to).toBe(25);
    expect(a.namesYou).toBe(false);
    const b = onEmployerCrime(defs, s, 'job.hollister', true, win.from + 100, win, 6);
    expect(b.suspicion.to).toBe(65);
    expect(b.namesYou).toBe(true);
    expect(b.queueReport?.reportAt).toBe(win.to);
  });

  it('makes it good once: 3x the value, suspicion down 30, refused after firing', () => {
    const s = createJobsState(1900);
    const hand = handOf(s, 'job.hollister');
    expect(makeGood(defs, s, 'job.hollister', 500, 1)).toEqual({ ok: false, reason: 'none' });
    hand.suspicion = 70;
    hand.crimeId = 'crime.pilfering';
    const r = makeGood(defs, s, 'job.hollister', 500, 0.8);
    expect(r).toMatchObject({ ok: true, costCents: makeGoodCents(rules, 500, 0.8) });
    expect(r.ok && r.costCents).toBe(1200);
    expect(hand.suspicion).toBe(40);
    expect(makeGood(defs, s, 'job.hollister', 500, 1)).toEqual({ ok: false, reason: 'used' });
    const f = createJobsState(1900);
    fireHand(defs, f, 'job.hollister');
    expect(makeGood(defs, f, 'job.hollister', 500, 1)).toEqual({ ok: false, reason: 'fired' });
  });
});

describe('lost crates and the new winter', () => {
  it('finds unclaimed crates in the spring count, adds suspicion and removes them', () => {
    const s = createJobsState(1900);
    s.lost.push({
      job: 'job.hollister',
      good: 'good.salt',
      qty: 1,
      at: win.from,
      claimBy: win.to + 4 * SECONDS_PER_GAME_DAY,
    });
    const early = springCount(defs, s, win.to, () => win, 6);
    expect(early.found).toEqual([]);
    const late = springCount(defs, s, win.to + 5 * SECONDS_PER_GAME_DAY, () => win, 6);
    expect(late.found).toHaveLength(1);
    expect(late.byJob['job.hollister']!.suspicion.to).toBe(20);
    expect(s.lost).toEqual([]);
  });

  it('clears hands for a new winter but keeps the bar, totals and claimable crates', () => {
    const s = createJobsState(1900);
    handOf(s, 'job.hollister').shifts = 3;
    s.barred.push('job.freight_house');
    s.totals.shifts = 3;
    s.lost.push({ job: 'job.hollister', good: 'good.salt', qty: 1, at: 0, claimBy: 1000 });
    s.lost.push({ job: 'job.hollister', good: 'good.salt', qty: 1, at: 0, claimBy: 10 });
    expect(syncWinter(s, 1900, 500)).toBe(false);
    expect(syncWinter(s, 1901, 500)).toBe(true);
    expect(s.hands).toEqual({});
    expect(s.barred).toEqual(['job.freight_house']);
    expect(s.totals.shifts).toBe(3);
    expect(s.lost).toHaveLength(1);
  });
});

describe('the save slice', () => {
  it('round-trips, and a save without it loads with none', () => {
    const world = createWorldState('jobs');
    world.jobs = createJobsState(1900);
    handOf(world.jobs, 'job.hollister').shifts = 2;
    const round = worldStateSchema.parse(JSON.parse(JSON.stringify(world)));
    expect(round.jobs?.hands['job.hollister']?.shifts).toBe(2);
    const old = JSON.parse(JSON.stringify(createWorldState('jobs'))) as Record<string, unknown>;
    delete old['jobs'];
    expect(worldStateSchema.parse(old).jobs).toBeUndefined();
  });
});
