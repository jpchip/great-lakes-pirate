import type { RewardsDef } from '../../data/schemas/legends';
import type { GameContext } from '../modes/context';
import { grantRewards } from '../sim/rewards';
import { log } from '../sim/run/record';

/**
 * A find's rewards, given once (`sim/rewards.ts`): a hidden anchorage put on the chart, a
 * part fitted. Returns the line the notice adds. A part fitted asks the ship to be refit.
 */
export function giveRewards(
  ctx: GameContext,
  discovery: { chart(id: string, how?: 'told'): boolean },
  source: string,
  rewards: RewardsDef | undefined,
): string | undefined {
  const out = grantRewards(ctx.state, source, rewards, (id) => discovery.chart(id, 'told'));
  if (out.fitted) {
    ctx.events.emit('RewardFitted', { upgrade: out.fitted });
    log(
      ctx.state,
      ctx.state.environment.clock.gameSeconds,
      `Fitted what you found: ${out.fitted}.`,
    );
  }
  return out.text;
}
