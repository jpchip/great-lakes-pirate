import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import districtsJson from '../data/districts.json';
import toolsJson from '../data/tools.json';
import { buildDistrict } from '../src/gameplay/district/district';
import { decodeGround, findDistrict } from '../src/gameplay/district/ground';
import { dearestGood, stockWords } from '../src/gameplay/onfoot/heist';
import { keeperSpot } from '../src/gameplay/onfoot/shops';
import { gameJobs } from '../src/sim/jobs/defs';
import { CELL_M } from '../src/sim/district/kit';
import { layoutHash, parseLayout } from '../src/sim/district/layout';
import { NavMesh, type NavMeshData } from '../src/sim/district/navmesh';

/** Plan 18 piece D: the foreman's counter and the cache marks are on the map and reachable. */

const jobs = gameJobs().jobs;

describe('job marks (data)', () => {
  for (const job of jobs) {
    const d = findDistrict(job.district.replace('district.', ''));
    it(`${job.id} has a foreman counter and a cache mark`, () => {
      expect(d, job.district).toBeDefined();
      const layout = parseLayout(
        JSON.parse(readFileSync(join('data', 'districts', d?.layout ?? ''), 'utf8')),
      );
      const mark = layout.marks.find((m) => m.id === job.mark);
      expect(mark?.kind).toBe('shop');
      expect(mark?.opens).toBe('jobs');
      expect(mark?.ref).toBeUndefined();
      const cache = layout.marks.find((m) => m.id === job.cacheMark);
      expect(cache?.kind).toBe('job');
      expect(layout.buildings.map((b) => b.id)).toEqual(expect.arrayContaining(job.buildings));
      // The counter stands outside every building.
      for (const b of layout.buildings) {
        const inside =
          mark !== undefined &&
          mark.x >= layout.bounds.x0 + b.col * CELL_M &&
          mark.x <= layout.bounds.x0 + (b.col + b.cols) * CELL_M &&
          mark.z >= layout.bounds.z0 + b.row * CELL_M &&
          mark.z <= layout.bounds.z0 + (b.row + b.rows) * CELL_M;
        expect(inside, `${job.mark} inside ${b.id}`).toBe(false);
      }
    });
  }

  it('opens the jobs conduct hours with the shift window', () => {
    const hours = (toolsJson as { conduct: { hours: Record<string, number[]> } }).conduct.hours;
    expect(hours.jobs).toEqual([7, 18]);
  });

  it('names the watchmen the rounds are learned from', () => {
    const names = districtsJson.flatMap((d) =>
      Object.keys((d as { watchNames?: Record<string, string> }).watchNames ?? {}),
    );
    for (const job of jobs)
      for (const b of job.buildings) {
        if (b === 'hollister_warehouse' || b === 'packing_house' || b === 'freight_house')
          expect(names, b).toContain(`watchman.${b}`);
      }
  });
});

describe.each(['bayfield', 'duluth'])('%s job marks (baked ground)', (id) => {
  const dir = join(import.meta.dirname, '..', 'public', 'districts', id);
  const groundPath = join(dir, 'ground.bin');
  const baked = existsSync(groundPath) && readFileSync(groundPath).byteLength > 200;
  const layout = parseLayout(
    JSON.parse(readFileSync(join('data', 'districts', `${id}.json`), 'utf8')),
  );
  const def = findDistrict(id);

  it.skipIf(!baked)('keeps the navmesh hash (marks do not rebake)', () => {
    const data = JSON.parse(readFileSync(join(dir, 'navmesh.json'), 'utf8')) as NavMeshData;
    expect(data.layoutHash).toBe(layoutHash(layout));
  });

  it.skipIf(!baked)('reaches the counter, its keeper spot and the cache from the gangway', () => {
    const model = buildDistrict(layout, decodeGround(new Uint8Array(readFileSync(groundPath))));
    const nav = new NavMesh(
      JSON.parse(readFileSync(join(dir, 'navmesh.json'), 'utf8')) as NavMeshData,
    );
    const g = model.mark(def?.gangway ?? '');
    const from = { x: g.x, y: model.floorAt(g.x, g.z), z: g.z };
    for (const job of jobs.filter((j) => j.district === `district.${id}`)) {
      const counter = model.mark(job.mark);
      const spot = keeperSpot(counter);
      for (const p of [
        counter,
        spot,
        model.mark(job.cacheMark ?? ''),
        model.mark(job.pickupMark ?? ''),
        model.mark(job.stackMark ?? ''),
      ]) {
        const to = { x: p.x, y: model.floorAt(p.x, p.z), z: p.z };
        expect(nav.findPath(from, to).length, `${job.id} ${p.x},${p.z}`).toBeGreaterThan(0);
      }
    }
  });
});

describe('stock words', () => {
  it('names the dearest good first and words the stock', () => {
    const worth = (g: string): number => (g === 'good.whiskey' ? 500 : 50);
    expect(dearestGood({ 'good.salt': 2, 'good.whiskey': 1 }, worth)).toBe('good.whiskey');
    expect(dearestGood({}, worth)).toBeUndefined();
    expect(
      stockWords({ crates: { 'good.salt': 2 }, cashCents: 250, documents: true, locked: false }),
    ).toBe('2 salt, $2.50, papers');
    expect(stockWords({ crates: {}, cashCents: 0, documents: false, locked: false })).toBe(
      'nothing',
    );
  });
});

describe('working in a building for the foreman (conduct)', () => {
  it('is not trespass while a carry is on, and is otherwise', async () => {
    const { conduct, rectConductMap } = await import('../src/gameplay/onfoot/conduct');
    const map = rectConductMap([
      {
        id: 'hollister_warehouse',
        kind: 'private',
        rect: { minX: 0, maxX: 10, minZ: 0, maxZ: 10 },
      },
    ]);
    const base = {
      at: { x: 5, z: 5 },
      gait: 'walk' as const,
      crouching: false,
      swimming: false,
      hour: 9,
      night: false,
    };
    expect(conduct(map, base).reason).toBe('trespass');
    expect(conduct(map, { ...base, workIn: new Set(['hollister_warehouse']) }).reason).toBe(
      undefined,
    );
    expect(conduct(map, { ...base, workIn: new Set(['saloon']) }).reason).toBe('trespass');
  });
});
