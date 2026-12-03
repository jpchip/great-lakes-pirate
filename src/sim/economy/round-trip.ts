import { seasonAt, type EconomyDefs } from './defs';

/** One cargo that pays on a leg: the best margin per CU, in cents. */
export interface Leg {
  good: string;
  marginCents: number;
}

export interface RoundTrip {
  /** The best cargo from the first port to the second, if any pays. */
  out?: Leg | undefined;
  /** The best cargo for the way home. */
  back?: Leg | undefined;
}

/** A leg is worth naming only above this margin: the larger of a floor and a share of the buy. */
const MIN_MARGIN_CENTS = 50;
const MIN_MARGIN_SHARE = 0.1;

function bestLeg(
  defs: EconomyDefs,
  from: string,
  to: string,
  gameSeconds: number,
): Leg | undefined {
  const a = defs.markets.get(from);
  const b = defs.markets.get(to);
  if (!a || !b) return undefined;
  const season = seasonAt(gameSeconds);
  let best: Leg | undefined;
  for (const [id, mgA] of a.goods) {
    const mgB = b.goods.get(id);
    if (!mgB) continue;
    const good = mgA.good;
    const k = good.seasonPrice?.[season] ?? 1;
    const buy = mgA.basePriceCents * k * (1 + a.spread);
    const sell = mgB.basePriceCents * k * (1 - b.spread);
    const margin = Math.round(sell - buy);
    if (margin < Math.max(MIN_MARGIN_CENTS, buy * MIN_MARGIN_SHARE)) continue;
    if (!best || margin > best.marginCents || (margin === best.marginCents && id < best.good)) {
      best = { good: id, marginCents: margin };
    }
  }
  return best;
}

/**
 * What the freight agent would say of a run between two ports, from the markets' list prices
 * (the resting price and the spread, in season), not the live stock: the agent's rule of
 * thumb, so it never hands over a port's current price (plan 05 §27). Undefined when
 * nothing pays either way, as between Bayfield and Two Harbors.
 */
export function roundTrip(
  defs: EconomyDefs,
  from: string,
  to: string,
  gameSeconds: number,
): RoundTrip | undefined {
  const out = bestLeg(defs, from, to, gameSeconds);
  const back = bestLeg(defs, to, from, gameSeconds);
  return out || back ? { out, back } : undefined;
}
