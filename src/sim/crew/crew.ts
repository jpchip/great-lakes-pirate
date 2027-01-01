import { z } from 'zod';
import crewJson from '../../../data/crew.json';
import { crewFileSchema, type CrewEffect, type CrewFile } from '../../../data/schemas/crew';
import { Rng } from '../../core/rng';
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

export const handSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  grade: z.enum(GRADES),
  /** Perk ids from `crew.json` (plan 05 §28.5). */
  perks: z.array(z.string()).optional(),
  /** Game days of experience; a hired seasoned hand starts at the seasoned mark. */
  xp: z.number().nonnegative(),
  /** A dock rat's tip: the one good at the one port whose price they watch. */
  tip: z.object({ port: z.string(), good: z.string() }).optional(),
});
export type Hand = z.infer<typeof handSchema>;

export const crewStateSchema = z.object({
  /** The named hands aboard, at most one a berth; never empty (no hands is `null`). */
  hands: z.array(handSchema).min(1),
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

/** Hideout work time by hull tier: a bigger hull's hands finish sooner (plan 09 §6.3). */
export const CREW_FACTOR: Readonly<Record<number, number>> = { 1: 1, 2: 0.7, 3: 0.5 };

/** Hands a hull carries when crewed; the T1 has none. */
export function handsOf(tier: number, defs: CrewFile = CREW): number {
  return defs.hands[String(tier)] ?? 0;
}

/** Whether a hull's tier can take a crew at all. */
export const canCrew = (tier: number, defs: CrewFile = CREW): boolean => handsOf(tier, defs) > 0;

/** What a grade scores: green 1, seasoned 2, veteran 3 (an empty berth is 0). */
export const GRADE_SCORE: Readonly<Record<CrewGrade, number>> = {
  green: 1,
  seasoned: 2,
  veteran: 3,
};

/** The hands that fit the berths. */
export function aboard(crew: CrewState | null | undefined, tier: number, defs: CrewFile = CREW) {
  return crew ? crew.hands.slice(0, handsOf(tier, defs)) : [];
}

/** The crew's score: the mean over berths, empty berths counting 0 (0 to 3). */
export function crewScore(
  crew: CrewState | null | undefined,
  tier: number,
  defs: CrewFile = CREW,
): number {
  const berths = handsOf(tier, defs);
  if (berths <= 0) return 0;
  return aboard(crew, tier, defs).reduce((n, h) => n + GRADE_SCORE[h.grade], 0) / berths;
}

/** The grade the crew reads as, for labels: the rounded mean of the hands aboard. */
export function crewGrade(
  crew: CrewState | null | undefined,
  tier: number,
  defs: CrewFile = CREW,
): CrewGrade {
  const hands = aboard(crew, tier, defs);
  if (hands.length === 0) return 'green';
  const mean = hands.reduce((n, h) => n + GRADE_SCORE[h.grade], 0) / hands.length;
  return GRADES[Math.min(2, Math.max(0, Math.round(mean) - 1))] as CrewGrade;
}

/**
 * The sum of a perk effect over the hands aboard, held to its cap (plan 05 §28.5: numeric
 * perks add and cap). Negative caps bound a reduction.
 */
export function perkTotal(
  crew: CrewState | null | undefined,
  key: string,
  tier: number,
  defs: CrewFile = CREW,
): number {
  let sum = 0;
  for (const h of aboard(crew, tier, defs))
    for (const id of h.perks ?? []) sum += defs.perks[id]?.effect[key] ?? 0;
  const cap = defs.perkCaps[key];
  if (cap === undefined) return sum;
  return cap < 0 ? Math.max(sum, cap) : Math.min(sum, cap);
}

/** The dock rat perk id: its hand carries a `tip`, rolled with them. */
export const DOCK_RAT = 'hand.dock_rat';

/** One good at one port, for a dock rat; seeded so a reload does not reroll it. */
export function rollTip(seed: string, defs: CrewFile = CREW): { port: string; good: string } {
  const rng = Rng.fromSeed(`${seed}|tip`);
  return {
    port: defs.dockRat.ports[rng.int(0, defs.dockRat.ports.length - 1)] as string,
    good: defs.dockRat.goods[rng.int(0, defs.dockRat.goods.length - 1)] as string,
  };
}

/**
 * A dock rat's tip, moved off any good and port a hand already aboard tells of, so a second dock
 * rat adds something new. Seeded, so a reload agrees; the same tip stands if nothing clashes.
 */
export function freshTip(
  tip: { port: string; good: string },
  taken: readonly ({ port: string; good: string } | undefined)[],
  seed: string,
  defs: CrewFile = CREW,
): { port: string; good: string } {
  const clash = (t: { port: string; good: string }): boolean =>
    taken.some((o) => o && o.port === t.port && o.good === t.good);
  let out = tip;
  for (let k = 1; clash(out) && k <= 50; k++) out = rollTip(`${seed}|again${k}`, defs);
  return out;
}

/** How many hands aboard carry a perk. */
export function crewPerk(
  crew: CrewState | null | undefined,
  id: string,
  tier?: number,
  defs: CrewFile = CREW,
): number {
  const hands = tier === undefined ? (crew?.hands ?? []) : aboard(crew, tier, defs);
  return hands.filter((h) => h.perks?.includes(id)).length;
}

const lerp = (a: number, b: number, t: number): number =>
  t <= 0 ? a : t >= 1 ? b : a + (b - a) * t;

/** A row of the grade table by score: 0 is solo, 1 to 3 the grades. */
function rowAt(defs: CrewFile, i: number): CrewEffect {
  return i <= 0 ? defs.solo : defs.grades[GRADES[Math.min(2, i - 1)] as CrewGrade];
}

/** Each effect interpolated linearly between the rows either side of a score. */
function lerpRows(defs: CrewFile, score: number, key: keyof CrewEffect): number {
  const lo = Math.min(2, Math.floor(score));
  const t = score - lo;
  return lerp(rowAt(defs, lo)[key], rowAt(defs, lo + 1)[key], t);
}

/**
 * What a crew does to the ship's work; the solo values with no crew or on a T1. Each effect
 * is read at the crew's score, between the rows of the grade table (plan 05 §28.5), so a full
 * crew of one grade is that row exactly. The lookout reads the best hand, dive air needs
 * any hand, and boarding strength scales with berths filled.
 */
export function crewEffect(
  crew: CrewState | null | undefined,
  tier: number,
  defs: CrewFile = CREW,
): CrewEffect & { crewed: boolean; hands: number } {
  const hands = aboard(crew, tier, defs);
  if (hands.length === 0) return { ...defs.solo, crewed: false, hands: 0 };
  const berths = handsOf(tier, defs);
  const score = crewScore(crew, tier, defs);
  const at = (key: keyof CrewEffect): number => lerpRows(defs, score, key);
  const best = Math.max(...hands.map((h) => GRADE_SCORE[h.grade]));
  const mean = hands.reduce((n, h) => n + GRADE_SCORE[h.grade], 0) / hands.length;
  const gradeRow = (key: keyof CrewEffect): number =>
    lerp(
      defs.grades[GRADES[Math.floor(mean) - 1 || 0] as CrewGrade][key],
      defs.grades[GRADES[Math.min(2, Math.floor(mean))] as CrewGrade][key],
      mean - Math.floor(mean),
    );
  // Hull factor applies once crewed, so a short crew's share of it is blended in here.
  const factor = CREW_FACTOR[tier] ?? 1;
  const greenWork = defs.grades.green.workTimeMul;
  const workTimeMul = score >= 1 ? at('workTimeMul') : lerp(1, factor * greenWork, score) / factor;
  const effect: CrewEffect = {
    sailChangeMul: at('sailChangeMul'),
    boardingMul:
      (gradeRow('boardingMul') + perkTotal(crew, 'boardingAdd', tier, defs)) *
      ((1 + hands.length) / (1 + berths)),
    diveAirMin: defs.grades.green.diveAirMin,
    yardRepairHoursMul: at('yardRepairHoursMul') + perkTotal(crew, 'yardHoursMul', tier, defs),
    kitShare: at('kitShare') + perkTotal(crew, 'kitShareAdd', tier, defs),
    kitCap: at('kitCap'),
    lookoutMul: defs.grades[GRADES[best - 1] as CrewGrade].lookoutMul,
    lookoutNight: Math.min(
      1,
      Math.max(
        defs.grades[GRADES[best - 1] as CrewGrade].lookoutNight,
        perkTotal(crew, 'lookoutNight', tier, defs),
      ),
    ),
    leakChance: at('leakChance'),
    galeStrainMul: at('galeStrainMul'),
    workTimeMul,
  };
  return { ...effect, crewed: true, hands: hands.length };
}

/** A hired hand's starting experience: the mark of the grade they come in at. */
export const startXp = (grade: CrewGrade, defs: CrewFile = CREW): number =>
  grade === 'green' ? 0 : defs.xp[grade];

/**
 * How far a hand is to the next grade: the grade it would reach, the game days left at the
 * daily rate, and the share of this grade's stretch already done (0 to 1). A veteran has none.
 */
export function levelProgress(
  hand: Hand,
  defs: CrewFile = CREW,
): { next: CrewGrade; days: number; share: number } | undefined {
  if (hand.grade === 'veteran') return undefined;
  const next: CrewGrade = hand.grade === 'green' ? 'seasoned' : 'veteran';
  const from = startXp(hand.grade, defs);
  const to = defs.xp[next];
  return {
    next,
    days: Math.max(0, to - hand.xp) / defs.xp.perDay,
    share: Math.min(1, Math.max(0, (hand.xp - from) / (to - from))),
  };
}

/** The grade a hand's experience has earned. */
export function gradeForXp(xp: number, defs: CrewFile = CREW): CrewGrade {
  return xp >= defs.xp.veteran ? 'veteran' : xp >= defs.xp.seasoned ? 'seasoned' : 'green';
}

/** Picks a key by weight; weights of 0 are never picked. */
export function pickWeighted<K extends string>(
  rng: Rng,
  weights: Readonly<Partial<Record<K, number>>>,
  exclude: readonly string[] = [],
): K | undefined {
  const entries = (Object.entries(weights) as [K, number][]).filter(
    ([k, w]) => w > 0 && !exclude.includes(k),
  );
  const total = entries.reduce((n, [, w]) => n + w, 0);
  if (total <= 0) return undefined;
  let roll = rng.next() * total;
  for (const [k, w] of entries) {
    roll -= w;
    if (roll < 0) return k;
  }
  return entries[entries.length - 1]?.[0];
}

/**
 * Experience for a hand: days aboard, a fight or a storm survived. Crossing a mark raises the
 * grade (green to seasoned, seasoned to veteran) and may add a perk from the port's table.
 * Veterans do not level. Deterministic in `seed`, so a reload does not reroll it.
 */
export function gainXp(
  hand: Hand,
  amount: number,
  seed: string,
  port?: string,
  defs: CrewFile = CREW,
): Hand {
  if (hand.grade === 'veteran' || amount <= 0) return hand;
  const xp = hand.xp + amount;
  const grade = gradeForXp(xp, defs);
  if (grade === hand.grade) return { ...hand, xp };
  const rng = Rng.fromSeed(`${seed}|level|${hand.id}|${grade}`);
  const out: Hand = { ...hand, xp, grade };
  if (rng.next() < defs.levelPerkChance) {
    const weights = (port && defs.pools[port]?.perks) || perkWeightsAll(defs);
    const perk = pickWeighted(rng, weights, hand.perks ?? []);
    if (perk) {
      out.perks = [...(hand.perks ?? []), perk];
      if (perk === DOCK_RAT) out.tip = rollTip(`${seed}|${hand.id}`, defs);
    }
  }
  return out;
}

const perkWeightsAll = (defs: CrewFile): Record<string, number> =>
  Object.fromEntries(Object.keys(defs.perks).map((id) => [id, 1]));

/** A named hand of a grade, with no perk: for a filled berth or a migrated save. */
export function plainHand(grade: CrewGrade, id: string, seed: string, defs: CrewFile = CREW): Hand {
  const rng = Rng.fromSeed(`${seed}|${id}`);
  return {
    id,
    name: defs.names[rng.int(0, defs.names.length - 1)] as string,
    grade,
    xp: startXp(grade, defs),
  };
}

/** Hands filling `n` berths at one grade, for the bridge hire and old saves. */
export function plainHands(
  grade: CrewGrade,
  n: number,
  seed: string,
  defs: CrewFile = CREW,
): Hand[] {
  return Array.from({ length: n }, (_, i) => plainHand(grade, `hand.${seed}.${i}`, seed, defs));
}

/** A new crew of these hands, wages paid to now and no food yet. */
export function newCrew(hands: Hand[], now: number, port?: string): CrewState {
  return {
    hands: [...hands],
    paidThrough: now,
    rationS: 0,
    ...(port ? { port } : {}),
  };
}

/** A new full crew of one grade, wages paid to now and no food yet. */
export function fullCrew(
  grade: CrewGrade,
  tier: number,
  now: number,
  port?: string,
  defs: CrewFile = CREW,
): CrewState {
  return newCrew(plainHands(grade, handsOf(tier, defs), `${grade}${now}`, defs), now, port);
}

/**
 * Takes hands on: into a new crew, or the berths still empty. Hands beyond the berths are
 * left unsigned. The caller settles wages and spends the fees first.
 */
export function signOn(
  crew: CrewState | null | undefined,
  hands: readonly Hand[],
  tier: number,
  now: number,
  port?: string,
  defs: CrewFile = CREW,
): CrewState | null {
  const room = handsOf(tier, defs) - (crew?.hands.length ?? 0);
  const taken = hands.slice(0, Math.max(0, room));
  if (!crew) return taken.length ? newCrew(taken, now, port) : null;
  const had = crew.hands.length;
  const next = { ...crew, hands: [...crew.hands, ...taken] };
  // The pot was one day's food for the hands aboard; the new mouths share it.
  if (had > 0 && taken.length) next.rationS = (crew.rationS * had) / next.hands.length;
  if (port) next.port = port;
  return next;
}

/** Drops the lowest grades when the hull has fewer berths than the roster (a T3 back to a T2). */
export function trimRoster(crew: CrewState, tier: number, defs: CrewFile = CREW): void {
  const berths = handsOf(tier, defs);
  let extra = crew.hands.length - berths;
  while (extra > 0) {
    let worst = 0;
    crew.hands.forEach((h, i) => {
      if (GRADE_SCORE[h.grade] <= GRADE_SCORE[(crew.hands[worst] as Hand).grade]) worst = i;
    });
    crew.hands.splice(worst, 1);
    extra--;
  }
}

/** What a save with a T2 or T3 and no crew slice gets on load: green hands, paid and fed. */
export function freeCrew(now: number, tier: number, defs: CrewFile = CREW): CrewState | null {
  const n = handsOf(tier, defs);
  if (n <= 0) return null;
  return {
    hands: plainHands('green', n, `free${now}`, defs),
    paidThrough: now,
    rationS: defs.startingRationDays * DAY,
  };
}

/**
 * An old `{grade, ...}` crew becomes that many named hands of the grade, with the same
 * `paidThrough`, `rationS` and `port` (plan 05 §28.5). Anything else is returned as it is.
 */
export function migrateCrew(raw: unknown, tier: number, defs: CrewFile = CREW): unknown {
  if (!raw || typeof raw !== 'object') return raw;
  const old = raw as Record<string, unknown>;
  if ('hands' in old || !('grade' in old)) return raw;
  const n = handsOf(tier, defs);
  const grade = old.grade as CrewGrade;
  if (n <= 0 || !GRADES.includes(grade)) return null;
  const rest = { ...old };
  delete rest.grade;
  return { ...rest, hands: plainHands(grade, n, `old${String(old.paidThrough)}`, defs) };
}

/** Cents a game day the crew's wages come to. */
export function wagePerDayCents(crew: CrewState, tier: number, defs: CrewFile = CREW): number {
  const base = aboard(crew, tier, defs).reduce(
    (n, h) => n + defs.grades[h.grade].wagePerHandCents,
    0,
  );
  // A good cook keeps the mess cheap: a small, capped cut to the wage bill (plan 05 §28.5).
  return Math.round(base * (1 + perkTotal(crew, 'wageMul', tier, defs)));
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
  const hands = aboard(crew, tier, defs).length;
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
      // A cook makes a ration go further: the same unit feeds the mess a little longer.
      crew.rationS = DAY / (1 + perkTotal(crew, 'provisionsMul', tier, defs));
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
  const hands = aboard(crew, tier, defs).length;
  if (hands <= 0) return 0;
  const stretch = 1 / (1 + perkTotal(crew, 'provisionsMul', tier, defs));
  return crew.rationS / DAY + Math.floor((stores[defs.provisionsStore] ?? 0) / hands) * stretch;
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
  (defs.pools[port]?.grades.veteran ?? 0) > 0;

/** What signing one hand costs at a port, with the bad name a crew that walked off left there. */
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

/** The hands a winter retainer keeps: seasoned and veteran, never green. */
export const retainedHands = (crew: CrewState): Hand[] =>
  crew.hands.filter((h) => h.grade !== 'green');

/** Wages for a winter retainer: a share of the usual for each hand kept, per game day. */
export function retainerPerDayCents(crew: CrewState, tier: number, defs: CrewFile = CREW): number {
  const kept = retainedHands({ ...crew, hands: aboard(crew, tier, defs) });
  return Math.round(
    kept.reduce((n, h) => n + defs.grades[h.grade].wagePerHandCents, 0) * defs.retainerShare,
  );
}
