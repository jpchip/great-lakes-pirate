import endingsJson from '../../../data/endings.json';
import {
  endingsFileSchema,
  type EndingPage,
  type EndingsFile,
  type RetirementDef,
} from '../../../data/schemas/endings';

/**
 * The voluntary endings (plan 12 §4.2; Phase 9 piece B): when a run may Retire or Turn
 * Lawman, and which letter choice takes which. Both are offered by a letter at the harbor
 * masters' (`gameplay/endings.ts` fires it); the pages are built by `run-end.ts`.
 *
 * - **Retire:** one of three properties, each with its price, the Wanted tier no region may
 *   exceed, and for the grandest a Fame tier (a farm, a cottage on Madeline Island, a house on
 *   Park Point). The money is your purse plus your hideouts' strongboxes, the figure the
 *   letter quotes; the price is taken from the strongboxes first, then the purse.
 * - **Turn Lawman:** Fame tier at least `lawman.minFameTier`, every region at
 *   `lawman.maxWantedTier` or below, and Standing of `standing.min` in `standing.ports` ports.
 */

export const ENDINGS: EndingsFile = endingsFileSchema.parse(endingsJson);

export type EndingKind = 'retire' | 'lawman';

/** What the offers read of the run. */
export interface EndingWorld {
  /** Cash aboard (the purse) and in every hideout's strongbox, cents. */
  wealthCents: number;
  fameTier: number;
  /** Each region's Wanted tier. */
  wantedTiers: readonly number[];
  /** Standing by port. */
  standing: Readonly<Record<string, number>>;
}

export interface Eligibility {
  ok: boolean;
  /** What stands in the way, in a line each. */
  missing: string[];
}

/** Whether you can buy one retirement now, and what stands in the way if not. */
export function retirementEligibility(world: EndingWorld, r: RetirementDef): Eligibility {
  const missing: string[] = [];
  if (world.wealthCents < r.costCents) missing.push('wealth');
  if (world.wantedTiers.some((t) => t > r.maxWantedTier)) missing.push('wanted');
  if (world.fameTier < r.minFameTier) missing.push('fame');
  return { ok: missing.length === 0, missing };
}

/** The retirements you can buy now. */
export function eligibleRetirements(
  world: EndingWorld,
  defs: EndingsFile = ENDINGS,
): RetirementDef[] {
  return defs.retire.retirements.filter((r) => retirementEligibility(world, r).ok);
}

/** The letter goes out once any retirement can be bought; otherwise the cheapest one's gaps. */
export function retireEligibility(world: EndingWorld, defs: EndingsFile = ENDINGS): Eligibility {
  if (eligibleRetirements(world, defs).length > 0) return { ok: true, missing: [] };
  const cheapest = defs.retire.retirements.reduce((a, b) => (b.costCents < a.costCents ? b : a));
  return retirementEligibility(world, cheapest);
}

/** The retirement a letter's choice names, if it is one. */
export function retirementForChoice(
  event: string,
  choice: string,
  defs: EndingsFile = ENDINGS,
): RetirementDef | undefined {
  return event === defs.retire.event
    ? defs.retire.retirements.find((r) => r.choice === choice)
    : undefined;
}

/** What stops you buying a retirement, in a line for the letter; undefined when nothing does. */
export function retirementRefusal(world: EndingWorld, r: RetirementDef): string | undefined {
  const missing = retirementEligibility(world, r).missing;
  if (missing.includes('wanted'))
    return r.maxWantedTier === 0 ? 'Needs a clean record' : 'The law is too close behind you';
  if (missing.includes('fame')) return 'Needs a name known on the lake';
  if (missing.includes('wealth')) return "You haven't the money";
  return undefined;
}

/**
 * Pays for a retirement: from the strongboxes first (hideouts in order), then the purse.
 * All or nothing: false, and nothing taken, when your wealth falls short.
 */
export function chargeRetirement(
  owner: { purse: number },
  hideouts: Record<string, { storage: { cash: number } }> | undefined,
  cents: number,
): boolean {
  const boxes = Object.values(hideouts ?? {});
  const total = owner.purse + boxes.reduce((t, h) => t + h.storage.cash, 0);
  if (cents < 0 || total < cents) return false;
  let due = cents;
  for (const h of boxes) {
    const take = Math.min(h.storage.cash, due);
    h.storage.cash -= take;
    due -= take;
  }
  owner.purse -= due;
  return true;
}

export function lawmanEligibility(world: EndingWorld, defs: EndingsFile = ENDINGS): Eligibility {
  const l = defs.lawman;
  const missing: string[] = [];
  if (world.fameTier < l.minFameTier) missing.push('fame');
  if (world.wantedTiers.some((t) => t > l.maxWantedTier)) missing.push('wanted');
  const good = Object.values(world.standing).filter((s) => s >= l.standing.min).length;
  if (good < l.standing.ports) missing.push('standing');
  return { ok: missing.length === 0, missing };
}

export function eligibility(
  kind: EndingKind,
  world: EndingWorld,
  defs: EndingsFile = ENDINGS,
): Eligibility {
  return kind === 'retire' ? retireEligibility(world, defs) : lawmanEligibility(world, defs);
}

export function offerEvent(kind: EndingKind, defs: EndingsFile = ENDINGS): string {
  return kind === 'retire' ? defs.retire.event : defs.lawman.event;
}

/** The ending a letter's choice takes, or undefined (not yet, declined, another letter). */
export function endingForChoice(
  event: string,
  choice: string,
  defs: EndingsFile = ENDINGS,
): { kind: 'retired'; retirement: RetirementDef } | { kind: 'lawman' } | undefined {
  if (event === defs.retire.event) {
    const retirement = defs.retire.retirements.find((r) => r.choice === choice);
    return retirement ? { kind: 'retired', retirement } : undefined;
  }
  if (event === defs.lawman.event && choice === defs.lawman.choice) return { kind: 'lawman' };
  return undefined;
}

export function retirementDef(
  id: string | undefined,
  defs: EndingsFile = ENDINGS,
): RetirementDef | undefined {
  return defs.retire.retirements.find((r) => r.id === id);
}

/** An ending's page and the paper that prints it. */
export function endingPage(
  cause: 'retired' | 'lawman',
  retirement: string | undefined,
  defs: EndingsFile = ENDINGS,
): { page: EndingPage; paper: 'duluth' | 'bayfield' | 'fame' } | undefined {
  if (cause === 'lawman') return { page: defs.lawman.page, paper: defs.lawman.paper };
  const r = retirementDef(retirement, defs) ?? defs.retire.retirements[0];
  return r ? { page: r.page, paper: r.paper } : undefined;
}
