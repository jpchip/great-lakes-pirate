import { spendableCash } from '../sim/cash';
import {
  CREW,
  canCrew,
  crewEffect,
  crewLeaves,
  crewStatus,
  eatProvisions,
  payWages,
  rationDays,
  wagesOwedCents,
} from '../sim/crew/crew';
import { regionOfPort } from '../sim/law/regions';
import { formatCents } from '../sim/economy/knowledge';
import { SECONDS_PER_GAME_DAY } from '../core/time';
import type { GameContext } from '../modes/context';
import { sailShipRecord, T1_SCHOONER_ID } from '../sim/sailing/ships';

/**
 * The hired crew's upkeep (plan 05 §28.3): wages are paid when you dock, food is eaten as the
 * clock runs, a warning comes a game day after either lapses, and at the seventh day the
 * crew walks off and the saloon remembers.
 */

export interface CrewOptions {
  ctx: GameContext;
  /** A line on the screen (the HUD's notice). */
  notice(text: string): void;
  /**
   * The hands aboard changed what sail work costs and how a gale strains her (plan 05 §28.2):
   * multipliers on sail-change time and on overpressing strain.
   */
  apply?(e: { sailChangeMul: number; galeStrainMul: number }): void;
}

export interface GameCrew {
  /** Docking: pays the wages owed and says so. Returns lines for the port screen. */
  dock(port: string): string[];
  /** Re-reads the hands aboard: a hire, a payoff, a new hull. */
  sync(): void;
  /** Paid off with no penalty (laying up for the winter). */
  payOff(): void;
  dispose(): void;
}

const DAY = SECONDS_PER_GAME_DAY;

export function attachCrew(opts: CrewOptions): GameCrew {
  const { ctx } = opts;
  const tierNow = (): number =>
    sailShipRecord(ctx.state.player.ship?.classId ?? T1_SCHOONER_ID).tier ?? 1;
  const now = (): number => ctx.state.environment.clock.gameSeconds;

  let last: number | undefined;
  let warnedDay = -1;

  const tick = (gameSeconds: number): void => {
    const p = ctx.state.player;
    const dt = last === undefined ? 0 : gameSeconds - last;
    last = gameSeconds;
    if (!p.crew) return;
    const tier = tierNow();
    // A hull that takes no crew (back to a T1) sails without one, no penalty.
    if (!canCrew(tier)) {
      p.crew = null;
      return;
    }
    eatProvisions(p.crew, p.stores, tier, gameSeconds, dt);
    const status = crewStatus(p.crew, gameSeconds);
    if (status.state === 'leaves') {
      const port = crewLeaves(p, gameSeconds);
      const region = port ? regionOfPort(port) : undefined;
      if (port && region) ctx.events.emit('CrewWalkedOff', { port, region, why: status.why });
      opts.notice(
        status.why === 'wages'
          ? 'Your crew has gone ashore. A week unpaid was too long, and the saloon will remember.'
          : 'Your crew has gone ashore. A week unfed was too long, and the saloon will remember.',
      );
      return;
    }
    if (status.state === 'warn') {
      const day = Math.floor(gameSeconds / DAY);
      if (day === warnedDay) return;
      warnedDay = day;
      const left = Math.max(1, Math.ceil(status.leavesInDays));
      opts.notice(
        status.why === 'wages'
          ? `The crew is grumbling about wages owed. Pay them at a port, or they walk in ${left} day${left === 1 ? '' : 's'}.`
          : `The crew is going hungry. Buy provisions at a chandlery, or they walk in ${left} day${left === 1 ? '' : 's'}.`,
      );
    }
  };

  /** Sail work takes longer alone and shorter with veterans; a crewless T1 is as it was. */
  const sync = (): void => {
    const tier = tierNow();
    if (!canCrew(tier)) return opts.apply?.({ sailChangeMul: 1, galeStrainMul: 1 });
    const e = crewEffect(ctx.state.player.crew, tier);
    opts.apply?.({ sailChangeMul: e.sailChangeMul, galeStrainMul: e.galeStrainMul });
  };

  const offTick = ctx.events.on('WorldTick', ({ gameSeconds }) => {
    tick(gameSeconds);
    sync();
  });
  sync();

  return {
    dock() {
      const p = ctx.state.player;
      const lines: string[] = [];
      if (!p.crew) return lines;
      const tier = tierNow();
      if (!canCrew(tier)) return lines;
      const owed = wagesOwedCents(p.crew, tier, now());
      if (owed > 0) {
        const paid = payWages(p.crew, tier, now(), p, ctx.state.hideouts);
        if (paid >= owed) lines.push(`Paid the crew ${formatCents(paid)} in wages.`);
        else if (paid > 0)
          lines.push(
            `Paid the crew ${formatCents(paid)} of ${formatCents(owed)} owed. They want the rest.`,
          );
        else if (spendableCash(p, ctx.state.hideouts) <= 0)
          lines.push(`The crew is owed ${formatCents(owed)} and you haven't a cent.`);
      }
      const days = rationDays(p.crew, p.stores, tier);
      if (days < CREW.warnAfterDays + 2) {
        lines.push(
          days < 1
            ? 'The lockers are bare of provisions. The chandlery sells them.'
            : `Provisions for ${Math.floor(days)} more day${Math.floor(days) === 1 ? '' : 's'} aboard.`,
        );
      }
      return lines;
    },
    sync,
    payOff() {
      ctx.state.player.crew = null;
      sync();
    },
    dispose() {
      offTick();
    },
  };
}
