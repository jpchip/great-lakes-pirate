import * as THREE from 'three';
import { gullGeometry } from '../district/life';
import {
  gullOrbit,
  gullPose,
  stepPresence,
  type GullOrbit,
  type GullPose,
} from './funk-gull-orbit';

/**
 * The funk's gulls (Old Grigg): a few gulls circling you while you have the funk, by day and
 * by night. One instanced mesh of at most `max` three-triangle birds, and nothing drawn at
 * all (the mesh hidden, no per-frame work) when you haven't the funk.
 */

export interface FunkGullsView {
  readonly mesh: THREE.InstancedMesh;
  /** How many gulls should be circling now; 0 or absent for none. */
  source: (() => number) | undefined;
  /**
   * Call each frame: `t` real seconds, `center` what they circle (zone meters), `night01`
   * 0 by day to 1 in the dark, `hidden` indoors.
   */
  update(
    t: number,
    dt: number,
    center: { x: number; y: number; z: number },
    night01: number,
    hidden: boolean,
  ): void;
  dispose(): void;
}

const DAY = new THREE.Color(0xe9e7e0);
/** Pale and cool, so they still read against a dark sky. */
const MOON = new THREE.Color(0x9aa4b4);

export function createFunkGulls(max = 8): FunkGullsView {
  const geo = gullGeometry();
  const mat = new THREE.MeshBasicMaterial({ color: DAY.getHex(), side: THREE.DoubleSide });
  const mesh = new THREE.InstancedMesh(geo, mat, max);
  mesh.name = 'funk-gulls';
  mesh.frustumCulled = false;
  mesh.count = max;
  mesh.visible = false;

  const orbits: GullOrbit[] = Array.from({ length: max }, (_, i) => gullOrbit(i));
  const presence = new Float32Array(max);
  const pose: GullPose = { x: 0, y: 0, z: 0, yaw: 0, bank: 0, wing: 1, scale: 0 };
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const pos = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  const eased = { x: 0, y: 0, z: 0, set: false };

  const view: FunkGullsView = {
    mesh,
    source: undefined,
    update(t, dt, center, night01, hidden) {
      const want = Math.min(max, Math.max(0, Math.round(view.source?.() ?? 0)));
      let any = false;
      for (let i = 0; i < max; i++) {
        presence[i] = stepPresence(presence[i] ?? 0, i < want && !hidden, dt);
        if ((presence[i] ?? 0) > 0) any = true;
      }
      mesh.visible = any;
      if (!any) {
        eased.set = false;
        return;
      }
      // Ease the centre so going over the side or coming aboard doesn't make them jump.
      if (!eased.set) {
        eased.x = center.x;
        eased.y = center.y;
        eased.z = center.z;
        eased.set = true;
      } else {
        const k = Math.min(1, dt * 1.5);
        eased.x += (center.x - eased.x) * k;
        eased.y += (center.y - eased.y) * k;
        eased.z += (center.z - eased.z) * k;
      }
      mat.color.copy(DAY).lerp(MOON, night01);
      for (let i = 0; i < max; i++) {
        const p = presence[i] ?? 0;
        const o = orbits[i];
        if (p <= 0 || !o) {
          mesh.setMatrixAt(i, zero);
          continue;
        }
        gullPose(o, t, p, pose);
        pos.set(eased.x + pose.x, eased.y + pose.y, eased.z + pose.z);
        euler.set(0, pose.yaw, pose.bank);
        q.setFromEuler(euler);
        scale.set(pose.scale, pose.scale * pose.wing, pose.scale);
        mesh.setMatrixAt(i, m.compose(pos, q, scale));
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      mesh.dispose();
    },
  };
  return view;
}
