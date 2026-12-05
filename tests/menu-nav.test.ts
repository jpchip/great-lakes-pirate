import { describe, expect, it } from 'vitest';
import type { PadSnapshot } from '../src/core/gamepad';
import { PadNav, REPEAT_EVERY_MS, REPEAT_FIRST_MS } from '../src/ui/nav/pad-nav';
import {
  cycleIndex,
  nearestIndex,
  pickNeighbor,
  stepValue,
  type Rect,
} from '../src/ui/nav/spatial';

const box = (left: number, top: number, w = 100, h = 30): Rect => ({
  left,
  top,
  right: left + w,
  bottom: top + h,
});

function pad(buttons: number[] = [], axes: number[] = [0, 0, 0, 0]): PadSnapshot {
  return {
    id: 'test',
    mapping: 'standard',
    connected: true,
    buttons: Array.from({ length: 17 }, (_, i) => ({
      pressed: buttons.includes(i),
      value: buttons.includes(i) ? 1 : 0,
    })),
    axes,
  };
}

describe('pickNeighbor', () => {
  // Two columns of three buttons.
  const grid = [box(0, 0), box(0, 40), box(0, 80), box(200, 0), box(200, 40), box(200, 80)];

  it('moves along rows and columns', () => {
    expect(pickNeighbor(grid[0] as Rect, grid, 'down')).toBe(1);
    expect(pickNeighbor(grid[1] as Rect, grid, 'up')).toBe(0);
    expect(pickNeighbor(grid[1] as Rect, grid, 'right')).toBe(4);
    expect(pickNeighbor(grid[4] as Rect, grid, 'left')).toBe(1);
  });

  it('stays put (-1) when nothing lies that way', () => {
    expect(pickNeighbor(grid[0] as Rect, grid, 'up')).toBe(-1);
    expect(pickNeighbor(grid[2] as Rect, grid, 'down')).toBe(-1);
    expect(pickNeighbor(grid[3] as Rect, grid, 'right')).toBe(-1);
  });

  it('prefers the one in line over a nearer one off to the side', () => {
    const from = box(0, 0);
    const inLine = box(0, 100);
    const offside = box(160, 50);
    expect(pickNeighbor(from, [offside, inLine], 'down')).toBe(1);
  });

  it('handles ragged rows by taking the nearest on the next row', () => {
    const rows = [box(0, 0, 50), box(60, 0, 50), box(120, 0, 50), box(0, 40, 170)];
    expect(pickNeighbor(rows[2] as Rect, rows, 'down')).toBe(3);
    expect(pickNeighbor(rows[3] as Rect, rows, 'up')).toBe(0);
  });

  it('finds the nearest control to where focus was lost', () => {
    expect(nearestIndex(box(5, 45), grid)).toBe(1);
  });
});

describe('cycleIndex and stepValue', () => {
  it('wraps and skips disabled items', () => {
    expect(cycleIndex(3, 2, 1)).toBe(0);
    expect(cycleIndex(3, 0, -1)).toBe(2);
    expect(cycleIndex(4, 0, 1, (i) => i === 1)).toBe(2);
    expect(cycleIndex(3, 1, 1, () => true)).toBe(1);
    expect(cycleIndex(0, 0, 1)).toBe(0);
  });

  it('steps a slider on its grid and clamps', () => {
    expect(stepValue(0.5, 0, 1, 0.1, 1)).toBeCloseTo(0.6);
    expect(stepValue(1, 0, 1, 0.1, 1)).toBe(1);
    expect(stepValue(0, 0, 1, 0.1, -1)).toBe(0);
  });
});

describe('PadNav', () => {
  it('maps a press to a command once, not while held', () => {
    const nav = new PadNav();
    expect(nav.update([pad([0])], 0)).toEqual(['confirm']);
    expect(nav.update([pad([0])], 16)).toEqual([]);
    expect(nav.update([pad()], 32)).toEqual([]);
    expect(nav.update([pad([1])], 48)).toEqual(['back']);
  });

  it('does not treat a button held across activation as a new press', () => {
    const nav = new PadNav();
    // Tracking continues while the nav layer is inactive; the caller just ignores the result.
    nav.update([pad([1])], 0);
    expect(nav.update([pad([1])], 16)).toEqual([]);
  });

  it('repeats a held direction after a delay, then steadily', () => {
    const nav = new PadNav();
    expect(nav.update([pad([13])], 0)).toEqual(['down']);
    expect(nav.update([pad([13])], REPEAT_FIRST_MS - 1)).toEqual([]);
    expect(nav.update([pad([13])], REPEAT_FIRST_MS)).toEqual(['down']);
    expect(nav.update([pad([13])], REPEAT_FIRST_MS + REPEAT_EVERY_MS - 1)).toEqual([]);
    expect(nav.update([pad([13])], REPEAT_FIRST_MS + REPEAT_EVERY_MS)).toEqual(['down']);
  });

  it('never repeats confirm', () => {
    const nav = new PadNav();
    nav.update([pad([0])], 0);
    expect(nav.update([pad([0])], 2000)).toEqual([]);
  });

  it('reads the left stick as directions and bumpers as tabs', () => {
    const nav = new PadNav();
    expect(nav.update([pad([], [0, 0.9, 0, 0])], 0)).toEqual(['down']);
    nav.update([pad()], 10);
    expect(nav.update([pad([5, 6])], 20).sort()).toEqual(['subPrev', 'tabNext']);
  });

  it('gives nothing with no pad and forgets what was held', () => {
    const nav = new PadNav();
    nav.update([pad([0])], 0);
    expect(nav.update([], 10)).toEqual([]);
    expect(nav.update([pad([0])], 20)).toEqual(['confirm']);
  });
});
