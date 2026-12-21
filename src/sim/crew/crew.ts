import { z } from 'zod';
import crewJson from '../../../data/crew.json';
import { crewFileSchema, type CrewEffect, type CrewFile } from '../../../data/schemas/crew';
import { SECONDS_PER_GAME_DAY } from '../../core/time';
import { spendCash, spendableCash } from '../cash';

/**
 * The hired crew (plan 05 §28). Pure functions over `player.crew`: the hands a hull carries,
 * what a grade is worth (`crewEffect`), the wages owed and paid, the rations eaten, when it
 * warns and when it walks off, and what hiring costs. The gameplay layer keeps the clock and
 * the notices; this module only reads and writes the state it is handed.
 *
 * Optional on every hull: no crew (a T1, or a T2 or T3 that never hired one) is solo. Wages
 * run from `paidThrough` (a game time): the crew is owed everything since, and leaves when
 * that passes `leaveAfterDays`. Food is `rationS`, game seconds left in the pot, topped up a
 * day at a time from the provisions store (one unit feeds one hand for a game day).
 */

export const CREW: CrewFile = crewFileSchema.parse(crewJson);

export const GRADES = ['green', 'seasoned', 'veteran'] as const;
export type CrewGrade = (typeof GRADES)[number];

export const crewStateSchema = z.object({
  grade: z.enum(GRADES),
  /** Game time wages are paid up to. */
  paidThrough: z.number(),
  /** Game seconds of food left from the day now open. */
  rationS: z.number().nonnegative(),
  /** Since when the larder has been empty, if it is. */
  hungrySince: z.number().optional(),
  /** The last port you sailed from: where a crew that walks off leaves its bad name. */
  port: z.string().optional(),
});
export type CrewState = z.infer<typeof crewStateSchema>;

const DAY = SECONDS_PER_GAME_DAY;

/** Hands a hull carries when crewed; the T1 has none. */
export function handsOf(tier: number, defs: CrewFile = CREW): number {
  return defs.hands[String(tier)] ?? 0;
}

/** Whether a hull's tier can take a crew at all. */
export const canCrew = (tier: number, defs: CrewFile = CREW): boolean => handsOf(tier, defs) > 0;

/** What a crew does to the ship's work; the solo values with no crew or on a T1. */
export function crewEffect(
  crew: CrewState | null | undefined,
  tier: number,
  defs: CrewFile = CREW,
): CrewEffect & { crewed: boolean; hands: number } {
  if (!crew || !canCrew(tier, defs)) return { ...defs.solo, crewed: false, hands: 0 };
  const {
    sailChangeMul,
    boardingMul,
    diveAirMin,
    yardRepairHoursMul,
    kitShare,
    kitCap,
    lookoutMul,
    lookoutNight,
    leakChance,
    galeStrainMul,
    workTimeMul,
  } = defs.grades[crew.grade];
  const effect: CrewEffect = {
    sailChangeMul,
    boardingMul,
    diveAirMin,
    yardRepairHoursMul,
    kitShare,
    kitCap,
    lookoutMul,
    lookoutNight,
    leakChance,
    galeStrainMul,
    workTimeMul,
  };
  return { ...effect, crewed: true, hands: handsOf(tier, defs) };
}

/** A new crew, wages paid to now and no food yet. */
export function hireCrew(grade: CrewGrade, now: number, port?: string): CrewState {
  return { grade, paidThrough: now, rationS: 0, ...(port ? { port } : {}) };
}

/** What a save with a T2 or T3 and no crew slice gets on load: green hands, paid and fed. */
export function freeCrew(now: number, defs: CrewFile = CREW): CrewState {
  return {
    grade: 'green',
    paidThrough: now,
    rationS: defs.startingRationDays * DAY,
  };
}

/** Cents a game day the crew's wages come to. */
export function wagePerDayCents(crew: CrewState, tier: number, defs: CrewFile = CREW): number {
  return handsOf(tier, defs) * defs.grades[crew.grade].wagePerHandCents;
}

/** Game days of wages owed at `now`. */
export const daysOwed = (crew: CrewState, now: number): number =>
  Math.max(0, (now - crew.paidThrough) / DAY);

export function wagesOwedCents(
  crew: CrewState,
  tier: number,
  now: number,
  defs: CrewFile = CREW,
): number {
  return Math.round(daysOwed(crew, now) * wagePerDayCents(crew, tier, defs));
}

/**
 * Pays what you can of the wages owed, from the strongboxes and then the purse, and moves
 * `paidThrough` for whatever was paid. Returns the cents paid.
 */
export function payWages(
  crew: CrewState,
  tier: number,
  now: number,
  owner: { purse: number },
  hideouts: Record<string, { storage: { cash: number } }> | undefined,
  defs: CrewFile = CREW,
): number {
  const perDay = wagePerDayCents(crew, tier, defs);
  const owed = wagesOwedCents(crew, tier, now, defs);
  if (owed <= 0 || perDay <= 0) return 0;
  const pay = Math.min(owed, spendableCash(owner, hideouts));
  if (pay <= 0 || !spendCash(owner, hideouts, pay)) return 0;
  crew.paidThrough = pay >= owed ? now : crew.paidThrough + (pay / perDay) * DAY;
  return pay;
}

/**
 * Burns the day's food over `dtS` game seconds. When the pot runs dry it opens another day
 * from the provisions store (one unit a hand); with no store left the crew goes hungry.
 */
export function eatProvisions(
  crew: CrewState,
  stores: Record<string, number>,
  tier: number,
  now: number,
  dtS: number,
  defs: CrewFile = CREW,
): void {
  const hands = handsOf(tier, defs);
  if (hands <= 0 || dtS <= 0) return;
  let left = dtS;
  while (left > 0) {
    if (crew.rationS > 0) {
      const burn = Math.min(crew.rationS, left);
      crew.rationS -= burn;
      left -= burn;
      continue;
    }
    const have = stores[defs.provisionsStore] ?? 0;
    if (have >= hands) {
      stores[defs.provisionsStore] = have - hands;
      crew.rationS = DAY;
      delete crew.hungrySince;
      continue;
    }
    crew.hungrySince ??= now - left;
    return;
  }
}

/** Game days of food aboard: the open day plus the provisions in the lockers. */
export function rationDays(
  crew: CrewState,
  stores: Readonly<Record<string, number>>,
  tier: number,
  defs: CrewFile = CREW,
): number {
  const hands = handsOf(tier, defs);
  if (hands <= 0) return 0;
  return crew.rationS / DAY + Math.floor((stores[defs.provisionsStore] ?? 0) / hands);
}

export type CrewStatus =
  | { state: 'ok' }
  | { state: 'warn'; why: 'wages' | 'hunger'; days: number; leavesInDays: number }
  | { state: 'leaves'; why: 'wages' | 'hunger' };

/** Whether the crew is content, grumbling (the warning) or walking off. */
export function crewStatus(crew: CrewState, now: number, defs: CrewFile = CREW): CrewStatus {
  const wages = daysOwed(crew, now);
  const hunger = crew.hungrySince === undefined ? 0 : Math.max(0, (now - crew.hungrySince) / DAY);
  const worst =
    wages >= hunger
      ? { why: 'wages' as const, days: wages }
      : { why: 'hunger' as const, days: hunger };
  if (worst.days >= defs.leaveAfterDays) return { state: 'leaves', why: worst.why };
  if (worst.days >= defs.warnAfterDays)
    return {
      state: 'warn',
      why: worst.why,
      days: worst.days,
      leavesInDays: defs.leaveAfterDays - worst.days,
    };
  return { state: 'ok' };
}

/** Whether a port's saloon has veterans to hire. */
export const hiresVeterans = (port: string, defs: CrewFile = CREW): boolean =>
  defs.veteranPorts.includes(port);

/** What hiring costs at a port, with the bad name a crew that walked off left there. */
export function hireCostCents(
  grade: CrewGrade,
  port: string,
  saloonRep: Readonly<Record<string, number>> | undefined,
  now: number,
  discount = 0,
  defs: CrewFile = CREW,
): number {
  const base = defs.grades[grade].signingFeeCents * (1 - Math.min(Math.max(discount, 0), 0.5));
  const bad = (saloonRep?.[port] ?? 0) > now;
  return Math.round(base * (bad ? defs.rehireRepMultiplier : 1));
}

/**
 * The crew walks off: nothing left aboard, and a bad name at the port you sailed from for
 * `rehireRepDays`. Returns that port, if known.
 */
export function crewLeaves(
  player: { crew?: CrewState | null | undefined; saloonRep?: Record<string, number> | undefined },
  now: number,
  defs: CrewFile = CREW,
): string | undefined {
  const port = player.crew?.port;
  player.crew = null;
  if (port) {
    player.saloonRep ??= {};
    player.saloonRep[port] = now + defs.rehireRepDays * DAY;
  }
  return port;
}

/** Wages for a winter retainer: a share of the usual, to keep a grade for spring. */
export function retainerPerDayCents(crew: CrewState, tier: number, defs: CrewFile = CREW): number {
  return Math.round(wagePerDayCents(crew, tier, defs) * defs.retainerShare);
}
