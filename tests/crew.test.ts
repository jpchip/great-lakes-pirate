import { describe, expect, it } from 'vitest';
import { SECONDS_PER_GAME_DAY as DAY } from '../src/core/time';
import {
  CREW,
  crewEffect,
  crewLeaves,
  crewStatus,
  daysOwed,
  eatProvisions,
  freeCrew,
  handsOf,
  hireCostCents,
  fullCrew,
  hiresVeterans,
  payWages,
  rationDays,
  retainerPerDayCents,
  wagePerDayCents,
  wagesOwedCents,
  type CrewState,
} from '../src/sim/crew/crew';
import { spendCash, spendableCash } from '../src/sim/cash';
import { T1_SCHOONER_ID, T2_SCHOONER_ID, T3_SCHOONER_ID } from '../src/sim/sailing/ships';
import { defaultShipState } from '../src/sim/shipyard/shipyard';
import { createWorldState, parseWorldState } from '../src/sim/world-state';

/** The hired crew (plan 05 §28): the sim module and the save slice. */

const FOOD = CREW.provisionsStore;
const box = (cash: number): { storage: { cash: number } } => ({ storage: { cash } });

describe('what a crew is worth', () => {
  it('is solo on a T1, with no crew, or with a crew paid off', () => {
    const crew = fullCrew('veteran', 3, 0);
    for (const c of [undefined, null]) {
      expect(crewEffect(c, 3)).toMatchObject({ ...CREW.solo, crewed: false, hands: 0 });
    }
    expect(crewEffect(crew, 1)).toMatchObject({ crewed: false, hands: 0, sailChangeMul: 2 });
  });

  it('takes its hands from the hull and its worth from the grade', () => {
    expect(handsOf(1)).toBe(0);
    expect(handsOf(2)).toBe(6);
    expect(handsOf(3)).toBe(8);
    const green = crewEffect(fullCrew('green', 2, 0), 2);
    const vet = crewEffect(fullCrew('veteran', 3, 0), 3);
    expect(green).toMatchObject({ crewed: true, hands: 6 });
    expect(vet).toMatchObject({ crewed: true, hands: 8 });
    expect(vet.sailChangeMul).toBeLessThan(green.sailChangeMul);
    expect(vet.boardingMul).toBeGreaterThan(green.boardingMul);
    expect(vet.kitCap).toBeGreaterThan(green.kitCap);
    expect(vet.galeStrainMul).toBeLessThan(green.galeStrainMul);
    expect(vet.leakChance).toBeLessThan(green.leakChance);
  });

  it('a better crew is better in every way, and a crewed ship beats being alone', () => {
    const solo = CREW.solo;
    const g = CREW.grades;
    for (const k of ['green', 'seasoned', 'veteran'] as const) {
      expect(g[k].sailChangeMul).toBeLessThan(solo.sailChangeMul);
      expect(g[k].diveAirMin).toBeGreaterThan(solo.diveAirMin);
    }
    expect(g.seasoned.yardRepairHoursMul).toBeLessThan(g.green.yardRepairHoursMul + 1e-9);
    expect(g.veteran.yardRepairHoursMul).toBeLessThan(g.seasoned.yardRepairHoursMul);
    expect(g.veteran.workTimeMul).toBeLessThan(g.green.workTimeMul);
  });

  it('costs about an eighth of late income: a veteran T3 crew is $12.80 a game day', () => {
    const vet = fullCrew('veteran', 3, 0);
    // 8 hands × ($1.20 wage + $0.40 provisions).
    expect(wagePerDayCents(vet, 3)).toBe(8 * 120);
    expect(wagePerDayCents(fullCrew('green', 2, 0), 2)).toBe(6 * 50);
    // Wages plus provisions stay near 13% of the ~$100 a game day a T3 contracts bot earns.
    expect(wagePerDayCents(vet, 3) + 8 * 40).toBeLessThan(1_500);
  });
});

describe('wages', () => {
  it('are owed from the day they were last paid to, by the hand', () => {
    const crew = fullCrew('seasoned', 3, 10 * DAY);
    expect(daysOwed(crew, 10 * DAY)).toBe(0);
    expect(wagesOwedCents(crew, 3, 12 * DAY)).toBe(2 * 8 * 80);
    expect(wagesOwedCents(crew, 3, 5 * DAY)).toBe(0);
  });

  it('are paid from the strongboxes first, then the purse', () => {
    const crew = fullCrew('seasoned', 3, 0);
    const owner = { purse: 10_000 };
    const boxes = { a: box(500), b: box(300) };
    const paid = payWages(crew, 3, 2 * DAY, owner, boxes);
    expect(paid).toBe(1_280);
    expect(boxes.a.storage.cash).toBe(0);
    expect(boxes.b.storage.cash).toBe(0);
    expect(owner.purse).toBe(10_000 - (1_280 - 800));
    expect(crew.paidThrough).toBe(2 * DAY);
  });

  it('are paid as far as the money goes, and the rest stays owed', () => {
    const crew = fullCrew('seasoned', 3, 0);
    const owner = { purse: 640 };
    const paid = payWages(crew, 3, 2 * DAY, owner, undefined);
    expect(paid).toBe(640);
    expect(owner.purse).toBe(0);
    // Half of two days' wages: one game day is covered.
    expect(crew.paidThrough).toBeCloseTo(DAY, 3);
    expect(daysOwed(crew, 2 * DAY)).toBeCloseTo(1, 3);
    expect(payWages(crew, 3, 2 * DAY, owner, undefined)).toBe(0);
  });

  it('spendCash is all or nothing and takes the strongboxes first', () => {
    const owner = { purse: 100 };
    const boxes = { a: box(50) };
    expect(spendableCash(owner, boxes)).toBe(150);
    expect(spendCash(owner, boxes, 200)).toBe(false);
    expect(owner.purse).toBe(100);
    expect(spendCash(owner, boxes, 120)).toBe(true);
    expect(boxes.a.storage.cash).toBe(0);
    expect(owner.purse).toBe(30);
  });
});

describe('provisions', () => {
  it('one unit feeds one hand for a game day, opened a day at a time', () => {
    const crew: CrewState = fullCrew('green', 2, 0);
    const stores = { [FOOD]: 12 };
    eatProvisions(crew, stores, 2, 0, 1);
    expect(stores[FOOD]).toBe(6); // six hands, a day opened
    expect(crew.rationS).toBeCloseTo(DAY - 1, 3);
    expect(rationDays(crew, stores, 2)).toBeCloseTo(2, 3);
    eatProvisions(crew, stores, 2, DAY, DAY);
    expect(stores[FOOD]).toBe(0);
    expect(crew.hungrySince).toBeUndefined();
  });

  it('runs dry: the crew goes hungry from when the food ran out', () => {
    const crew = freeCrew(0, 2) as CrewState;
    const stores: Record<string, number> = {};
    eatProvisions(crew, stores, 2, 5 * DAY, 5 * DAY);
    expect(crew.rationS).toBe(0);
    expect(crew.hungrySince).toBeCloseTo(3 * DAY, 0);
  });

  it('buying more ends the hunger once the pot opens again', () => {
    const crew = freeCrew(0, 2) as CrewState;
    const stores: Record<string, number> = {};
    eatProvisions(crew, stores, 2, 4 * DAY, 4 * DAY);
    expect(crew.hungrySince).toBeDefined();
    stores[FOOD] = 6;
    eatProvisions(crew, stores, 2, 4 * DAY + 1, 1);
    expect(crew.hungrySince).toBeUndefined();
    expect(crew.rationS).toBeGreaterThan(0);
  });

  it('a T1 has no hands to feed', () => {
    const crew = fullCrew('green', 2, 0);
    eatProvisions(crew, { [FOOD]: 5 }, 1, 0, DAY);
    expect(crew.hungrySince).toBeUndefined();
  });
});

describe('the warning and the leaving', () => {
  it('is content, then warns at a day, then walks off at seven', () => {
    const crew = fullCrew('seasoned', 2, 0);
    expect(crewStatus(crew, 0.5 * DAY)).toEqual({ state: 'ok' });
    const warn = crewStatus(crew, 3 * DAY);
    expect(warn).toMatchObject({ state: 'warn', why: 'wages' });
    if (warn.state === 'warn') expect(warn.leavesInDays).toBeCloseTo(4, 5);
    expect(crewStatus(crew, 7 * DAY)).toEqual({ state: 'leaves', why: 'wages' });
  });

  it('hunger counts the same way, and the worse of the two decides', () => {
    const crew: CrewState = { ...fullCrew('green', 2, 0), paidThrough: 6 * DAY, hungrySince: 0 };
    expect(crewStatus(crew, 7 * DAY)).toEqual({ state: 'leaves', why: 'hunger' });
  });

  it('paying back wages calms a crew that was about to go', () => {
    const crew = fullCrew('seasoned', 2, 0);
    expect(crewStatus(crew, 6 * DAY).state).toBe('warn');
    payWages(crew, 3, 6 * DAY, { purse: 100_000 }, undefined);
    expect(crewStatus(crew, 6 * DAY)).toEqual({ state: 'ok' });
  });

  it('a crew that leaves is gone and leaves a bad name at the port it sailed from', () => {
    const player: {
      crew: CrewState | null;
      saloonRep?: Record<string, number>;
    } = { crew: fullCrew('veteran', 2, 0, 'port.duluth') };
    expect(crewLeaves(player, 10 * DAY)).toBe('port.duluth');
    expect(player.crew).toBeNull();
    expect(player.saloonRep?.['port.duluth']).toBe(13 * DAY);
  });
});

describe('hiring', () => {
  it('costs the grade’s signing fee, more at the port a crew walked off from', () => {
    expect(hireCostCents('veteran', 'port.duluth', undefined, 0)).toBe(1_700);
    const rep = { 'port.duluth': 5 * DAY };
    expect(hireCostCents('veteran', 'port.duluth', rep, 4 * DAY)).toBe(2_550);
    expect(hireCostCents('veteran', 'port.duluth', rep, 6 * DAY)).toBe(1_700);
    expect(hireCostCents('veteran', 'port.superior', rep, 4 * DAY)).toBe(1_700);
    expect(hireCostCents('green', 'port.bayfield', undefined, 0, 0.2)).toBe(160);
  });

  it('veterans are at the large ports only', () => {
    expect(hiresVeterans('port.duluth')).toBe(true);
    expect(hiresVeterans('port.bayfield')).toBe(false);
  });

  it('a winter retainer is a share of the wages', () => {
    const crew = fullCrew('veteran', 3, 0);
    expect(retainerPerDayCents(crew, 3)).toBe(Math.round(8 * 120 * 0.25));
  });
});

describe('the save slice', () => {
  const withShip = (classId: string, crew?: CrewState | null) => {
    const s = createWorldState('crew', 1000);
    s.player.ship = { ...defaultShipState(), classId };
    if (crew !== undefined) s.player.crew = crew;
    return JSON.parse(JSON.stringify(s));
  };

  it('a T1 save has no crew', () => {
    expect(parseWorldState(withShip(T1_SCHOONER_ID)).player.crew).toBeUndefined();
  });

  it('a T2 or T3 save from before the crew gets a free green crew, paid and fed', () => {
    for (const id of [T2_SCHOONER_ID, T3_SCHOONER_ID]) {
      const crew = parseWorldState(withShip(id)).player.crew;
      expect(crew).toMatchObject({ paidThrough: 1000 });
      expect(crew?.hands).toHaveLength(id === T2_SCHOONER_ID ? 6 : 8);
      expect(crew?.hands.every((h) => h.grade === 'green')).toBe(true);
      expect(crew?.rationS).toBe(CREW.startingRationDays * DAY);
    }
  });

  it('a crew paid off on purpose (null) stays none, and a hired one is kept as saved', () => {
    expect(parseWorldState(withShip(T3_SCHOONER_ID, null)).player.crew).toBeNull();
    const vet = fullCrew('veteran', 2, 500, 'port.duluth');
    expect(parseWorldState(withShip(T3_SCHOONER_ID, vet)).player.crew).toEqual(vet);
  });

  it('the bad name round-trips', () => {
    const s = withShip(T2_SCHOONER_ID, null);
    s.player.saloonRep = { 'port.duluth': 99 };
    expect(parseWorldState(s).player.saloonRep).toEqual({ 'port.duluth': 99 });
  });
});
