import type { WorldState } from '../src/sim/world-state';

/** What the Harbor tab counts as "reports not yet in" for a region. */
export function harborSnapshotReports(state: WorldState, region: string): number {
  const crimes = new Map(state.reports.crimes.map((c) => [c.id, c.region]));
  return state.reports.inProgress.filter((r) => crimes.get(r.crimeId) === region).length;
}
