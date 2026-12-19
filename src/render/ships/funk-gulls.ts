import * as THREE from 'three';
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

/**
 * A gull seen from above, head toward -z: a spindle body with a head and a fan tail, and
 * wings that reach out to an elbow, then sweep back to a dark point, lifted toward the tip
 * so the flap scale (on y) bends them. Vertex colours: white, with dark wingtips.
 */
export function funkGullGeometry(): THREE.BufferGeometry {
  const pos: number[] = [];
  const col: number[] = [];
  const WHITE = [1, 1, 1];
  const TIP = [0.2, 0.22, 0.26];
  const tri = (
    a: readonly number[],
    b: readonly number[],
    c: readonly number[],
    colors: readonly (readonly number[])[] = [WHITE, WHITE, WHITE],
  ): void => {
    pos.push(...a, ...b, ...c);
    for (const k of colors) col.push(...k);
  };
  // Body, head and tail.
  const nose = [0, 0.02, -0.34];
  const neckL = [-0.045, 0.01, -0.2];
  const neckR = [0.045, 0.01, -0.2];
  const shL = [-0.075, 0, -0.04];
  const shR = [0.075, 0, -0.04];
  const hipL = [-0.05, 0, 0.14];
  const hipR = [0.05, 0, 0.14];
  const tailTip = [0, 0, 0.34];
  tri(nose, neckL, neckR);
  tri(neckL, shL, neckR);
  tri(neckR, shL, shR);
  tri(shL, hipL, shR);
  tri(shR, hipL, hipR);
  tri(hipL, tailTip, hipR);
  // Wings, right then left (mirrored in x): an arm out and a little forward to the elbow,
  // then a long narrow hand swept back to a dark point, the whole wing lifting toward the tip.
  const MID = [0.62, 0.64, 0.68];
  for (const sx of [1, -1]) {
    const w = (x: number, y: number, z: number): number[] => [x * sx, y, z];
    const rootF = w(0.07, 0.01, -0.1);
    const rootB = w(0.07, 0.0, 0.08);
    const elbowF = w(0.4, 0.08, -0.15);
    const elbowB = w(0.37, 0.07, 0.07);
    const tipEnd = w(1.0, 0.26, 0.3);
    tri(rootF, elbowF, rootB);
    tri(rootB, elbowF, elbowB);
    // The hand: white at the elbow, going dark to the point.
    tri(elbowF, tipEnd, elbowB, [WHITE, TIP, WHITE]);
    tri(elbowF, w(0.62, 0.14, -0.1), tipEnd, [WHITE, MID, TIP]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

const DAY = new THREE.Color(0xe9e7e0);
/** Pale and cool, so they still read against a dark sky. */
const MOON = new THREE.Color(0x9aa4b4);

export function createFunkGulls(max = 8): FunkGullsView {
  const geo = funkGullGeometry();
  const mat = new THREE.MeshBasicMaterial({
    color: DAY.getHex(),
    vertexColors: true,
    side: THREE.DoubleSide,
  });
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
