import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import bayfieldJson from '../data/districts/bayfield.json';
import duluthJson from '../data/districts/duluth.json';
import { buildDistrict } from '../src/gameplay/district/district';
import { decodeGround } from '../src/gameplay/district/ground';
import { parseLayout } from '../src/sim/district/layout';
import { layoutHarbors } from '../src/sim/harbors';
import { loadZoneTerrain } from '../src/sim/terrain/load';
import { manifestFrame } from '../src/sim/terrain/zones';

/** The controller walks up ledges to this high; anything more is a lip to vault. */
const STEP_M = 0.4;

const apostles = join(__dirname, '..', 'public', 'world', 'apostles');
const bakedZone =
  existsSync(join(apostles, 'manifest.json')) &&
  readFileSync(join(apostles, 'height', '0-0.bin')).byteLength > 200;

describe('lips you can walk up', () => {
  it.skipIf(!bakedZone)('every non-ore harbor pier meets its bank within a step', async () => {
    const zone = await loadZoneTerrain(
      async (path) => new Uint8Array(readFileSync(join(apostles, path))),
    );
    const bad: string[] = [];
    for (const l of layoutHarbors(manifestFrame(zone.manifest), zone.terrain)) {
      for (const p of l.piers) {
        if (p.kind === 'canal' || p.kind === 'ore') continue;
        const lip = p.deckM - zone.terrain.heightAt(p.root.x, p.root.z);
        if (lip > STEP_M) bad.push(`${p.id} lip ${lip.toFixed(2)} m`);
      }
    }
    expect(bad).toEqual([]);
  });

  for (const [name, json] of [
    ['bayfield', bayfieldJson],
    ['duluth', duluthJson],
  ] as const) {
    const path = join(__dirname, '..', 'public', 'districts', name, 'ground.bin');
    const baked = existsSync(path) && readFileSync(path).byteLength > 200;
    it.skipIf(!baked)(`every ${name} door has no lip over a step outside`, () => {
      const model = buildDistrict(
        parseLayout(json),
        decodeGround(new Uint8Array(readFileSync(path))),
      );
      const bad: string[] = [];
      for (const d of model.doors) {
        const outside = [-1, 1].map((s) =>
          model.floorAt(d.alongX ? d.x : d.x + s, d.alongX ? d.z + s : d.z),
        );
        const lip = d.y - Math.min(...outside);
        if (lip > STEP_M) bad.push(`${d.id} lip ${lip.toFixed(2)} m`);
      }
      expect(bad).toEqual([]);
    });
  }
});
