import { z } from 'zod';
import { Rng } from '../../core/rng';
import { SECONDS_PER_GAME_DAY } from '../../core/time';
import { CREW, DOCK_RAT, rollTip, startXp, pickWeighted, type CrewGrade, type Hand } from './crew';
import type { CrewFile } from '../../../data/schemas/crew';

/**
 * A saloon's pool of hands for hire (plan 05 §28.5). The pool is derived, not saved: it is
 * seeded from (run seed, port, refresh epoch, slot), so reloading cannot reroll it. The save
 * keeps only which slots were taken in the epoch (`crewPool`), and a taken slot stays empty
 * until the next refresh.
 */

export const crewPoolSchema = z.record(
  z.string(),
  z.object({ epoch: z.number().int().nonnegative(), taken: z.array(z.number().int().min(0)) }),
);
export type CrewPoolState = z.infer<typeof crewPoolSchema>;

const DAY = SECONDS_PER_GAME_DAY;

/** The refresh period a port is in; ports refresh on different days. */
export function poolEpoch(port: string, now: number, defs: CrewFile = CREW): number {
  const offset = defs.pools[port]?.offsetDays ?? 0;
  return Math.max(0, Math.floor((now / DAY + offset) / defs.poolRefreshDays));
}

/** Game seconds until a port's pool next refreshes. */
export function secondsToRefresh(port: string, now: number, defs: CrewFile = CREW): number {
  const offset = defs.pools[port]?.offsetDays ?? 0;
  const period = defs.poolRefreshDays * DAY;
  const next = (poolEpoch(port, now, defs) + 1) * period - offset * DAY;
  return next - now;
}

export interface Pool {
  epoch: number;
  /** Every slot's hand, by slot index, taken or not. */
  hands: Hand[];
  /** Each hand's background for the list (flavor, not saved), by slot. */
  backgrounds: string[];
}

/** The hands drinking at a port in this refresh period; same inputs, same hands. */
export function poolOf(seed: string, port: string, now: number, defs: CrewFile = CREW): Pool {
  const def = defs.pools[port];
  const epoch = poolEpoch(port, now, defs);
  if (!def) return { epoch, hands: [], backgrounds: [] };
  const base = `${seed}|crew-pool|${port}|${epoch}`;
  const count = Rng.fromSeed(base).int(def.slots[0], def.slots[1]);
  const hands: Hand[] = [];
  const backgrounds: string[] = [];
  const names = new Set<string>();
  for (let slot = 0; slot < count; slot++) {
    const rng = Rng.fromSeed(`${base}|${slot}`);
    const grade = pickWeighted<CrewGrade>(rng, def.grades) ?? 'green';
    // The first draw that is not already in the pool; a few tries, then take what comes.
    let name = defs.names[rng.int(0, defs.names.length - 1)] as string;
    for (let tries = 0; tries < 12 && names.has(name); tries++)
      name = defs.names[rng.int(0, defs.names.length - 1)] as string;
    names.add(name);
    const perks: string[] = [];
    if (rng.next() < defs.perkChance[grade]) {
      const first = pickWeighted(rng, def.perks);
      if (first) {
        perks.push(first);
        if (rng.next() < defs.secondPerkChance[grade]) {
          const second = pickWeighted(rng, def.perks, perks);
          if (second) perks.push(second);
        }
      }
    }
    const background = def.backgrounds[rng.int(0, def.backgrounds.length - 1)] as string;
    const id = `hand.${port.replace('port.', '')}.${epoch}.${slot}`;
    hands.push({
      id,
      name,
      grade,
      xp: startXp(grade, defs),
      ...(perks.length ? { perks } : {}),
      ...(perks.includes(DOCK_RAT) ? { tip: rollTip(`${base}|${slot}`, defs) } : {}),
    });
    backgrounds.push(background);
  }
  return { epoch, hands, backgrounds };
}

/** The slots still open: those not taken in this epoch (an older epoch's `taken` is stale). */
export function openSlots(pool: Pool, port: string, crewPool: CrewPoolState | undefined): number[] {
  const taken = crewPool?.[port]?.epoch === pool.epoch ? crewPool[port].taken : [];
  return pool.hands.map((_, i) => i).filter((i) => !taken.includes(i));
}

/** Writes down that a slot was hired. */
export function takeSlot(crewPool: CrewPoolState, port: string, epoch: number, slot: number): void {
  const entry = crewPool[port];
  if (!entry || entry.epoch !== epoch) crewPool[port] = { epoch, taken: [slot] };
  else if (!entry.taken.includes(slot)) entry.taken.push(slot);
}
