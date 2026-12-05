import type { Chart } from '../../core/coords';
import { nearestLeg } from './plotting';

/**
 * A controller's cursor on the chart (plan 13 §9, gamepad Phase 4). Pure: it moves a
 * screen-space cursor and acts on the course the way a click does, so the canvas and the
 * tests share it. The left stick moves the cursor, the right stick pans, LT and RT zoom
 * about the cursor; A plots or grabs and drops a waypoint, X deletes one, Y inserts one
 * into the nearest leg, B puts a grabbed one back.
 */

export const PICK_PX = 10;
export const SNAP_PX = 12;
/** Pad pick is more generous than a mouse: a stick is harder to land on a dot. */
export const PAD_PICK_PX = 16;
export const CURSOR_PX_S = 700;
export const PAN_PX_S = 900;
/** Zoom factor per second while LT or RT is held. */
export const ZOOM_PER_S = 2.2;

/** The part of ChartView this reads and drives. */
export interface ViewLike {
  readonly width: number;
  readonly height: number;
  toScreen(p: Chart): { x: number; y: number };
  toChart(x: number, y: number): Chart;
  zoomAt(x: number, y: number, factor: number): void;
  panBy(dxPx: number, dyPx: number): void;
}

export interface Cursor {
  x: number;
  y: number;
}

export interface PadSticks {
  lx: number;
  ly: number;
  rx: number;
  ry: number;
}

/** The waypoint nearest the screen point within `pickPx`, if any. */
export function pickWaypoint(
  view: Pick<ViewLike, 'toScreen'>,
  waypoints: readonly Chart[],
  x: number,
  y: number,
  pickPx = PICK_PX,
): number | undefined {
  let best: number | undefined;
  let bestD = pickPx;
  waypoints.forEach((p, i) => {
    const s = view.toScreen(p);
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  });
  return best;
}

/** The chart point under the screen point, snapped to a port within `snapPx`. */
export function snapToPort(
  view: Pick<ViewLike, 'toScreen' | 'toChart'>,
  ports: readonly { pos: Chart }[],
  x: number,
  y: number,
  snapPx = SNAP_PX,
): Chart {
  for (const port of ports) {
    const s = view.toScreen(port.pos);
    if (Math.hypot(s.x - x, s.y - y) < snapPx) return { ...port.pos };
  }
  return view.toChart(x, y);
}

/** A stick's tilt with a curve for fine control near the centre. */
function curve(v: number): number {
  return v * Math.abs(v);
}

/**
 * Moves the cursor for `dt` seconds, clamped to the canvas. Returns the push left over
 * at an edge, in pixels, so the caller can pan the chart under it.
 */
export function stepCursor(
  c: Cursor,
  stick: { x: number; y: number },
  dt: number,
  width: number,
  height: number,
): { dx: number; dy: number } {
  const wantX = c.x + curve(stick.x) * CURSOR_PX_S * dt;
  const wantY = c.y + curve(stick.y) * CURSOR_PX_S * dt;
  c.x = Math.min(Math.max(wantX, 0), width);
  c.y = Math.min(Math.max(wantY, 0), height);
  return { dx: wantX - c.x, dy: wantY - c.y };
}

/** The right stick pans, the edge overflow pans, and LT/RT zoom about the cursor. */
export function stepView(
  view: ViewLike,
  cursor: Cursor,
  sticks: Pick<PadSticks, 'rx' | 'ry'>,
  edge: { dx: number; dy: number },
  zoom: number,
  dt: number,
): void {
  // Panning moves the chart opposite to the push, as dragging the chart would.
  const px = -(sticks.rx * PAN_PX_S * dt) - edge.dx;
  const py = -(sticks.ry * PAN_PX_S * dt) - edge.dy;
  if (px !== 0 || py !== 0) view.panBy(px, py);
  if (zoom !== 0) view.zoomAt(cursor.x, cursor.y, ZOOM_PER_S ** (zoom * dt));
}

/** The plotting state for a pad: the cursor and the waypoint it has hold of. */
export class PadPlotter {
  readonly cursor: Cursor = { x: 0, y: 0 };
  grabbed: number | undefined;
  private grabbedFrom: Chart | undefined;

  constructor(
    private readonly view: ViewLike,
    private readonly waypoints: () => Chart[],
    private readonly ports: () => readonly { pos: Chart }[],
    private readonly origin: () => Chart,
  ) {}

  centre(): void {
    this.cursor.x = this.view.width / 2;
    this.cursor.y = this.view.height / 2;
    this.grabbed = undefined;
    this.grabbedFrom = undefined;
  }

  private under(): number | undefined {
    return pickWaypoint(this.view, this.waypoints(), this.cursor.x, this.cursor.y, PAD_PICK_PX);
  }

  private snapped(): Chart {
    return snapToPort(this.view, this.ports(), this.cursor.x, this.cursor.y);
  }

  /** The waypoint to highlight: the one held, or the one under the cursor. */
  hover(): number | undefined {
    return this.grabbed ?? this.under();
  }

  /** Whether the cursor sits on a port, which a waypoint would snap to. */
  onPort(): boolean {
    const p = this.snapped();
    return this.ports().some((port) => port.pos.x === p.x && port.pos.y === p.y);
  }

  /** A: drop what is held, else grab the waypoint under the cursor, else plot one. */
  a(): boolean {
    if (this.grabbed !== undefined) {
      this.grabbed = undefined;
      this.grabbedFrom = undefined;
      return true;
    }
    const hit = this.under();
    if (hit !== undefined) {
      this.grabbed = hit;
      this.grabbedFrom = { ...(this.waypoints()[hit] as Chart) };
      return false;
    }
    this.waypoints().push(this.snapped());
    return true;
  }

  /** X: delete the waypoint under the cursor (or the held one). */
  x(): boolean {
    const hit = this.grabbed ?? this.under();
    if (hit === undefined) return false;
    this.waypoints().splice(hit, 1);
    this.grabbed = undefined;
    this.grabbedFrom = undefined;
    return true;
  }

  /** Y: insert a waypoint into the nearest leg, like a shift-click. */
  y(): boolean {
    const list = this.waypoints();
    const p = this.snapped();
    if (list.length === 0) list.push(p);
    else list.splice(nearestLeg(this.origin(), list, p), 0, p);
    this.grabbed = undefined;
    return true;
  }

  /** B: put a held waypoint back where it was. False when nothing is held. */
  b(): boolean {
    if (this.grabbed === undefined) return false;
    const from = this.grabbedFrom;
    if (from) this.waypoints()[this.grabbed] = from;
    this.grabbed = undefined;
    this.grabbedFrom = undefined;
    return true;
  }

  /** After the cursor moves: a held waypoint follows it. True when the course changed. */
  follow(): boolean {
    if (this.grabbed === undefined) return false;
    this.waypoints()[this.grabbed] = this.snapped();
    return true;
  }
}
