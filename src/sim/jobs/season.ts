import { SECONDS_PER_GAME_DAY, dayAndHour } from '../../core/time';
import { calendarMs, gameSecondsAt, winterDay } from '../ice/season';
import type { JobsRules } from '../../../data/schemas/jobs';

/** What the window needs of the lake ice (`LakeIce` satisfies it; tests may stub it). */
export interface HarborSeasonSource {
  harborSeason(port: string, t: number): { closeAt?: number; openAt?: number };
}

export interface JobWindow {
  winter: number;
  /** Game seconds the work opens and closes: [from, to). */
  from: number;
  to: number;
  /** True when the harbor never closes and the fallback dates apply. */
  mild: boolean;
}

/** The winter (year) a moment belongs to; July–September count toward the coming one. */
export function winterKey(t: number): number {
  const ms = calendarMs(t);
  const w = winterDay(ms);
  return w ? w.year : new Date(ms).getUTCFullYear();
}

export function jobWindow(
  rules: JobsRules,
  ice: HarborSeasonSource,
  port: string,
  t: number,
): JobWindow | undefined {
  const winter = winterKey(t);
  const { closeAt, openAt } = ice.harborSeason(port, t);
  if (closeAt !== undefined) {
    return {
      winter,
      from: closeAt,
      to: openAt ?? gameSecondsAt(Date.UTC(winter + 1, 5, 30)),
      mild: false,
    };
  }
  const m = rules.mildWinter;
  if (!m) return undefined;
  return {
    winter,
    from: gameSecondsAt(Date.UTC(winter, m.from.month, m.from.day)),
    to: gameSecondsAt(Date.UTC(winter + 1, m.to.month, m.to.day)),
    mild: true,
  };
}

export function jobOpen(w: JobWindow | undefined, t: number): boolean {
  return w !== undefined && t >= w.from && t < w.to;
}

/** When what you learned stops being any use: ice-out plus a day. */
export function knowledgeUntil(rules: JobsRules, w: JobWindow): number {
  return w.to + rules.knowledge.expireDays * SECONDS_PER_GAME_DAY;
}

/** The last moment a lost crate can be claimed. */
export function claimBy(rules: JobsRules, w: JobWindow): number {
  return w.to + rules.lost.claimDays * SECONDS_PER_GAME_DAY;
}

/** When a report queued at `t` lands: at the window's end, or the next dawn after it. */
export function reportAt(w: JobWindow, t: number, dawnHour: number): number {
  if (t < w.to) return w.to;
  const { day, hour } = dayAndHour(t);
  return (hour < dawnHour ? day : day + 1) * SECONDS_PER_GAME_DAY + dawnHour * 3600;
}

/** Shift timing at `t`: one shift a game day, started in the morning, ended at endAt. */
export function shiftHours(
  rules: JobsRules,
  t: number,
): { day: number; hour: number; canStart: boolean; endAt: number } {
  const { day, hour } = dayAndHour(t);
  const h = rules.hours;
  return {
    day,
    hour,
    canStart: hour >= h.startFrom && hour <= h.startUntil,
    endAt: day * SECONDS_PER_GAME_DAY + h.endAt * 3600,
  };
}
