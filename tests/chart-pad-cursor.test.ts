import { describe, expect, it } from 'vitest';
import {
  CURSOR_PX_S,
  PadPlotter,
  pickWaypoint,
  snapToPort,
  stepCursor,
  stepView,
  type ViewLike,
} from '../src/ui/chart/pad-cursor';
import type { Chart } from '../src/core/coords';

/** A 1000×800 view, one chart meter per pixel, chart (0,0) at the centre, y up. */
function fakeView() {
  const calls = { pan: [] as number[][], zoom: [] as number[][] };
  const view: ViewLike = {
    width: 1000,
    height: 800,
    toScreen: (p) => ({ x: 500 + p.x, y: 400 - p.y }),
    toChart: (x, y) => ({ x: x - 500, y: 400 - y }),
    zoomAt: (x, y, f) => void calls.zoom.push([x, y, f]),
    panBy: (dx, dy) => void calls.pan.push([dx, dy]),
  };
  return { view, calls };
}

function plotter(waypoints: Chart[] = [], ports: { pos: Chart }[] = []) {
  const { view } = fakeView();
  const p = new PadPlotter(
    view,
    () => waypoints,
    () => ports,
    () => ({ x: -400, y: 0 }),
  );
  p.centre();
  return { p, waypoints };
}

describe('cursor movement', () => {
  it('scales with time, curves the stick and clamps to the canvas', () => {
    const c = { x: 500, y: 400 };
    stepCursor(c, { x: 1, y: 0 }, 0.1, 1000, 800);
    expect(c.x).toBeCloseTo(500 + CURSOR_PX_S * 0.1);
    const half = { x: 500, y: 400 };
    stepCursor(half, { x: 0.5, y: 0 }, 0.1, 1000, 800);
    expect(half.x - 500).toBeCloseTo(CURSOR_PX_S * 0.1 * 0.25);
    const edge = { x: 995, y: 400 };
    const over = stepCursor(edge, { x: 1, y: 0 }, 0.1, 1000, 800);
    expect(edge.x).toBe(1000);
    expect(over.dx).toBeGreaterThan(0);
    expect(over.dy).toBe(0);
  });

  it('pans with the right stick and the edge push, zooms about the cursor', () => {
    const { view, calls } = fakeView();
    stepView(view, { x: 300, y: 200 }, { rx: 1, ry: 0 }, { dx: 5, dy: 0 }, 1, 0.1);
    expect(calls.pan[0]?.[0]).toBeLessThan(0);
    expect(calls.zoom[0]?.slice(0, 2)).toEqual([300, 200]);
    expect(calls.zoom[0]?.[2]).toBeGreaterThan(1);
    stepView(view, { x: 0, y: 0 }, { rx: 0, ry: 0 }, { dx: 0, dy: 0 }, -1, 0.1);
    expect(calls.zoom[1]?.[2]).toBeLessThan(1);
  });
});

describe('picking and snapping', () => {
  const { view } = fakeView();
  it('picks the nearest waypoint within range', () => {
    const wps = [
      { x: 100, y: 0 },
      { x: 105, y: 0 },
    ];
    expect(pickWaypoint(view, wps, 604, 400)).toBe(1);
    expect(pickWaypoint(view, wps, 800, 400)).toBeUndefined();
  });
  it('snaps to a port close by, else the plain chart point', () => {
    const ports = [{ pos: { x: 50, y: 50 } }];
    expect(snapToPort(view, ports, 545, 355)).toEqual({ x: 50, y: 50 });
    expect(snapToPort(view, ports, 600, 400)).toEqual({ x: 100, y: 0 });
  });
});

describe('PadPlotter', () => {
  it('A on open water plots a waypoint, snapped to a port', () => {
    const { p, waypoints } = plotter([], [{ pos: { x: 3, y: 0 } }]);
    p.cursor.x = 502;
    p.cursor.y = 400;
    expect(p.a()).toBe(true);
    expect(waypoints).toEqual([{ x: 3, y: 0 }]);
  });

  it('A grabs a waypoint, it follows the cursor, a second A drops it', () => {
    const { p, waypoints } = plotter([{ x: 100, y: 0 }]);
    p.cursor.x = 600;
    p.cursor.y = 400;
    expect(p.a()).toBe(false);
    expect(p.grabbed).toBe(0);
    p.cursor.x = 700;
    expect(p.follow()).toBe(true);
    expect(waypoints[0]).toEqual({ x: 200, y: 0 });
    expect(p.a()).toBe(true);
    expect(p.grabbed).toBeUndefined();
    expect(waypoints).toHaveLength(1);
  });

  it('B puts a held waypoint back; with nothing held it leaves undo to the caller', () => {
    const { p, waypoints } = plotter([{ x: 100, y: 0 }]);
    p.cursor.x = 600;
    p.cursor.y = 400;
    p.a();
    p.cursor.x = 800;
    p.follow();
    expect(p.b()).toBe(true);
    expect(waypoints[0]).toEqual({ x: 100, y: 0 });
    expect(p.b()).toBe(false);
  });

  it('X deletes the waypoint under the cursor and clears a grab', () => {
    const { p, waypoints } = plotter([
      { x: 100, y: 0 },
      { x: 300, y: 0 },
    ]);
    p.cursor.x = 600;
    p.cursor.y = 400;
    expect(p.x()).toBe(true);
    expect(waypoints).toEqual([{ x: 300, y: 0 }]);
    expect(p.x()).toBe(false);
  });

  it('Y inserts into the nearest leg, or pushes when there are none', () => {
    const { p, waypoints } = plotter([
      { x: 0, y: 0 },
      { x: 300, y: 300 },
    ]);
    p.cursor.x = 520;
    p.cursor.y = 400;
    p.y();
    expect(waypoints[1]).toEqual({ x: 20, y: 0 });
    expect(waypoints).toHaveLength(3);
    const empty = plotter();
    empty.p.y();
    expect(empty.waypoints).toHaveLength(1);
  });
});
