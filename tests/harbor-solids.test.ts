import { describe, expect, it } from 'vitest';
import harborsJson from '../data/harbors.json';
import { harborsFileSchema } from '../data/schemas/harbors';
import {
  buildingSolids,
  counterPoints,
  insideBuilding,
  localToZone,
  stovePoints,
  zoneToLocal,
  type HarborSolid,
} from '../src/sim/harbor-solids';
import { heatedAt } from '../src/sim/cold/warmth';
import type { PlacedBuilding } from '../src/sim/harbors';

const harbors = harborsFileSchema.parse(harborsJson);
const lp = harbors.find((h) => h.id === 'harbor.la_pointe');

function placed(kind: string, name: string): PlacedBuilding {
  const def = lp?.buildings.find((b) => b.name === name);
  if (!def) throw new Error(`no ${name}`);
  return {
    kind: def.kind,
    name: def.name,
    x: 1000,
    z: -500,
    facing: 0.9,
    widthM: def.widthM,
    depthM: def.depthM,
    heightM: def.heightM,
    floorM: 1.6,
    footM: 1.6,
    seed: 0.3,
    ...(def.interior ? { interior: def.interior } : {}),
    ...(def.graves ? { graves: def.graves } : {}),
  };
}

/** Whether a point at a height is inside any solid (a box in yaw). */
function hit(solids: HarborSolid[], x: number, y: number, z: number): boolean {
  return solids.some((s) => {
    if (y < s.minY || y > s.maxY) return false;
    const dx = x - s.x;
    const dz = z - s.z;
    const c = Math.cos(s.bearing);
    const sn = Math.sin(s.bearing);
    const lx = dx * c + dz * sn;
    const lz = -dx * sn + dz * c;
    return Math.abs(lx) <= s.across / 2 && Math.abs(lz) <= s.along / 2;
  });
}

describe('harbor building solids', () => {
  it('keeps an ordinary building one block to its ridge', () => {
    const b = placed('store', 'General store');
    const s = buildingSolids(b);
    expect(s).toHaveLength(1);
    expect(s[0]).toMatchObject({
      x: b.x,
      z: b.z,
      bearing: b.facing,
      across: b.widthM,
      along: b.depthM,
      minY: b.footM,
      maxY: b.floorM + b.heightM + 3,
    });
  });

  it('converts between a building’s frame and the zone', () => {
    const b = placed('hotel', 'Old Mission Inn');
    const z = localToZone(b, 3, -2);
    const l = zoneToLocal(b, z.x, z.z);
    expect(l.x).toBeCloseTo(3, 6);
    expect(l.z).toBeCloseTo(-2, 6);
    // The front (-z) faces the building's bearing.
    const front = localToZone(b, 0, -b.depthM / 2);
    expect(front.x - b.x).toBeCloseTo(Math.sin(b.facing) * (b.depthM / 2), 6);
    expect(front.z - b.z).toBeCloseTo(-Math.cos(b.facing) * (b.depthM / 2), 6);
  });

  describe('the Old Mission Inn', () => {
    const b = placed('hotel', 'Old Mission Inn');
    const solids = buildingSolids(b);
    const eye = b.floorM + 1;

    it('has a door you can walk through into the room', () => {
      const door = b.interior?.doorOffsetM ?? 0;
      for (const lz of [
        -b.depthM / 2 - 2.5,
        -b.depthM / 2 - 0.7,
        -b.depthM / 2 + 0.1,
        -b.depthM / 2 + 2,
      ]) {
        const p = localToZone(b, door, lz);
        expect(hit(solids, p.x, eye, p.z), `door at z ${lz}`).toBe(false);
      }
    });

    it('has walls either side of the door and all the way round', () => {
      for (const [lx, lz] of [
        [4, -b.depthM / 2 + 0.1],
        [-4, -b.depthM / 2 + 0.1],
        [-b.widthM / 2 + 0.1, 0],
        [b.widthM / 2 - 0.1, 0],
        [0, b.depthM / 2 - 0.1],
      ] as const) {
        const p = localToZone(b, lx, lz);
        expect(hit(solids, p.x, eye, p.z), `wall at ${lx},${lz}`).toBe(true);
      }
    });

    it('stands its floor at the sill and a ceiling overhead, so it reads as indoors', () => {
      const p = localToZone(b, 4, -1);
      const top = Math.max(
        ...solids
          .filter((s) => hit([s], p.x, s.maxY, p.z) && s.maxY <= b.floorM + 0.01)
          .map((s) => s.maxY),
      );
      expect(top).toBeCloseTo(b.floorM, 6);
      const ceiling = solids.find(
        (s) => hit([s], p.x, s.minY + 0.01, p.z) && s.minY > b.floorM + 2.4,
      );
      expect(ceiling).toBeDefined();
      expect(ceiling?.minY).toBeGreaterThan(b.floorM + 2.4);
      expect(ceiling?.minY).toBeLessThan(b.floorM + 3.9);
    });

    it('has a counter you can stand at, inside the walls', () => {
      const c = counterPoints(b);
      expect(c.length).toBeGreaterThan(0);
      for (const k of c) {
        expect(insideBuilding(b, k.x, k.z)).toBe(true);
        expect(hit(solids, k.x, eye, k.z), 'standing spot is clear').toBe(false);
      }
    });

    it('keeps the room warm in winter with a stove at its floor', () => {
      const stoves = stovePoints(b);
      expect(stoves.length).toBeGreaterThan(0);
      for (const st of stoves) {
        expect(insideBuilding(b, st.x, st.z)).toBe(true);
        expect(st.y).toBe(b.floorM);
      }
      // Stand at the bar, a few meters off the stove, with no roof credit: the stove heats you.
      const bar = counterPoints(b)[0];
      if (!bar) throw new Error('no counter');
      const at = { x: bar.x, y: b.floorM, z: bar.z };
      expect(heatedAt(at, { fires: [], stoves, indoors: false, inHideout: false })).toBe(true);
      // Outside in the street it doesn't reach.
      const street = localToZone(b, 0, -b.depthM / 2 - 12);
      expect(
        heatedAt(
          { x: street.x, y: b.floorM, z: street.z },
          { fires: [], stoves, indoors: false, inHideout: false },
        ),
      ).toBe(false);
    });

    it('keeps a clear lane from the door to the counter', () => {
      const door = b.interior?.doorOffsetM ?? 0;
      const c = b.interior?.counters[0];
      if (!c) throw new Error('no counter');
      for (let t = 0; t <= 1; t += 0.05) {
        const p = localToZone(
          b,
          door + (c.x - door) * t,
          -b.depthM / 2 - 2.5 + (c.z + b.depthM / 2 + 2.5) * t,
        );
        expect(hit(solids, p.x, eye, p.z), `lane at ${t.toFixed(2)}`).toBe(false);
      }
    });
  });

  describe('the burying ground', () => {
    const b = placed('cemetery', "St. Joseph's burying ground");
    const solids = buildingSolids(b);

    it('has a gate and low grave houses you can vault', () => {
      const gate = localToZone(b, 0, -b.depthM / 2);
      expect(hit(solids, gate.x, b.floorM + 0.5, gate.z)).toBe(false);
      const fence = localToZone(b, b.widthM / 4, -b.depthM / 2);
      expect(hit(solids, fence.x, b.floorM + 0.5, fence.z)).toBe(true);
      const graves = solids.filter((s) => s.across === 0.7);
      expect(graves.length).toBeGreaterThan(5);
      for (const g of graves) {
        expect(g.maxY - b.floorM).toBeLessThanOrEqual(1.2);
        expect(g.spot).toBe('vault');
      }
    });
  });
});
