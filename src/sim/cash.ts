/**
 * Paying from everything you have: the strongboxes first (hideouts in order), then the purse.
 * All or nothing: false, and nothing taken, when your wealth falls short. Shared by what
 * costs more than the purse's say-so (a retirement's price, a crew's back wages).
 */
export function spendCash(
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

/** Everything you could pay with: the purse plus every strongbox. */
export function spendableCash(
  owner: { purse: number },
  hideouts: Record<string, { storage: { cash: number } }> | undefined,
): number {
  return owner.purse + Object.values(hideouts ?? {}).reduce((t, h) => t + h.storage.cash, 0);
}
