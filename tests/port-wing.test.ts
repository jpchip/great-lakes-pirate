// "The Townsite Money" (the Port Wing secret): its dig spot, wreck and hidden anchorage sit in
// the Siskiwit Bay bake, on land or in water as the story needs. Skips when the zone isn't
// checked out (LFS pointers only), like the other zones' bake checks.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { ChartProjection, chartToZone, type Geo } from '../src/core/coords';
import { portWingJump } from '../src/debug/jump-panel';
import { discoveriesFile } from '../src/sim/discovery/discovery';
import { LEGENDS } from '../src/sim/legends/legends';
import { salvageFile } from '../src/sim/salvage';
import { loadZoneTerrain, type LoadedZone } from '../src/sim/terrain/load';
import { placeZoneCaves } from '../src/sim/caves/caves';
import { placeZoneIslands } from '../src/sim/islands/on-foot';
import { placeLegends } from '../src/sim/legends/legends';
import { manifestFrame } from '../src/sim/terrain/zones';

const dir = join(__dirname, '..', 'public', 'world', 'siskiwit');
const baked =
  existsSync(join(dir, 'manifest.json')) &&
  readFileSync(join(dir, 'height', '0-0.bin')).byteLength > 200;
const read = async (path: string) => new Uint8Array(readFileSync(join(dir, path)));
const projection = new ChartProjection();

/** The grapple's reach, from data/salvage.json, with room to spare. */
const GRAPPLE_M = 9;

describe.skipIf(!baked)('the Port Wing secret on the Siskiwit Bay bake', () => {
  let zone: LoadedZone;
  const at = (geo: Geo) => chartToZone(projection.geoToChart(geo), manifestFrame(zone.manifest));
  beforeAll(async () => {
    zone = await loadZoneTerrain(read);
  });

  it('digs on dry land, well inside the edge', () => {
    const legend = LEGENDS.find((l) => l.id === 'legend.townsite_money');
    if (legend?.spot.kind !== 'chart') throw new Error('no chart spot');
    const p = at(legend.spot.at);
    expect(zone.terrain.heightAt(p.x, p.z)).toBeGreaterThan(0.5);
    expect(Math.abs(p.x)).toBeLessThan(1536 - 100);
    expect(Math.abs(p.z)).toBeLessThan(1536 - 100);
  });

  it('lays the Ella Dahl where the grapple reaches her', () => {
    const wreck = salvageFile().historical.find((w) => w.id === 'wreck.ella_dahl');
    if (!wreck) throw new Error('no Ella Dahl');
    const p = at(wreck.at);
    expect(zone.terrain.depthAt(p.x, p.z)).toBeGreaterThan(3);
    expect(zone.terrain.depthAt(p.x, p.z)).toBeLessThan(GRAPPLE_M);
  });

  it('keeps the Flag River bar anchorage and the jump spawn in water', () => {
    const bar = discoveriesFile().places.find((x) => x.id === 'anchorage.flag_river_bar');
    if (!bar) throw new Error('no bar');
    const p = at(bar.at);
    expect(zone.terrain.depthAt(p.x, p.z)).toBeGreaterThan(2.5);
    const [x = 0, z = 0] = (portWingJump().spawn ?? '').split(',').map(Number);
    expect(zone.terrain.depthAt(x, z)).toBeGreaterThan(2.5);
  });

  it('sets the quarry works on the pad with its derrick, clear of the dig and the pin', () => {
    const frame = manifestFrame(zone.manifest);
    const heightAt = (x: number, z: number): number => zone.terrain.heightAt(x, z);
    const islands = placeZoneIslands(
      zone.manifest.zone,
      zone.manifest.islands ?? [],
      heightAt,
      frame,
    );
    const caves = placeZoneCaves(zone.manifest.zone, zone.manifest.islands ?? [], islands, frame);
    const out = placeLegends(zone.manifest.zone, islands, caves, frame, heightAt, []);
    const spot = out.spots.find((s) => s.legend === 'legend.townsite_money');
    const pin = out.marks.find((m) => m.clue === 'clue.townsite_pin');
    const pad = islands.find((i) => i.id === 'legend.townsite_money');
    if (!spot || !pin || !pad) throw new Error('no Townsite Money pad');
    expect(pad.pieces.some((p) => p.kind === 'derrick')).toBe(true);
    // Nothing solid on the dig or the pin: you can stand at both.
    for (const at of [spot, pin]) {
      const near = pad.pieces.filter((p) => Math.hypot(p.x - at.x, p.z - at.z) < 2);
      expect(
        near.filter((p) => p.kind !== 'dig' && p.kind !== 'mound'),
        at.name,
      ).toEqual([]);
    }
  });
});
