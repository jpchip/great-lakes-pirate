/**
 * The funk's gulls (Old Grigg): where each one is as it circles you. Pure maths with no
 * three.js, so the orbits are easy to test. `createFunkGulls` draws them.
 */

export interface GullOrbit {
  /** Circle radius round you, m. */
  radius: number;
  /** Height over the water, m. */
  height: number;
  /** Angular speed, rad/s; the sign is the way round. */
  speed: number;
  phase: number;
  /** Wingbeats per second, roughly. */
  flap: number;
}

export interface GullPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** Lean into the turn, radians. */
  bank: number;
  /** Wing height scale: a beat, or a glide. */
  wing: number;
  /** 0 when not there, 3.4 when they are. */
  scale: number;
}

const fract = (x: number): number => x - Math.floor(x);

/** The same gull every time for the same index: a ring of 12-25 m, 6-14 m up. */
export function gullOrbit(i: number): GullOrbit {
  const h = fract(Math.sin(i * 12.9898 + 4.1) * 43758.5453);
  return {
    radius: 12 + h * 13,
    height: 6 + ((i * 5.3) % 8),
    speed: (i % 2 ? 1 : -1) * (0.25 + h * 0.2),
    phase: h * Math.PI * 2,
    flap: 2.6 + h * 1.6,
  };
}

/**
 * Where gull `o` is at time `t` (real seconds) with `presence01` 0..1: 0 is away, far out
 * and high up (arriving or leaving), 1 is circling you.
 */
export function gullPose(o: GullOrbit, t: number, presence01: number, out: GullPose): GullPose {
  const p = Math.min(Math.max(presence01, 0), 1);
  const a = o.phase + t * o.speed;
  const r = o.radius * (1 + 2 * (1 - p));
  out.x = Math.cos(a) * r;
  out.z = Math.sin(a) * r;
  out.y = o.height + 25 * (1 - p) + Math.sin(t * 0.3 + o.phase) * 1.2;
  // Facing along the circle.
  out.yaw = o.speed > 0 ? Math.PI - a : -a;
  out.bank = o.speed > 0 ? -0.3 : 0.3;
  const beat = Math.sin(t * o.flap + o.phase);
  const flapping = Math.sin(t * 0.4 + o.phase) > 0.2;
  out.wing = flapping ? 0.3 + beat * 1.2 : 0.55;
  out.scale = 3.4 * p;
  return out;
}

/** Eases a gull's presence toward 1 (there) or 0 (away): about three seconds either way. */
export function stepPresence(p: number, on: boolean, dt: number): number {
  const next = p + (on ? 1 : -1) * (dt / 3);
  return Math.min(Math.max(next, 0), 1);
}
