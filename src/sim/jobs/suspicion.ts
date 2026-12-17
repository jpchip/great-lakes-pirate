import type { JobsRules, SuspicionWord } from '../../../data/schemas/jobs';
import type { JobHand } from './state';

export function suspicionWord(rules: JobsRules, s: number): SuspicionWord {
  let word: SuspicionWord = 'trusted';
  for (const w of rules.suspicion.words) if (s >= w.min) word = w.word;
  return word;
}

export function wordText(rules: JobsRules, word: SuspicionWord): string {
  return rules.suspicion.words.find((w) => w.word === word)?.text ?? word;
}

/** What one skimmed line adds (plan 18 §7.1). `further`: another skim in the same stocking. */
export function skimCost(
  rules: JobsRules,
  skim: { billed: number; short: boolean; covered?: boolean },
  further: boolean,
  word: SuspicionWord,
): number {
  const s = rules.suspicion;
  // The teamster's extra crate, with the count left matching the bill: hardly noticed.
  if (skim.covered) return s.surplus.skim * (word === 'counting' ? s.countingMul : 1);
  const base =
    s.skim +
    (skim.billed <= s.smallLine.billedAtMost ? s.smallLine.add : 0) +
    (further ? s.furtherSkim : 0);
  return base * (skim.short ? s.shortMul : 1) * (word === 'counting' ? s.countingMul : 1);
}

/** The chance the recount finds a skim (30% at 60). */
export function recountChance(rules: JobsRules, s: number): number {
  return Math.min(1, Math.max(0, s / rules.suspicion.recountDivisor));
}

export function wageMul(rules: JobsRules, s: number): number {
  return suspicionWord(rules, s) === 'docked' ? rules.suspicion.dockedWageMul : 1;
}

/** Moves the hand's suspicion, clamped to 0–100. */
export function bump(hand: JobHand, delta: number): { from: number; to: number } {
  const from = hand.suspicion;
  hand.suspicion = Math.min(100, Math.max(0, from + delta));
  return { from, to: hand.suspicion };
}

/** What a burglary or sabotage of the employer adds; more through a door left on the latch. */
export function employerCrimeBump(rules: JobsRules, viaLatch: boolean): number {
  return rules.suspicion.burglary + (viaLatch ? rules.suspicion.latchExtra : 0);
}

/** The price of making it good: a multiple of the skimmed goods' value, less any discount. */
export function makeGoodCents(rules: JobsRules, skimmedValueCents: number, discount = 1): number {
  return Math.round(skimmedValueCents * rules.consequences.makeGood.mul * discount);
}
