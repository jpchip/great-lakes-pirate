import chartJson from '../../../data/chart.json';
import coastJson from '../../../data/chart-coast.json';
import { chartFileSchema } from '../../../data/schemas/chart';
import type { ZoneDef } from '../../../data/schemas/zones';
import { ZONE_DEFS, zoneGeoBounds } from '../terrain/zones';
import type { LighthouseDef } from '../../../data/schemas/lighthouses';
import { LIGHTHOUSES } from '../lighthouses';
import {
  buildGeography,
  snapToLand,
  type ChartFeatureInput,
  type ChartGeography,
  type ChartLight,
} from './geography';

/**
 * How far a light's real coordinates may sit off the chart's coast before it is nudged
 * onto the shore. The chart's land is baked at 50 m cells from the DEM, so the real
 * spot can fall just offshore of the outline; La Pointe's is further out because Long
 * Island is a sliver of sand there.
 */
export const LIGHT_SNAP_M = 1300;

/**
 * The chart's lights, one per light in lighthouses.json (the same data the world stands
 * its towers from), each snapped onto the charted land so no star floats in the water.
 */
export function chartLights(
  geo: ChartGeography,
  defs: readonly LighthouseDef[] = LIGHTHOUSES,
): ChartLight[] {
  return defs.map((d) => {
    const real = geo.projection.geoToChart(d.at);
    return {
      id: d.id,
      name: d.name,
      status: d.lit ? 'lit' : 'dark',
      pos: snapToLand(geo, real, LIGHT_SNAP_M) ?? real,
    };
  });
}

/**
 * The western Superior chart (plan 03 §8.2 step 9, §20 piece B): the hand-authored
 * `chart.json` (charted area, ports, lights) plus the baked `chart-coast.json` (lake
 * ring, islands, depth contours, soundings), with every baked zone's outline taken from
 * its bake settings in `zones.json`. Zones not baked yet keep chart.json's bounds.
 */
export function chartFeatures(
  chart: readonly ChartFeatureInput[],
  coast: readonly ChartFeatureInput[],
  zones: readonly ZoneDef[],
): ChartFeatureInput[] {
  const baked = new Set(zones.map((z) => z.id));
  const out = chart.filter((f) => !(f.kind === 'zone' && baked.has(f.id)));
  out.push(...coast);
  for (const def of zones) {
    // Keep the chart's label for the zone where it has one ("Twin Ports" over a longer name).
    const named = chart.find((f) => f.kind === 'zone' && f.id === def.id);
    const name = named?.kind === 'zone' ? named.name : def.name;
    out.push({ id: def.id, kind: 'zone', name, bounds: zoneGeoBounds(def) });
  }
  return out;
}

let cached: ChartGeography | undefined;

/** The validated, projected western Superior chart. Built once on first use. */
export function westernSuperiorChart(): ChartGeography {
  if (!cached) {
    const geo = buildGeography(
      chartFeatures(chartFileSchema.parse(chartJson), chartFileSchema.parse(coastJson), ZONE_DEFS),
    );
    cached = { ...geo, lights: chartLights(geo) };
  }
  return cached;
}
