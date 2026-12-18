import oddityJson from '../../../data/oddities.json';
import { oddityFileSchema, type OddityDef, type OddityFile } from '../../../data/schemas/oddities';
import { SECONDS_PER_GAME_DAY } from '../../core/time';
import { DEFAULT_COMPRESSION } from '../../core/coords';
import type { FullMoonRules } from '../weather/celestial';
import type { OdditiesState } from './state';

/**
 * Old Grigg and the funk: a creature in a quiet Apostles cove that surfaces for a sailor
 * who anchors there, rows out and sits still on a full-moon night, and gives them "the
 * funk", a mostly useless blessing. Pure rules on plain data; `gameplay/oddities.ts` runs
 * them in the game.
 */

export const ODDITIES: OddityFile = oddityFileSchema.parse(oddityJson);
export const GRIGG: OddityDef = ODDITIES.oddities[0] as OddityDef;

export const FULL_MOON_RULES: FullMoonRules = {
  minIllumination: ODDITIES.rules.minIllumination,
  sunBelowRad: (ODDITIES.rules.sunBelowDeg * Math.PI) / 180,
  moonAboveRad: (ODDITIES.rules.moonAboveDeg * Math.PI) / 180,
};

/** The cove's radius in zone meters (a zone meter is `DEFAULT_COMPRESSION` real ones). */
export function radiusZoneM(def: OddityDef = GRIGG): number {
  return def.radiusM / DEFAULT_COMPRESSION;
}

export interface MeetingNow {
  /** You went over the side from the anchor, not a berth or a wreck. */
  fromAnchor: boolean;
  /** Distance from the spot's middle to the anchor and to the boat, zone meters. */
  anchorDistM: number;
  boatDistM: number;
  /** Boat speed, m/s. */
  speed: number;
  /** The sky is a full-moon night's. */
  fullMoon: boolean;
  cloud01: number;
  rain01: number;
  /** This moon cycle, and the one of your last meeting. */
  lunation: number;
  lastLunation: number | undefined;
  /** Something else has your attention: the tutorial, danger, the law, a scene up. */
  blocked: boolean;
}

/** Why he doesn't surface now, or undefined if he may. */
export function whyNot(m: MeetingNow, def: OddityDef = GRIGG): string | undefined {
  const rules = ODDITIES.rules;
  const r = radiusZoneM(def);
  if (m.blocked) return 'busy';
  if (!m.fromAnchor) return 'not at anchor';
  if (m.anchorDistM > r) return 'anchor too far';
  if (m.boatDistM > r) return 'boat too far';
  if (Math.abs(m.speed) > rules.stillMs) return 'moving';
  if (!m.fullMoon) return 'no full moon';
  if (m.cloud01 > rules.cloudMax) return 'clouded over';
  if (m.rain01 > rules.rainMax) return 'raining';
  if (m.lastLunation === m.lunation) return 'already met this moon';
  return undefined;
}

/** The funk on you at `now`, or undefined when it has worn off. */
export function funkNow(
  state: OdditiesState | undefined,
  now: number,
): { level: number; label: string; until: number; stat: number } | undefined {
  const g = state?.grigg;
  const f = g?.funk;
  if (!g || !f || now >= f.until) return undefined;
  const level = Math.min(f.level, ODDITIES.rules.maxLevel);
  return {
    level,
    label: ODDITIES.rules.labels[level - 1] ?? 'The funk',
    until: f.until,
    stat: Math.min(10, level * 3 + (g.sweet ? 1 : 0)),
  };
}

/** What the funk does at a level: a stronger pull on the oars, more gull calls, and real gulls circling you. */
export function funkEffects(level: number): { rowMul: number; gullMul: number; gulls: number } {
  const i = Math.min(Math.max(level, 1), ODDITIES.rules.maxLevel) - 1;
  return {
    rowMul: ODDITIES.rules.rowMul[i] ?? 1,
    gullMul: ODDITIES.rules.gullMul[i] ?? 1,
    gulls: ODDITIES.rules.gulls[i] ?? 0,
  };
}

/**
 * Gives (or deepens) the funk on a meeting. Each full moon you come back while it still
 * clings, it goes one level deeper, up to the cap; otherwise it starts again at one.
 */
export function grantFunk(
  state: OdditiesState,
  now: number,
  lunationN: number,
  sweet: boolean,
): { level: number } {
  const g = (state.grigg ??= { visits: 0 });
  const was = funkNow(state, now);
  const level = Math.min((was?.level ?? 0) + 1, ODDITIES.rules.maxLevel);
  g.funk = {
    level,
    since: was ? (g.funk?.since ?? now) : now,
    until: now + ODDITIES.rules.funkDays * SECONDS_PER_GAME_DAY,
  };
  if (sweet) g.sweet = true;
  g.lastLunation = lunationN;
  return { level };
}

/** Records a meeting you walked away from: no funk, but he won't come again this moon. */
export function recordMeeting(state: OdditiesState, lunationN: number): void {
  const g = (state.grigg ??= { visits: 0 });
  g.lastLunation = lunationN;
}

export function countVisit(state: OdditiesState): number {
  const g = (state.grigg ??= { visits: 0 });
  g.visits += 1;
  return g.visits;
}
