import { describe, expect, it } from 'vitest';
import { ARRIVE_M, tutorialPointer } from '../src/ui/hud/tutorial-pointer';

const vp = { width: 1280, height: 720 };
const mark = { x: 0, z: -500, topY: 4.5, label: 'the first buoy' };

describe('tutorialPointer', () => {
  it('is gone once you are on the mark', () => {
    expect(tutorialPointer(mark, { x: 0, z: -500 + ARRIVE_M }, undefined, vp)).toBeUndefined();
  });

  it('names the mark with its distance', () => {
    const v = tutorialPointer(mark, { x: 0, z: 0 }, undefined, vp);
    expect(v?.label).toBe('The first buoy · 500 m');
  });

  it('shows over the mark when it is in view', () => {
    const v = tutorialPointer(mark, { x: 0, z: 0 }, () => ({ x: 640, y: 300, behind: false }), vp);
    expect(v).toMatchObject({ onScreen: true, x: 640, y: 300 });
  });

  it('pins to the right edge when the mark is off to starboard', () => {
    const v = tutorialPointer(mark, { x: 0, z: 0 }, () => ({ x: 3000, y: 360, behind: false }), vp);
    expect(v?.onScreen).toBe(false);
    expect(v?.angle).toBeCloseTo(Math.PI / 2, 1);
    expect(v?.x).toBeGreaterThan(vp.width / 2);
  });

  it('without a camera points by bearing against heading', () => {
    // Mark due north, heading north: straight up.
    expect(tutorialPointer(mark, { x: 0, z: 0 }, undefined, vp, 0)?.angle).toBeCloseTo(0);
    // Heading west: the mark is to starboard.
    expect(
      tutorialPointer(mark, { x: 0, z: 0 }, undefined, vp, (3 * Math.PI) / 2)?.angle,
    ).toBeCloseTo(Math.PI / 2);
    // Heading south: behind.
    expect(
      Math.abs(tutorialPointer(mark, { x: 0, z: 0 }, undefined, vp, Math.PI)?.angle ?? 0),
    ).toBeCloseTo(Math.PI);
  });
});
