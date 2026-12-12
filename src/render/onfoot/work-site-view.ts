import * as THREE from 'three';
import { CARRIED_CRATE } from '../characters/accessories';
import { crateTint, droppedCrateGeometry } from './crate-mesh';

/** The foreman's carry, drawn: the crates left at the pickup and the stack, each in a chalk ring. */
export interface WorkSiteFrame {
  good: string;
  pickup: { x: number; y: number; z: number; crates: number };
  stack: { x: number; y: number; z: number; crates: number };
}

const PILE_MAX = 4;

/** Where the n-th crate of a pile sits: two by two, then a second layer. */
export function pileOffsets(n: number): { x: number; y: number; z: number }[] {
  const dx = CARRIED_CRATE.w + 0.05;
  const dz = CARRIED_CRATE.d + 0.05;
  const out: { x: number; y: number; z: number }[] = [];
  for (let i = 0; i < n; i++) {
    const layer = Math.floor(i / 4);
    const k = i % 4;
    out.push({
      x: ((k % 2) - 0.5) * dx,
      y: layer * CARRIED_CRATE.h,
      z: (Math.floor(k / 2) - 0.5) * dz,
    });
  }
  return out;
}

export interface WorkSiteView {
  group: THREE.Group;
  update(frame: WorkSiteFrame | undefined): void;
  dispose(): void;
}

export function createWorkSiteView(material: THREE.Material): WorkSiteView {
  const group = new THREE.Group();
  group.name = 'work-site';
  group.visible = false;
  const ringGeo = new THREE.RingGeometry(0.8, 0.92, 32).rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xe8e2d0,
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
  });
  const mkRing = (name: string): THREE.Mesh => {
    const r = new THREE.Mesh(ringGeo, ringMat);
    r.name = name;
    r.visible = false;
    group.add(r);
    return r;
  };
  const pickupRing = mkRing('work-pickup-ring');
  const stackRing = mkRing('work-stack-ring');
  const crates: THREE.Mesh[] = [];
  for (let i = 0; i < PILE_MAX * 2; i++) {
    const m = new THREE.Mesh(undefined, material);
    m.name = 'work-crate';
    m.visible = false;
    group.add(m);
    crates.push(m);
  }
  const geos = new Map<number, THREE.BufferGeometry>();
  const pile = (
    from: number,
    at: { x: number; y: number; z: number },
    n: number,
    geo: THREE.BufferGeometry,
  ): void => {
    const offs = pileOffsets(Math.min(n, PILE_MAX));
    for (let i = 0; i < PILE_MAX; i++) {
      const m = crates[from + i];
      if (!m) continue;
      const o = offs[i];
      m.visible = !!o;
      if (!o) continue;
      m.geometry = geo;
      m.position.set(at.x + o.x, at.y + o.y, at.z + o.z);
    }
  };
  return {
    group,
    update(frame) {
      group.visible = !!frame;
      if (!frame) return;
      const tint = crateTint(frame.good);
      let geo = geos.get(tint);
      if (!geo) geos.set(tint, (geo = droppedCrateGeometry(tint)));
      pickupRing.visible = frame.pickup.crates > 0;
      pickupRing.position.set(frame.pickup.x, frame.pickup.y + 0.03, frame.pickup.z);
      stackRing.visible = true;
      stackRing.position.set(frame.stack.x, frame.stack.y + 0.03, frame.stack.z);
      pile(0, frame.pickup, frame.pickup.crates, geo);
      pile(PILE_MAX, frame.stack, frame.stack.crates, geo);
    },
    dispose() {
      ringGeo.dispose();
      ringMat.dispose();
      for (const g of geos.values()) g.dispose();
    },
  };
}
