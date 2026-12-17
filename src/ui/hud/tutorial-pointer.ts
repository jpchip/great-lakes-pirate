import type { Projected, Viewport } from './stealth-model';

/**
 * The tutorial's "this way" pointer: where the mark being steered for lies on screen. In
 * view it hangs a label over the mark; out of view it pins an arrow to the screen's edge
 * pointing the way to turn.
 */
export interface TutorialPointerView {
  x: number;
  y: number;
  onScreen: boolean;
  /** Radians clockwise from screen-up (the arrow's rotation). */
  angle: number;
  distanceM: number;
  label: string;
}

export interface PointerMark {
  x: number;
  z: number;
  /** Height of the mark's top, meters. */
  topY: number;
  label: string;
}

const EDGE_PX = 70;
const TOP_CLEAR_PX = 90;
const BOTTOM_CLEAR_PX = 140;
/** Within this the mark is on top of you; the pointer's gone. */
export const ARRIVE_M = 12;

const capital = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** Radians to (-π, π]. */
const wrap = (a: number): number => {
  let r = a % (2 * Math.PI);
  if (r > Math.PI) r -= 2 * Math.PI;
  if (r <= -Math.PI) r += 2 * Math.PI;
  return r;
};

export function tutorialPointer(
  mark: PointerMark,
  from: { x: number; z: number },
  project: ((q: { x: number; y: number; z: number }) => Projected) | undefined,
  vp: Viewport,
  /** Heading, radians clockwise from north: used when there's no camera to project with. */
  heading = 0,
  arriveM = ARRIVE_M,
): TutorialPointerView | undefined {
  const distanceM = Math.hypot(mark.x - from.x, mark.z - from.z);
  if (distanceM <= arriveM) return undefined;
  const label = `${capital(mark.label)} · ${Math.round(distanceM)} m`;
  const cx = vp.width / 2;
  const cy = vp.height / 2;
  let dx: number;
  let dy: number;
  let inside = false;
  let x = cx;
  let y = cy;
  if (project) {
    const p = project({ x: mark.x, y: mark.topY, z: mark.z });
    inside =
      !p.behind &&
      p.x >= EDGE_PX &&
      p.x <= vp.width - EDGE_PX &&
      p.y >= TOP_CLEAR_PX &&
      p.y <= vp.height - BOTTOM_CLEAR_PX;
    x = p.x;
    y = p.y;
    dx = p.x - cx;
    dy = p.y - cy;
    if (p.behind) {
      // Behind the camera the projection mirrors: flip it.
      dx = -dx;
      dy = Math.abs(dy) + vp.height;
    }
  } else {
    const rel = wrap(Math.atan2(mark.x - from.x, -(mark.z - from.z)) - heading);
    dx = Math.sin(rel);
    dy = -Math.cos(rel);
  }
  const angle = Math.atan2(dx, -dy);
  if (!inside) {
    const sx = (cx - EDGE_PX) / Math.max(1e-6, Math.abs(dx));
    const sy = (cy - TOP_CLEAR_PX) / Math.max(1e-6, Math.abs(dy));
    const s = Math.min(sx, sy);
    x = cx + dx * s;
    y = Math.min(cy + dy * s, vp.height - BOTTOM_CLEAR_PX);
  }
  return { x, y, onScreen: inside, angle, distanceM, label };
}
