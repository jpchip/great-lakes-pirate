import { describe, expect, it } from 'vitest';
import {
  gullOrbit,
  gullPose,
  stepPresence,
  type GullPose,
} from '../src/render/ships/funk-gull-orbit';

const fresh = (): GullPose => ({ x: 0, y: 0, z: 0, yaw: 0, bank: 0, wing: 1, scale: 0 });

describe("the funk's gulls", () => {
  it('give the same gull for the same index, in a ring 12-25 m out and 6-14 m up', () => {
    for (let i = 0; i < 8; i++) {
      const o = gullOrbit(i);
      expect(gullOrbit(i)).toEqual(o);
      expect(o.radius).toBeGreaterThanOrEqual(12);
      expect(o.radius).toBeLessThanOrEqual(25);
      expect(o.height).toBeGreaterThanOrEqual(6);
      expect(o.height).toBeLessThanOrEqual(14);
    }
  });

  it('alternate the way round', () => {
    expect(Math.sign(gullOrbit(0).speed)).toBe(-Math.sign(gullOrbit(1).speed));
  });

  it('circle at their radius, near their height, when fully there', () => {
    const o = gullOrbit(3);
    for (const t of [0, 7.5, 31]) {
      const p = gullPose(o, t, 1, fresh());
      expect(Math.hypot(p.x, p.z)).toBeCloseTo(o.radius, 5);
      expect(Math.abs(p.y - o.height)).toBeLessThanOrEqual(1.2 + 1e-9);
      expect(p.scale).toBeCloseTo(3.4);
    }
  });

  it('are far out, high up and unseen when away', () => {
    const o = gullOrbit(3);
    const p = gullPose(o, 5, 0, fresh());
    expect(p.scale).toBe(0);
    expect(Math.hypot(p.x, p.z)).toBeCloseTo(o.radius * 3, 5);
    expect(p.y).toBeGreaterThan(o.height + 20);
  });

  it('flap in a few beats and glide in between', () => {
    const o = gullOrbit(2);
    const wings = new Set<number>();
    for (let t = 0; t < 40; t += 0.1) wings.add(Math.round(gullPose(o, t, 1, fresh()).wing * 100));
    expect(wings.has(55)).toBe(true);
    expect(wings.size).toBeGreaterThan(5);
  });

  it('arrive and leave over about three seconds', () => {
    let p = 0;
    for (let i = 0; i < 30; i++) p = stepPresence(p, true, 0.1);
    expect(p).toBeCloseTo(1, 5);
    expect(stepPresence(0, true, 1)).toBeCloseTo(1 / 3, 5);
    for (let i = 0; i < 31; i++) p = stepPresence(p, false, 0.1);
    expect(p).toBe(0);
  });
});
