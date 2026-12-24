import { describe, expect, it } from 'vitest';
import { boardingOdds, gameBoarding, handsOf, type BoardingSide } from '../src/sim/boarding/check';
import { crewEffect, fullCrew, type CrewGrade } from '../src/sim/crew/crew';
import { playerSeesAtM } from '../src/sim/chart/traffic';
import { buildSeconds } from '../src/sim/hideouts/work';
import { craftSeconds } from '../src/sim/hideouts/crafting';
import { gameEconomy } from '../src/sim/economy/defs';
import { T2_SCHOONER_ID } from '../src/sim/sailing/ships';
import {
  defaultShipState,
  PATCH_KIT,
  repairQuote,
  useKit,
  type Owner,
} from '../src/sim/shipyard/shipyard';

/** What a crew's grade does to boarding and repairs (plan 05 §28.2). */

const rules = gameBoarding();
const defs = gameEconomy();

const side = (extra: Partial<BoardingSide> = {}): BoardingSide => ({
  tier: 2,
  swivels: 1,
  cannon: 4,
  fameTier: 0,
  perks: [],
  dark01: 0,
  ...extra,
});

const crewOf = (grade: CrewGrade) => fullCrew(grade, 3, 0);
const owner = (grade?: CrewGrade): Owner => ({
  purse: 1_000_000,
  cargo: [],
  stores: { [PATCH_KIT]: 10 },
  crew: grade ? crewOf(grade) : null,
});
const t2 = (hull01: number) => ({
  ...defaultShipState(),
  classId: T2_SCHOONER_ID,
  hull01,
  rigging01: 1,
});

describe('boarding by crew grade', () => {
  it('sends you over the rail alone with nobody hired, whatever the hull', () => {
    expect(handsOf(rules, side({ crewed: false }))).toBe(1);
  });

  it('scales the hull’s hands by the grade', () => {
    const base = handsOf(rules, side());
    expect(handsOf(rules, side({ crewed: true, boardingMul: 1 }))).toBe(base);
    expect(handsOf(rules, side({ crewed: true, boardingMul: 0.85 }))).toBeLessThan(base);
    expect(handsOf(rules, side({ crewed: true, boardingMul: 1.2 }))).toBeGreaterThan(base);
  });

  it('makes a veteran crew a stronger boarding party than green hands', () => {
    const her = {
      crew: 8,
      wounded: 0,
      morale: 50,
      armed: 1,
    } as unknown as Parameters<typeof boardingOdds>[2];
    const green = boardingOdds(rules, side({ crewed: true, boardingMul: 0.85 }), her);
    const vet = boardingOdds(rules, side({ crewed: true, boardingMul: 1.2 }), her);
    expect(vet.fight).toBeGreaterThanOrEqual(green.fight);
  });
});

describe('the lookout by crew grade', () => {
  const contact = { conspicuity: 1, radiusM: 0 } as Parameters<typeof playerSeesAtM>[0];

  it('sees further with seasoned and veteran hands in the nest', () => {
    const base = playerSeesAtM(contact, 12, 1);
    expect(
      playerSeesAtM(contact, 12, 1, {
        mul: crewEffect(crewOf('green'), 2).lookoutMul,
        nightEase: 0,
      }),
    ).toBe(base);
    expect(
      playerSeesAtM(contact, 12, 1, {
        mul: crewEffect(crewOf('seasoned'), 2).lookoutMul,
        nightEase: 0,
      }),
    ).toBeCloseTo(base * 1.15);
    expect(
      playerSeesAtM(contact, 12, 1, {
        mul: crewEffect(crewOf('veteran'), 2).lookoutMul,
        nightEase: 0,
      }),
    ).toBeCloseTo(base * 1.3);
  });
});

describe('hideout work time by crew grade', () => {
  const hours = 10;
  const secs = (tier: number, grade?: CrewGrade) => {
    const mul = grade ? crewEffect(crewOf(grade), 3).workTimeMul : 1;
    return buildSeconds(hours, { crewTier: tier, crewMul: mul, gameSeconds: 0 });
  };

  it('builds slower with green hands and faster with veterans, on the hull’s own factor', () => {
    const base = buildSeconds(hours, { crewTier: 3, gameSeconds: 0 });
    expect(secs(3, 'green')).toBeGreaterThan(base);
    expect(secs(3, 'seasoned')).toBe(base);
    expect(secs(3, 'veteran')).toBeLessThan(base);
    // A veteran T3 crew: 0.5 x 0.85 of the solo time.
    expect(secs(3, 'veteran') / secs(1)).toBeCloseTo(0.5 * 0.85, 2);
  });

  it('scales a recipe’s craft time the same way', () => {
    const r = { hours: 4 } as Parameters<typeof craftSeconds>[0];
    expect(craftSeconds(r, 2, 3, 0.85)).toBe(Math.round(craftSeconds(r, 2, 3) * 0.85));
  });
});

describe('the veteran’s lookout by night', () => {
  const contact = { conspicuity: 1, radiusM: 0 } as Parameters<typeof playerSeesAtM>[0];

  it('wins back half of the night’s lost range, and changes nothing by day', () => {
    const vet = crewEffect(crewOf('veteran'), 2);
    const look = { mul: 1, nightEase: vet.lookoutNight };
    expect(vet.lookoutNight).toBe(0.5);
    expect(playerSeesAtM(contact, 12, 1, look)).toBe(playerSeesAtM(contact, 12, 1));
    const dark = playerSeesAtM(contact, 0, 1);
    expect(playerSeesAtM(contact, 0, 1, look)).toBeGreaterThan(dark);
    expect(playerSeesAtM(contact, 0, 1, look)).toBeLessThan(playerSeesAtM(contact, 12, 1));
    expect(crewEffect(crewOf('seasoned'), 2).lookoutNight).toBe(0);
  });
});

describe('repairs by crew grade', () => {
  it('shortens the yard’s hours for seasoned and veteran hands only', () => {
    const q = (o: Owner) => repairQuote(defs, 'port.superior', t2(0.2), 'shipyard', o).hours;
    const solo = q(owner());
    expect(q(owner('green'))).toBe(solo);
    expect(q(owner('seasoned'))).toBeLessThan(solo);
    expect(q(owner('veteran'))).toBeLessThan(q(owner('seasoned')));
  });

  it('gives back a fifth to 80% alone, and a third to 95% with veterans', () => {
    const solo = t2(0.1);
    expect(useKit(owner(), solo, PATCH_KIT).ok).toBe(true);
    expect(solo.hull01).toBeCloseTo(0.3);
    const vet = t2(0.1);
    expect(useKit(owner('veteran'), vet, PATCH_KIT).ok).toBe(true);
    expect(vet.hull01).toBeGreaterThan(0.4);
    const o = owner('veteran');
    const near = t2(0.9);
    expect(useKit(o, near, PATCH_KIT).ok).toBe(true);
    expect(near.hull01).toBeCloseTo(0.95);
    expect(useKit(o, near, PATCH_KIT)).toMatchObject({ ok: false, reason: 'kitCap' });
  });
});
