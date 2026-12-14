import { describe, expect, it } from 'vitest';
import { dredgeBerths, BERTH_DREDGE_DEPTH_M } from '../src/sim/terrain/edits';
import { GridField } from '../src/sim/terrain/grid-field';
import { mooringBerths } from '../src/sim/sailing/hazards';
import type { Dock } from '../src/sim/terrain/test-bay';

describe('dredgeBerths', () => {
  // 4 m cells over 400 m: land at x < 100, water shoaling from 8 m at x = 400 to 1 m at x = 100.
  const make = (): GridField => {
    const w = 101;
    const v = new Float32Array(w * w);
    for (let j = 0; j < w; j++)
      for (let i = 0; i < w; i++) v[j * w + i] = i * 4 < 100 ? 2 : -(1 + ((i * 4 - 100) / 300) * 7);
    return new GridField(0, 0, 4, w, w, v);
  };
  const dock: Dock = {
    id: 'd',
    name: 'd',
    root: { x: 100, z: 200 },
    bearing: Math.PI / 2,
    lengthM: 80,
    widthM: 6,
    deckM: 1.6,
  };

  it('deepens the water at the berths and leaves land alone', () => {
    const field = make();
    const berths = mooringBerths([dock]);
    const land = Array.from(field.values).filter((v) => v > 0).length;
    expect(dredgeBerths(field, berths)).toBeGreaterThan(0);
    expect(Array.from(field.values).filter((v) => v > 0)).toHaveLength(land);
    for (const b of berths) {
      for (const a of [-9, 0, 9]) {
        const x = b.pose.x + a; // the pier runs east
        const h = field.values[Math.round(b.pose.z / 4) * 101 + Math.round(x / 4)] as number;
        expect(h).toBeLessThanOrEqual(-BERTH_DREDGE_DEPTH_M + 0.01);
      }
    }
  });
});
