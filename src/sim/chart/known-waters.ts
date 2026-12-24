import type { CourseWeather } from './chart-weather';
import { isFound, type DiscoveryState } from '../discovery/discovery';
import discoveriesJson from '../../../data/discoveries.json';

/**
 * Known waters (plan 03 §30): setting sail on the chart from open water among the
 * Apostles, not only from the edge of the zone. It's earned: you must have seen enough of
 * the islands and sailed out of two of the three gates yourself, or have a lake pilot
 * aboard. Every departure then needs fair going. Pure functions over the run's state.
 */

/** The only zone it applies to (the others offer the chart close to their harbors). */
export const KNOWN_WATERS_ZONE = 'zone.apostles';
/** The crew perk that stands in for the lessons: a hand who knows these waters. */
export const LAKE_PILOT = 'hand.lake_pilot';
/** Places found (islands' landmarks and wonders, not coves or shoals) to know the islands. */
export const PLACES_NEEDED = 10;
/** Gates (west, north, east) sailed out of, each after a call at an Apostles port. */
export const GATES_NEEDED = 2;
/** Wind at the ship (knots) from which she won't set out from among the islands. */
export const DEPART_MAX_WIND_KN = 25;

/** What the run keeps (optional in the save: absent, nothing learned yet). */
export interface KnownWatersState {
  /** Gate entry ids sailed out of, once each. */
  gates: string[];
  /** Whether a port has been called at since the last gate counted; absent counts as yes. */
  fromPort?: boolean | undefined;
  /** Game time the captain was told the islands are known, if they were. */
  toldAt?: number | undefined;
}

/** The islands' places that count: landmarks and wonders inside the zone. */
const COUNTED = (discoveriesJson as { places: { id: string; kind: string }[] }).places
  .filter((p) => (p.kind === 'poi' || p.kind === 'wonder') && p.id !== 'poi.quarry_point')
  .map((p) => p.id);

/** How many of the counted places are on the chart. */
export function placesFound(discovery: DiscoveryState | undefined): number {
  return COUNTED.filter((id) => isFound(discovery, id)).length;
}

export interface KnownWatersProgress {
  places: number;
  gates: number;
  /** Both lessons learned. */
  learned: boolean;
}

export function knownWatersProgress(
  discovery: DiscoveryState | undefined,
  kw: KnownWatersState | undefined,
): KnownWatersProgress {
  const places = placesFound(discovery);
  const gates = new Set(kw?.gates ?? []).size;
  return { places, gates, learned: places >= PLACES_NEEDED && gates >= GATES_NEEDED };
}

/** A port was called at: the next gate sailed out of counts. */
export function recordPortCall(kw: KnownWatersState | undefined): KnownWatersState {
  return {
    gates: kw?.gates ?? [],
    ...(kw?.toldAt !== undefined ? { toldAt: kw.toldAt } : {}),
    fromPort: true,
  };
}

/** Sailing out of a gate counts once per gate, and only after a port call since the last. */
export function recordGate(kw: KnownWatersState | undefined, gateId: string): KnownWatersState {
  const gates = kw?.gates ?? [];
  const counts = kw?.fromPort !== false && !gates.includes(gateId);
  return {
    gates: counts ? [...gates, gateId] : gates,
    ...(kw?.toldAt !== undefined ? { toldAt: kw.toldAt } : {}),
    fromPort: false,
  };
}

export interface DepartureFacts {
  zoneId: string;
  /** A lake pilot is aboard. */
  pilot: boolean;
  progress: KnownWatersProgress;
  moored: boolean;
  aground: boolean;
  inHarbor: boolean;
  /** Solid ice at the ship. */
  iceHere: boolean;
  windKn: number;
  /** The plotted course is sound (a course with legs and no problem). */
  courseOk: boolean;
  weather: CourseWeather | undefined;
}

const WORDS: Record<CourseWeather['kind'], string> = {
  squall: 'A squall on the course.',
  fog: 'Fog on the course.',
  gale: 'A gale on the course.',
};

/**
 * Why the ship can't set out on the chart from here, or undefined when she can. The first
 * reason is the one given. Not applicable (undefined) outside the Apostles.
 */
export function departureRefusal(f: DepartureFacts): string | undefined {
  if (f.zoneId !== KNOWN_WATERS_ZONE) return undefined;
  if (!f.pilot && !f.progress.learned) {
    return `You don't know these waters well enough to set out from here. Places seen ${Math.min(f.progress.places, PLACES_NEEDED)} of ${PLACES_NEEDED}, ways out sailed ${Math.min(f.progress.gates, GATES_NEEDED)} of ${GATES_NEEDED}. A lake pilot aboard would do. Or sail out to the zone edge.`;
  }
  if (f.moored) return 'Cast off or weigh anchor first.';
  if (f.aground) return 'Get her off the bottom first.';
  if (f.inHarbor) return 'Clear the harbor first.';
  if (f.iceHere) return 'Too much ice about.';
  if (f.windKn >= DEPART_MAX_WIND_KN) return 'Blowing too hard to set out from here.';
  if (!f.courseOk) return undefined;
  if (f.weather) return `${WORDS[f.weather.kind]} Wait, or plot around it.`;
  return undefined;
}
