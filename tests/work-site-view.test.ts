import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createWorkSiteView, pileOffsets } from '../src/render/onfoot/work-site-view';

describe('the carry markers', () => {
  it('lays a pile out two by two, then a second layer', () => {
    const o = pileOffsets(5);
    expect(new Set(o.slice(0, 4).map((p) => `${p.x}|${p.z}`)).size).toBe(4);
    expect(o[0]?.y).toBe(0);
    expect(o[4]?.y).toBeGreaterThan(0);
  });

  it('shows the crates left at each spot and hides itself when the carry ends', () => {
    const v = createWorkSiteView(new THREE.MeshBasicMaterial());
    v.update(undefined);
    expect(v.group.visible).toBe(false);
    v.update({
      good: 'good.salt',
      pickup: { x: 0, y: 0, z: 0, crates: 3 },
      stack: { x: 5, y: 0, z: 0, crates: 1 },
    });
    expect(v.group.visible).toBe(true);
    const crates = v.group.children.filter((c) => c.name === 'work-crate' && c.visible);
    expect(crates).toHaveLength(4);
    const rings = v.group.children.filter((c) => c.name.endsWith('-ring') && c.visible);
    expect(rings).toHaveLength(2);
    v.update({
      good: 'good.salt',
      pickup: { x: 0, y: 0, z: 0, crates: 0 },
      stack: { x: 5, y: 0, z: 0, crates: 4 },
    });
    expect(v.group.children.find((c) => c.name === 'work-pickup-ring')?.visible).toBe(false);
    v.dispose();
  });
});
