import type { RewardsDef } from '../../data/schemas/legends';
import type { DiscoveryDef } from '../../data/schemas/discoveries';
import type { Geo } from '../core/coords';
import { geoDistanceM, placeDefs } from './discovery/discovery';
import { upgradeDef } from './shipyard/fit';
import type { WorldState } from './world-state';

/**
 * Rewards that change how you play (islands and secrets): a find that charts a hidden
 * anchorage, or gives you a piece of gear found whole and fitted at once. Each source
 * pays its rewards once (`state.rewards.granted`).
 */

export interface RewardOutcome {
  /** The notice's extra line, if it did anything. */
  text: string | undefined;
  /** Gear was fitted: the ship should be refit. */
  fitted: string | undefined;
}

export function grantRewards(
  state: Pick<WorldState, 'rewards' | 'player'>,
  source: string,
  rewards: RewardsDef | undefined,
  /** Puts a place on the chart; false if it already was. */
  chart: (id: string) => boolean,
): RewardOutcome {
  const none: RewardOutcome = { text: undefined, fitted: undefined };
  if (!rewards) return none;
  const granted = (state.rewards ??= { granted: [] }).granted;
  if (granted.includes(source)) return none;
  granted.push(source);
  const lines: string[] = [];
  let fitted: string | undefined;
  for (const id of rewards.chart ?? []) chart(id);
  const part = rewards.part ? upgradeDef(rewards.part) : undefined;
  const ship = state.player.ship;
  if (part && ship && !ship.upgrades.includes(part.id)) {
    // Found whole, so no slot is asked for, and no price.
    ship.upgrades.push(part.id);
    fitted = part.id;
  }
  const r = state.rewards as NonNullable<typeof state.rewards>;
  if (rewards.key && !(r.keys ??= []).includes(rewards.key)) r.keys.push(rewards.key);
  if (rewards.discount) {
    const d = (r.discounts ??= {});
    d[rewards.discount.port] = Math.max(d[rewards.discount.port] ?? 0, rewards.discount.share);
  }
  if (rewards.text) lines.push(rewards.text);
  return { text: lines.length ? lines.join(' ') : undefined, fitted };
}

/**
 * The name of the hidden anchorage you lie in, if you've charted one and you're inside it:
 * a hole the law at sea loses you in, with no hideout built.
 */
export function holeAt(
  found: Readonly<Record<string, unknown>>,
  at: Geo,
  places: readonly DiscoveryDef[] = placeDefs(),
): string | undefined {
  for (const p of places) {
    if (!p.hidden || !found[p.id] || !p.radiusM) continue;
    if (geoDistanceM(p.at, at) <= p.radiusM) return p.name;
  }
  return undefined;
}

/** Whether you hold the keeper's key to this light. */
export const hasKey = (state: Pick<WorldState, 'rewards'>, light: string): boolean =>
  state.rewards?.keys?.includes(light) ?? false;

/** The standing discount you've earned at a port's yard and chandlery (0 to 0.25). */
export const yardDiscount = (state: Pick<WorldState, 'rewards'>, port: string): number =>
  state.rewards?.discounts?.[port] ?? 0;
