import { describe, expect, it } from 'vitest';
import { SECONDS_PER_GAME_DAY } from '../src/core/time';
import {
  CREW,
  GRADES,
  aboard,
  crewEffect,
  crewScore,
  eatProvisions,
  rationDays,
  fullCrew,
  gainXp,
  levelProgress,
  migrateCrew,
  freshTip,
  perkTotal,
  rollTip,
  plainHands,
  signOn,
  trimRoster,
  wagePerDayCents,
  type CrewState,
  type Hand,
} from '../src/sim/crew/crew';
import {
  openSlots,
  poolEpoch,
  poolNames,
  poolOf,
  takeSlot,
  type CrewPoolState,
} from '../src/sim/crew/pool';
import type { PoolDef } from '../data/schemas/crew';
import { createWorldState, parseWorldState } from '../src/sim/world-state';
import { T2_SCHOONER_ID, T3_SCHOONER_ID } from '../src/sim/sailing/ships';
import { defaultShipState } from '../src/sim/shipyard/shipyard';

/** Individual hands, the mean-over-berths score and the saloon pools (plan 05 §28.5). */

const DAY = SECONDS_PER_GAME_DAY;
const mixed = (grades: ('green' | 'seasoned' | 'veteran')[]): CrewState => ({
  hands: grades.map((grade, i) => ({ id: `h${i}`, name: `H${i}`, grade, xp: 0 })),
  paidThrough: 0,
  rationS: 0,
});

describe('crew quality is the mean over berths', () => {
  it('a full crew of one grade is exactly that grade’s row, on a T2 and a T3', () => {
    for (const grade of GRADES) {
      for (const tier of [2, 3]) {
        const e = crewEffect(fullCrew(grade, tier, 0), tier);
        const row = CREW.grades[grade];
        expect(e).toMatchObject({
          sailChangeMul: row.sailChangeMul,
          boardingMul: row.boardingMul,
          kitCap: row.kitCap,
          lookoutMul: row.lookoutMul,
          lookoutNight: row.lookoutNight,
          leakChance: row.leakChance,
          galeStrainMul: row.galeStrainMul,
          workTimeMul: row.workTimeMul,
          yardRepairHoursMul: row.yardRepairHoursMul,
          crewed: true,
        });
      }
    }
  });

  it('empty berths score 0: three seasoned hands of six score one', () => {
    expect(crewScore(mixed(['seasoned', 'seasoned', 'seasoned']), 2)).toBe(1);
    expect(crewScore(mixed(['green', 'seasoned', 'veteran', 'green', 'green', 'green']), 2)).toBe(
      (1 + 2 + 3 + 1 + 1 + 1) / 6,
    );
    const half = crewEffect(mixed(['seasoned', 'seasoned', 'seasoned']), 2);
    expect(half.sailChangeMul).toBeCloseTo(CREW.grades.green.sailChangeMul, 10);
  });

  it('is between rows for a mixed crew', () => {
    const e = crewEffect(mixed(['green', 'seasoned', 'green', 'seasoned', 'green', 'seasoned']), 2);
    expect(e.sailChangeMul).toBeLessThan(CREW.grades.green.sailChangeMul);
    expect(e.sailChangeMul).toBeGreaterThan(CREW.grades.seasoned.sailChangeMul);
  });

  it('the best hand sets the lookout, and any hand gives dive air', () => {
    const e = crewEffect(mixed(['green', 'green', 'green', 'green', 'green', 'veteran']), 2);
    expect(e.lookoutMul).toBe(CREW.grades.veteran.lookoutMul);
    expect(e.lookoutNight).toBe(CREW.grades.veteran.lookoutNight);
    expect(crewEffect(mixed(['green']), 3).diveAirMin).toBe(CREW.grades.green.diveAirMin);
  });

  it('the boarding party grows with each hand signed', () => {
    // The party is the tier's crew (9 on a T3, you included) times the multiplier.
    const party = (n: number): number =>
      9 * crewEffect(mixed(Array(n).fill('seasoned')), 3).boardingMul;
    let last = 1;
    for (let n = 1; n <= 8; n++) {
      expect(party(n)).toBeGreaterThan(last);
      last = party(n);
    }
    expect(last).toBeCloseTo(9 * CREW.grades.seasoned.boardingMul, 10);
  });

  it('one green hand on a T3 barely speeds the work', () => {
    const e = crewEffect(mixed(['green']), 3);
    // The hull's factor (0.5) applies once crewed: one hand must not earn most of it.
    expect(0.5 * e.workTimeMul).toBeGreaterThan(0.9);
    expect(0.5 * crewEffect(fullCrew('green', 3, 0), 3).workTimeMul).toBeCloseTo(0.5 * 1.1, 10);
  });

  it('wages are per hand and follow the grade', () => {
    expect(wagePerDayCents(mixed(['green', 'seasoned', 'veteran']), 2)).toBe(50 + 80 + 120);
  });

  it('a hull with fewer berths drops the lowest grades', () => {
    const crew = fullCrew('veteran', 3, 0);
    crew.hands[2] = { ...(crew.hands[2] as Hand), grade: 'green' };
    crew.hands[5] = { ...(crew.hands[5] as Hand), grade: 'green' };
    trimRoster(crew, 2);
    expect(crew.hands).toHaveLength(6);
    expect(crew.hands.every((h) => h.grade === 'veteran')).toBe(true);
    expect(aboard(crew, 2)).toHaveLength(6);
  });

  it('signing on fills only the empty berths and shares the day’s food', () => {
    const crew = { ...mixed(['green', 'green']), rationS: DAY };
    const next = signOn(crew, plainHands('seasoned', 9, 'x'), 2, 0) as CrewState;
    expect(next.hands).toHaveLength(6);
    expect(next.rationS).toBeCloseTo((DAY * 2) / 6, 6);
    expect(signOn(null, [], 2, 0)).toBeNull();
  });
});

describe('leveling', () => {
  const hand: Hand = { id: 'a', name: 'A', grade: 'green', xp: 0 };
  it('green becomes seasoned at 20 days of xp and seasoned veteran at 60', () => {
    expect(gainXp(hand, 19.9, 's').grade).toBe('green');
    const seasoned = gainXp(hand, 20, 's');
    expect(seasoned.grade).toBe('seasoned');
    expect(gainXp(seasoned, 39.9, 's').grade).toBe('seasoned');
    expect(gainXp(seasoned, 40, 's').grade).toBe('veteran');
  });
  it('veterans do not level, and a level-up is deterministic', () => {
    const vet: Hand = { ...hand, grade: 'veteran', xp: 60 };
    expect(gainXp(vet, 100, 's')).toBe(vet);
    expect(gainXp(hand, 20, 's', 'port.duluth')).toEqual(gainXp(hand, 20, 's', 'port.duluth'));
  });
});

describe('level progress and namesakes', () => {
  const green: Hand = { id: 'a', name: 'A', grade: 'green', xp: 5 };
  it('measures the stretch to the next grade', () => {
    expect(levelProgress(green)).toEqual({ next: 'seasoned', days: 15, share: 0.25 });
    expect(levelProgress({ ...green, grade: 'seasoned', xp: 30 })).toEqual({
      next: 'veteran',
      days: 30,
      share: 0.25,
    });
    expect(levelProgress({ ...green, grade: 'veteran', xp: 60 })).toBeUndefined();
  });
  it('renames a pool hand who shares a name aboard, and leaves the others alone', () => {
    const pool = poolOf('seed', 'port.duluth', 0);
    const open = openSlots(pool, 'port.duluth', undefined);
    const clash = pool.hands[0]?.name ?? '';
    const names = poolNames(pool, open, [clash]);
    expect(names.get(0)).not.toBe(clash);
    expect(new Set(names.values()).size).toBe(names.size);
    for (const slot of open.slice(1)) expect(names.get(slot)).toBe(pool.hands[slot]?.name);
    expect(poolNames(pool, open, [clash])).toEqual(names);
    expect(poolNames(pool, open, ['nobody']).get(0)).toBe(clash);
  });
});

describe('the saloon pools', () => {
  const ports = Object.keys(CREW.pools);
  it('are the same for the same seed, port and period', () => {
    expect(poolOf('run-1', 'port.duluth', 3 * DAY)).toEqual(
      poolOf('run-1', 'port.duluth', 3 * DAY),
    );
    expect(poolOf('run-1', 'port.duluth', 3 * DAY).hands.map((h) => h.id)).toEqual(
      poolOf('run-1', 'port.duluth', 3.5 * DAY).hands.map((h) => h.id),
    );
  });

  it('hold the slots each port promises, and no veterans where none drink', () => {
    for (const port of ports) {
      const def = CREW.pools[port] as PoolDef;
      for (let t = 0; t < 40; t++) {
        const pool = poolOf(`seed-${t}`, port, t * 7 * DAY);
        expect(pool.hands.length).toBeGreaterThanOrEqual(def.slots[0]);
        expect(pool.hands.length).toBeLessThanOrEqual(def.slots[1]);
        expect(new Set(pool.hands.map((h) => h.name)).size).toBe(pool.hands.length);
        if (def.grades.veteran === 0)
          expect(pool.hands.some((h) => h.grade === 'veteran')).toBe(false);
      }
    }
  });

  it('refresh every 7 game days, on different days at different ports', () => {
    const epochs = (port: string) => poolEpoch(port, 100 * DAY);
    expect(poolEpoch('port.duluth', 6.9 * DAY)).toBe(poolEpoch('port.duluth', 0));
    expect(poolEpoch('port.duluth', 7 * DAY)).toBe(poolEpoch('port.duluth', 0) + 1);
    expect(
      new Set(ports.map((p) => (7 * DAY - 1 > 0 ? poolEpoch(p, 5 * DAY) : 0))).size,
    ).toBeGreaterThan(1);
    expect(epochs('port.duluth')).toBeGreaterThan(0);
  });

  it('hiring a slot hides only that slot, until the next refresh', () => {
    const t = 10 * DAY;
    const pool = poolOf('s', 'port.duluth', t);
    const crewPool: CrewPoolState = {};
    expect(openSlots(pool, 'port.duluth', crewPool)).toHaveLength(pool.hands.length);
    takeSlot(crewPool, 'port.duluth', pool.epoch, 1);
    expect(openSlots(pool, 'port.duluth', crewPool)).not.toContain(1);
    expect(openSlots(pool, 'port.duluth', crewPool)).toHaveLength(pool.hands.length - 1);
    const later = poolOf('s', 'port.duluth', t + 14 * DAY);
    expect(openSlots(later, 'port.duluth', crewPool)).toHaveLength(later.hands.length);
  });

  it('some hands carry perks that exist in the data', () => {
    const perks = new Set<string>();
    for (let t = 0; t < 60; t++)
      for (const h of poolOf(`p${t}`, 'port.duluth', 0).hands)
        for (const k of h.perks ?? []) perks.add(k);
    expect(perks.size).toBeGreaterThan(2);
    for (const k of perks) expect(CREW.perks[k]).toBeDefined();
  });
});

describe('old saves', () => {
  it('turns an old {grade} crew into named hands, keeping the clocks and port', () => {
    const old = {
      grade: 'seasoned',
      paidThrough: 500,
      rationS: 40,
      hungrySince: 9,
      port: 'port.duluth',
    };
    const next = migrateCrew(old, 3) as CrewState;
    expect(next.hands).toHaveLength(8);
    expect(next.hands.every((h) => h.grade === 'seasoned' && h.xp === CREW.xp.seasoned)).toBe(true);
    expect(next).toMatchObject({
      paidThrough: 500,
      rationS: 40,
      hungrySince: 9,
      port: 'port.duluth',
    });
    expect(migrateCrew(old, 3)).toEqual(next);
    expect(migrateCrew(old, 1)).toBeNull();
    expect(migrateCrew(next, 3)).toBe(next);
    expect(migrateCrew(null, 3)).toBeNull();
  });

  it('loads an old crew save and round-trips the pool slice', () => {
    for (const id of [T2_SCHOONER_ID, T3_SCHOONER_ID]) {
      const state = createWorldState('mig');
      state.player.ship = { ...defaultShipState(), classId: id };
      const raw = JSON.parse(JSON.stringify(state));
      raw.player.crew = { grade: 'veteran', paidThrough: 7, rationS: 3 };
      raw.player.crewPool = { 'port.duluth': { epoch: 2, taken: [0] } };
      const a = parseWorldState(raw);
      expect(a.player.crew?.hands).toHaveLength(id === T2_SCHOONER_ID ? 6 : 8);
      expect(a.player.crewPool).toEqual({ 'port.duluth': { epoch: 2, taken: [0] } });
      expect(parseWorldState(JSON.parse(JSON.stringify(a))).player.crew).toEqual(a.player.crew);
      expect(parseWorldState(raw).player.crew).toEqual(a.player.crew);
    }
  });
});

describe('perks on the ship', () => {
  const withPerk = (grade: 'green' | 'seasoned' | 'veteran', perks: string[][]): CrewState => ({
    hands: perks.map((p, i) => ({ id: `p${i}`, name: `P${i}`, grade, xp: 0, perks: p })),
    paidThrough: 0,
    rationS: 0,
  });
  const plain = (n: number) => withPerk('seasoned', Array(n).fill([]));

  it('a grappler helps boarding, and several stack only to the cap', () => {
    const base = crewEffect(plain(6), 2).boardingMul;
    const one = crewEffect(withPerk('seasoned', [['hand.grappler'], [], [], [], [], []]), 2);
    expect(one.boardingMul).toBeCloseTo(base + 0.07, 10);
    const many = crewEffect(withPerk('seasoned', Array(6).fill(['hand.grappler'])), 2);
    expect(many.boardingMul).toBeCloseTo(base + (CREW.perkCaps.boardingAdd ?? 0), 10);
  });

  it('a carpenter cuts yard hours and lets kits mend more, within the cap', () => {
    const base = crewEffect(plain(6), 2);
    const two = crewEffect(
      withPerk('seasoned', [['hand.carpenter'], ['hand.carpenter'], [], [], [], []]),
      2,
    );
    expect(two.yardRepairHoursMul).toBeCloseTo(base.yardRepairHoursMul - 0.2, 10);
    expect(two.kitShare).toBeCloseTo(base.kitShare + 0.1, 10);
    const six = crewEffect(withPerk('seasoned', Array(6).fill(['hand.carpenter'])), 2);
    expect(six.yardRepairHoursMul).toBeCloseTo(base.yardRepairHoursMul - 0.2, 10);
  });

  it('night eyes give a night lookout to a crew that has none', () => {
    expect(crewEffect(plain(6), 2).lookoutNight).toBe(0);
    const e = crewEffect(withPerk('seasoned', [['hand.night_eyes'], [], [], [], [], []]), 2);
    expect(e.lookoutNight).toBe(0.5);
  });

  it('grapplers help the wreck grapple, two hands at most', () => {
    const g = (n: number) =>
      perkTotal(
        withPerk('seasoned', [...Array(n).fill(['hand.grappler']), ...Array(6 - n).fill([])]),
        'hookAdd',
        2,
      );
    expect(g(1)).toBeCloseTo(0.05);
    expect(g(2)).toBeCloseTo(0.1);
    expect(g(4)).toBeCloseTo(0.1);
  });

  it('a cook makes the rations last longer', () => {
    const stores = { [CREW.provisionsStore]: 6 };
    const crew = withPerk('seasoned', [['hand.cook'], [], [], [], [], []]);
    eatProvisions(crew, stores, 2, 0, 1);
    expect(crew.rationS).toBeGreaterThan(DAY - 1);
    expect(crew.rationS).toBeCloseTo(DAY / 0.8 - 1, 3);
    const plainCrew = plain(6);
    expect(rationDays(crew, { [CREW.provisionsStore]: 12 }, 2)).toBeGreaterThan(
      rationDays(plainCrew, { [CREW.provisionsStore]: 12 }, 2),
    );
  });

  it('cooks trim the wage bill, to a cap', () => {
    const none = wagePerDayCents(withPerk('seasoned', Array(6).fill([])), 2);
    const one = wagePerDayCents(withPerk('seasoned', [['hand.cook'], [], [], [], [], []]), 2);
    expect(one).toBeLessThan(none);
    const six = wagePerDayCents(withPerk('seasoned', Array(6).fill(['hand.cook'])), 2);
    expect(six).toBe(Math.round(none * 0.92));
  });
});

describe('dock rat tips', () => {
  it('a second dock rat is moved off a tip a hand aboard already has', () => {
    const a = rollTip('x');
    expect(freshTip(a, [], 's')).toEqual(a);
    const b = freshTip(a, [a], 's');
    expect(b).not.toEqual(a);
    expect(freshTip(a, [a], 's')).toEqual(b);
  });

  it('a dock rat comes with one good at one port, the same every time', () => {
    let found = 0;
    for (let t = 0; t < 80; t++) {
      for (const h of poolOf(`rat${t}`, 'port.duluth', 0).hands) {
        if (h.perks?.includes('hand.dock_rat')) {
          found++;
          expect(CREW.dockRat.ports).toContain(h.tip?.port);
          expect(CREW.dockRat.goods).toContain(h.tip?.good);
        } else expect(h.tip).toBeUndefined();
      }
      expect(poolOf(`rat${t}`, 'port.duluth', 0)).toEqual(poolOf(`rat${t}`, 'port.duluth', 0));
    }
    expect(found).toBeGreaterThan(0);
  });
});

describe('the perk data', () => {
  it('every numeric perk effect has a cap, and a full stack of any perk stays within it', () => {
    for (const [id, perk] of Object.entries(CREW.perks)) {
      for (const key of Object.keys(perk.effect)) {
        const cap = CREW.perkCaps[key];
        expect(cap, `${id} ${key}`).toBeDefined();
        const crew = {
          hands: Array.from({ length: 8 }, (_, i) => ({
            id: `h${i}`,
            name: `H${i}`,
            grade: 'veteran' as const,
            xp: 60,
            perks: [id],
          })),
          paidThrough: 0,
          rationS: 0,
        };
        const total = perkTotal(crew, key, 3);
        if ((cap ?? 0) < 0) expect(total).toBeGreaterThanOrEqual(cap ?? 0);
        else expect(total).toBeLessThanOrEqual(cap ?? 0);
      }
    }
  });

  it('every perk a pool can roll exists', () => {
    for (const pool of Object.values(CREW.pools))
      for (const id of Object.keys(pool.perks)) expect(CREW.perks[id]).toBeDefined();
  });
});
