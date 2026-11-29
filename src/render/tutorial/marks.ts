import * as THREE from 'three';

/**
 * The tutorial's marks (plan 13 §5.1): a red spar buoy with a pennant to sail for, and a
 * flag on a pole stuck in the ground to walk to. The one being steered for wears a pale
 * glow so it reads at a distance; the game passes where they are and which is current.
 */
export interface TutorialMarksView {
  readonly group: THREE.Group;
  sync(
    marks: readonly {
      id: string;
      kind: 'buoy' | 'flag';
      x: number;
      z: number;
      groundM: number;
      current: boolean;
    }[],
  ): void;
  /** Bobs the buoys and stirs the pennants (real seconds). */
  update(seconds: number): void;
  dispose(): void;
}

const RED = 0xb3261e;
const WHITE = 0xf1e9d8;

function glowTexture(): THREE.DataTexture {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const r = Math.hypot((i + 0.5) / size - 0.5, (j + 0.5) / size - 0.5) * 2;
      const k = (j * size + i) * 4;
      data[k] = 255;
      data[k + 1] = 236;
      data[k + 2] = 190;
      data[k + 3] = Math.round(Math.max(0, 1 - r) ** 2 * 200);
    }
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

export function createTutorialMarks(): TutorialMarksView {
  const group = new THREE.Group();
  group.name = 'tutorial-marks';
  const red = new THREE.MeshLambertMaterial({ color: RED });
  const white = new THREE.MeshLambertMaterial({ color: WHITE });
  const wood = new THREE.MeshLambertMaterial({ color: 0x5b4330 });
  const cloth = new THREE.MeshLambertMaterial({ color: RED, side: THREE.DoubleSide });
  const glowMap = glowTexture();

  // A can buoy: a red drum riding in the water with a white band, a spar and a pennant.
  const drumGeo = new THREE.CylinderGeometry(0.9, 1.1, 1.6, 12);
  const bandGeo = new THREE.CylinderGeometry(0.93, 0.93, 0.35, 12);
  const sparGeo = new THREE.CylinderGeometry(0.07, 0.09, 4.2, 6);
  sparGeo.translate(0, 2.1, 0);
  const poleGeo = new THREE.CylinderGeometry(0.05, 0.07, 3.2, 6);
  poleGeo.translate(0, 1.6, 0);
  const pennantGeo = new THREE.BufferGeometry();
  pennantGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([0, 0, 0, 0, -0.7, 0, 1.3, -0.35, 0], 3),
  );
  pennantGeo.computeVertexNormals();

  interface Made {
    root: THREE.Group;
    bob: THREE.Group;
    pennant: THREE.Mesh;
    glow: THREE.Sprite;
    kind: 'buoy' | 'flag';
    seed: number;
  }
  const made = new Map<string, Made>();

  const make = (id: string, kind: 'buoy' | 'flag'): Made => {
    const root = new THREE.Group();
    root.name = `tutorial-mark-${id}`;
    const bob = new THREE.Group();
    root.add(bob);
    const pennant = new THREE.Mesh(pennantGeo, cloth);
    if (kind === 'buoy') {
      const drum = new THREE.Mesh(drumGeo, red);
      drum.position.y = 0.4;
      const band = new THREE.Mesh(bandGeo, white);
      band.position.y = 0.5;
      const spar = new THREE.Mesh(sparGeo, wood);
      spar.position.y = 1.1;
      pennant.position.set(0.05, 5.2, 0);
      bob.add(drum, band, spar, pennant);
    } else {
      const pole = new THREE.Mesh(poleGeo, wood);
      pennant.position.set(0.04, 3.15, 0);
      bob.add(pole, pennant);
    }
    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowMap,
        depthWrite: false,
        transparent: true,
        fog: false,
        toneMapped: false,
      }),
    );
    glow.scale.setScalar(kind === 'buoy' ? 9 : 5);
    glow.position.y = kind === 'buoy' ? 3 : 2;
    glow.renderOrder = 3;
    bob.add(glow);
    group.add(root);
    let seed = 0;
    for (const ch of id) seed = (seed * 31 + ch.charCodeAt(0)) % 997;
    return { root, bob, pennant, glow, kind, seed };
  };

  return {
    group,
    sync(marks) {
      const keep = new Set<string>();
      for (const m of marks) {
        keep.add(m.id);
        let v = made.get(m.id);
        if (!v || v.kind !== m.kind) {
          if (v) group.remove(v.root);
          v = make(m.id, m.kind);
          made.set(m.id, v);
        }
        v.root.position.set(m.x, m.kind === 'buoy' ? 0 : m.groundM, m.z);
        v.glow.visible = m.current;
      }
      for (const [id, v] of made) {
        if (keep.has(id)) continue;
        group.remove(v.root);
        made.delete(id);
      }
    },
    update(seconds) {
      for (const v of made.values()) {
        const t = seconds + v.seed;
        if (v.kind === 'buoy') {
          v.bob.position.y = Math.sin(t * 1.3) * 0.18;
          v.bob.rotation.x = Math.sin(t * 0.9) * 0.06;
          v.bob.rotation.z = Math.cos(t * 1.1) * 0.06;
        }
        v.pennant.rotation.y = Math.sin(t * 2.3) * 0.35;
        const mat = v.glow.material;
        mat.opacity = 0.65 + Math.sin(t * 3) * 0.25;
      }
    },
    dispose() {
      for (const g of [drumGeo, bandGeo, sparGeo, poleGeo, pennantGeo]) g.dispose();
      for (const m of [red, white, wood, cloth]) m.dispose();
      glowMap.dispose();
      for (const v of made.values()) v.glow.material.dispose();
    },
  };
}
