import { spendCash, spendableCash } from '../sim/cash';
import {
  CREW,
  type CrewState,
  crewGrade,
  retainedHands,
  trimRoster,
  canCrew,
  crewEffect,
  crewLeaves,
  crewStatus,
  daysOwed,
  eatProvisions,
  gainXp,
  handsOf,
  payWages,
  rationDays,
  retainerPerDayCents,
  wagePerDayCents,
  wagesOwedCents,
  freshTip,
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
  /** The port the ship lies docked at, if any: wages are paid as the days pass there. */
  dockedAt?(): string | undefined;
}

export interface GameCrew {
  /** Docking: pays the wages owed and says so. Returns lines for the port screen. */
  dock(port: string): string[];
  /**
   * Lines about the crew for the port screen as time passes while docked: wages paid since
   * you tied up, what is still owed, and a walkout that happened behind the screen.
   */
  dockNotes(): string[];
  /** Re-reads the hands aboard: a hire, a payoff, a new hull. */
  sync(): void;
  /** Paid off with no penalty (laying up for the winter). */
  payOff(): void;
  /** What keeping a seasoned or veteran crew on retainer for `winterS` seconds would cost. */
  retainerQuote(winterS: number): { grade: string; costCents: number } | undefined;
  /**
   * Laying up for `winterS` seconds: the crew is paid off, or with `retain` kept on a retainer
   * (a share of wages, paid now). Returns a refusal, or undefined.
   */
  layUp(retain: boolean, winterS: number): string | undefined;
  /** The ice is out: a crew kept on retainer is back aboard, paid up and fed as they left. */
  springUp(): void;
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
  /** Wages paid since the ship tied up, and a walkout while she lay there. */
  let paidDocked = 0;
  let walkedDocked: 'wages' | 'hunger' | undefined;
  /** A crew waiting out the winter on retainer, off the books until the ice goes out. */
  let waiting: CrewState | undefined;

  /** Experience for every hand aboard; a level-up is told once, seeded so a reload agrees. */
  const award = (xp: number): void => {
    const p = ctx.state.player;
    if (!p.crew || xp <= 0) return;
    const seed = `run-${ctx.state.environment.weather.noiseSeed}`;
    const berths = handsOf(tierNow());
    const crew = p.crew;
    crew.hands = crew.hands.map((h, i) => {
      if (i >= berths) return h;
      let next = gainXp(h, xp, seed, crew.port);
      // A new dock rat tells of something no hand aboard already does.
      if (next.tip && !h.tip)
        next = {
          ...next,
          tip: freshTip(
            next.tip,
            crew.hands.filter((o) => o.id !== h.id).map((o) => o.tip),
            `${seed}|${h.id}`,
          ),
        };
      if (next.grade !== h.grade) opts.notice(`${h.name} has become a ${next.grade} hand.`);
      return next;
    });
  };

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
    trimRoster(p.crew, tier);
    // A day aboard is experience; a level-up is seeded so a reload doesn't reroll it.
    if (dt > 0) award((dt / DAY) * CREW.xp.perDay);
    eatProvisions(p.crew, p.stores, tier, gameSeconds, dt);
    // Tied up at a pier the wages are settled as the days pass, not only on arrival.
    // A day at a time, so the cents don't round away a little at every tick.
    if (opts.dockedAt?.() && daysOwed(p.crew, gameSeconds) >= 1)
      paidDocked += payWages(p.crew, tier, gameSeconds, p, ctx.state.hideouts);
    const status = crewStatus(p.crew, gameSeconds);
    if (status.state === 'leaves') {
      if (opts.dockedAt?.()) walkedDocked = status.why;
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
    if (ctx.state.player.crew) trimRoster(ctx.state.player.crew, tier);
    const e = crewEffect(ctx.state.player.crew, tier);
    opts.apply?.({ sailChangeMul: e.sailChangeMul, galeStrainMul: e.galeStrainMul });
  };

  const offTick = ctx.events.on('WorldTick', ({ gameSeconds }) => {
    tick(gameSeconds);
    sync();
  });
  sync();
  // A fight come through or a knockdown ridden out is worth more than a quiet day.
  const offFight = ctx.events.on('ArenaExited', (e) => {
    if (e.result === 'resolved') award(CREW.xp.perFight);
  });
  const offStorm = ctx.events.on('ShipKnockedDown', () => award(CREW.xp.perStorm));

  return {
    dock() {
      const p = ctx.state.player;
      const lines: string[] = [];
      paidDocked = 0;
      walkedDocked = undefined;
      if (!p.crew) return lines;
      const tier = tierNow();
      if (!canCrew(tier)) return lines;
      // The wages themselves are told by dockNotes(), which also counts what is paid later.
      paidDocked += payWages(p.crew, tier, now(), p, ctx.state.hideouts);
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
    dockNotes() {
      const p = ctx.state.player;
      const lines: string[] = [];
      if (paidDocked > 0) lines.push(`Paid the crew ${formatCents(paidDocked)} in wages.`);
      if (walkedDocked) {
        lines.push(
          walkedDocked === 'wages'
            ? 'Your crew has gone ashore. A week unpaid was too long, and the saloon will remember.'
            : 'Your crew has gone ashore. A week unfed was too long, and the saloon will remember.',
        );
      } else if (p.crew && canCrew(tierNow())) {
        const owed = wagesOwedCents(p.crew, tierNow(), now());
        if (owed >= wagePerDayCents(p.crew, tierNow()))
          lines.push(
            paidDocked > 0
              ? `The crew is still owed ${formatCents(owed)}. They want the rest.`
              : `The crew is owed ${formatCents(owed)} and you haven't a cent.`,
          );
      }
      return lines;
    },
    sync,
    payOff() {
      ctx.state.player.crew = null;
      sync();
    },
    retainerQuote(winterS) {
      const p = ctx.state.player;
      const tier = tierNow();
      if (!p.crew || !canCrew(tier)) return undefined;
      const kept = retainedHands(p.crew);
      if (kept.length === 0) return undefined;
      return {
        grade: CREW.grades[crewGrade({ ...p.crew, hands: kept }, tier)].name,
        costCents: Math.round((retainerPerDayCents(p.crew, tier) * winterS) / DAY),
      };
    },
    layUp(retain, winterS) {
      const p = ctx.state.player;
      if (!retain) {
        this.payOff();
        return undefined;
      }
      const quote = this.retainerQuote(winterS);
      if (!quote || !p.crew) return 'Only seasoned or veteran hands will wait out the winter.';
      const tier = tierNow();
      const owed = wagesOwedCents(p.crew, tier, now());
      if (spendableCash(p, ctx.state.hideouts) < owed + quote.costCents)
        return `You can't cover the retainer (${formatCents(quote.costCents)}) and the wages owed.`;
      payWages(p.crew, tier, now(), p, ctx.state.hideouts);
      spendCash(p, ctx.state.hideouts, quote.costCents);
      waiting = { ...p.crew, hands: retainedHands(p.crew) };
      p.crew = null;
      sync();
      return undefined;
    },
    springUp() {
      const p = ctx.state.player;
      if (!waiting) return;
      waiting.paidThrough = now();
      delete waiting.hungrySince;
      p.crew = waiting;
      waiting = undefined;
      sync();
    },
    dispose() {
      offTick();
      offFight();
      offStorm();
    },
  };
}
