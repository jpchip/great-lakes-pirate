import nightSchoonerJson from '../../../data/night_schooner.json';
import { nightSchoonerSchema, type NightSchooner } from '../../../data/schemas/night-schooner';
import { calendarMs } from '../ice/season';
import { sunAt } from '../weather/celestial';
import { nightOf } from './smuggler';

/**
 * The dark schooner in East Bay (plan 11 §18.4): the rules. She lies at anchor with no
 * lamps on one night in `everyNights`, and only while the bay is open water and you haven't
 * dealt with her. Come within hail with your lantern lit and she slips her cable for the
 * night; douse it, come alongside slowly, and F speaks her mate. Pure: `gameplay/night-schooner.ts`
 * drives it. One game day is a calendar week, so the night before Ole Johnson's third line
 * (a day in three) is one of hers: "a week back" is last night.
 */

let cached: NightSchooner | undefined;

/** Her definition from `data/night_schooner.json`. */
export function nightSchooner(): NightSchooner {
  cached ??= nightSchoonerSchema.parse(nightSchoonerJson);
  return cached;
}

/** December to March: the bay is iced or closing, and no schooner lies in it. */
export function bayIced(gameSeconds: number): boolean {
  const m = new Date(calendarMs(gameSeconds)).getUTCMonth();
  return m === 11 || m <= 2;
}

/** Is she at her anchor now: dark enough, one of her nights, not done with, no ice? */
export function schoonerDue(
  def: NightSchooner,
  gameSeconds: number,
  flags: readonly string[],
): boolean {
  if (bayIced(gameSeconds)) return false;
  if (def.doneFlags.some((f) => flags.includes(f))) return false;
  if ((sunAt(gameSeconds).elevationRad * 180) / Math.PI >= def.darkSunDeg) return false;
  const n = nightOf(gameSeconds);
  return (((n - def.phase) % def.everyNights) + def.everyNights) % def.everyNights === 0;
}

/** Alongside: hull centers this close, meters. */
export const ALONGSIDE_M = 70;
/** And slow: at most this many knots through the water. */
export const ALONGSIDE_KN = 2.5;

export type Approach = 'far' | 'seen' | 'spooked' | 'near' | 'alongside';

/** What your approach comes to: out of sight, seen dark, spooked by your light, or alongside. */
export function approach(
  def: NightSchooner,
  distanceM: number,
  speedKn: number,
  lanternLit: boolean,
): Approach {
  if (distanceM > def.noticeM) return 'far';
  if (lanternLit && distanceM <= def.spookM) return 'spooked';
  if (distanceM <= ALONGSIDE_M && speedKn <= ALONGSIDE_KN && !lanternLit) return 'alongside';
  if (distanceM <= ALONGSIDE_M || distanceM <= def.spookM) return 'near';
  return 'seen';
}
