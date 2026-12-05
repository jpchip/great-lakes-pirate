import type { Surface } from '../../data/schemas/districts';
import { kitPiece } from './district/kit';
import type { PlacedBuilding } from './harbors';
import { hash01 } from './terrain/vegetation';

/**
 * A harbor building as solids (La Pointe 1900): pure, so the renderer draws the same
 * walls the controller bumps into. An ordinary building is one block to its roof ridge, as
 * it always was. One with an `interior` is hollow: a floor, four walls with a door gap, a
 * ceiling you can roof-check against, and its furniture. A cemetery is a fence with a gate
 * and low grave houses.
 *
 * Solids are boxes in zone meters: centre, bearing of their depth axis (radians clockwise
 * from north), their size across and along it, and their foot and top in meters.
 */

export interface HarborSolid {
  x: number;
  z: number;
  bearing: number;
  across: number;
  along: number;
  minY: number;
  maxY: number;
  surface?: Surface;
  spot?: 'vault' | 'climb';
  blocksSight?: boolean;
}

const WALL_M = 0.25;
const LINTEL_M = 2.2;
/** How far above the ceiling the upper storey and roof reach, to the ridge, plus the old slack. */
const ROOF_SLACK_M = 3;
const FENCE_M = 1.1;
const GATE_M = 2.2;
const GRAVE = { w: 0.7, d: 1.8, h: 0.9 } as const;

/** A point in a building's own frame (x right of its front door, z back) in zone meters. */
export function localToZone(b: PlacedBuilding, lx: number, lz: number): { x: number; z: number } {
  const c = Math.cos(b.facing);
  const s = Math.sin(b.facing);
  return { x: b.x + lx * c - lz * s, z: b.z + lx * s + lz * c };
}

/** A point in zone meters in a building's own frame. */
export function zoneToLocal(b: PlacedBuilding, x: number, z: number): { x: number; z: number } {
  const dx = x - b.x;
  const dz = z - b.z;
  const c = Math.cos(b.facing);
  const s = Math.sin(b.facing);
  return { x: dx * c + dz * s, z: -dx * s + dz * c };
}

/** Whether a point on the ground plan is within a building's walls. */
export function insideBuilding(b: PlacedBuilding, x: number, z: number): boolean {
  const l = zoneToLocal(b, x, z);
  return Math.abs(l.x) < b.widthM / 2 - WALL_M && Math.abs(l.z) < b.depthM / 2 - WALL_M;
}

/** Counters in zone meters. */
export function counterPoints(
  b: PlacedBuilding,
): { x: number; z: number; opens: 'saloon' | 'market'; text: string; title: string }[] {
  return (b.interior?.counters ?? []).map((c) => ({ ...localToZone(b, c.x, c.z), ...pick(c) }));
}

function pick(c: { opens: 'saloon' | 'market'; text: string; title: string }) {
  return { opens: c.opens, text: c.text, title: c.title };
}

/** The stoves standing in an enterable building, zone meters at its floor: they warm the room. */
export function stovePoints(b: PlacedBuilding): { x: number; y: number; z: number }[] {
  return (b.interior?.furniture ?? [])
    .filter((f) => f.kit === 'kit.stove')
    .map((f) => ({ ...localToZone(b, f.x, f.z), y: b.floorM }));
}

export function buildingSolids(b: PlacedBuilding): HarborSolid[] {
  if (b.kind === 'cemetery') return cemeterySolids(b);
  if (!b.interior) return [blockSolid(b)];
  return interiorSolids(b);
}

/** The whole building as one block to its roof ridge. */
function blockSolid(b: PlacedBuilding): HarborSolid {
  return {
    x: b.x,
    z: b.z,
    bearing: b.facing,
    across: b.widthM,
    along: b.depthM,
    minY: b.footM,
    maxY: b.floorM + b.heightM + ROOF_SLACK_M,
  };
}

/** A box in the building's local frame, as a solid. */
function local(
  b: PlacedBuilding,
  cx: number,
  cz: number,
  across: number,
  along: number,
  minY: number,
  maxY: number,
  extra: Partial<HarborSolid> = {},
  yaw = 0,
): HarborSolid {
  const at = localToZone(b, cx, cz);
  return { ...at, bearing: b.facing + yaw, across, along, minY, maxY, ...extra };
}

function interiorSolids(b: PlacedBuilding): HarborSolid[] {
  const it = b.interior;
  if (!it) return [blockSolid(b)];
  const { widthM: w, depthM: d } = b;
  const floor = b.floorM;
  const ceil = floor + it.ceilingM;
  const out: HarborSolid[] = [];
  // The floor: planks from the lowest ground up to the sill.
  out.push(local(b, 0, 0, w, d, b.footM - 1, floor, { surface: 'wood' }));
  // Back and side walls.
  out.push(local(b, 0, d / 2 - WALL_M / 2, w, WALL_M, floor, ceil));
  out.push(local(b, -w / 2 + WALL_M / 2, 0, WALL_M, d, floor, ceil));
  out.push(local(b, w / 2 - WALL_M / 2, 0, WALL_M, d, floor, ceil));
  // The front wall, in two with the door between, and a lintel over it.
  const half = it.doorWidthM / 2;
  const left = -w / 2;
  const doorL = it.doorOffsetM - half;
  const doorR = it.doorOffsetM + half;
  const right = w / 2;
  const z = -d / 2 + WALL_M / 2;
  out.push(local(b, (left + doorL) / 2, z, doorL - left, WALL_M, floor, ceil));
  out.push(local(b, (doorR + right) / 2, z, right - doorR, WALL_M, floor, ceil));
  out.push(
    local(b, it.doorOffsetM, z, it.doorWidthM, WALL_M, floor + LINTEL_M, ceil, {
      blocksSight: true,
    }),
  );
  // The upper storey and roof: its underside is the ceiling, which reads as "indoors".
  out.push(local(b, 0, 0, w, d, ceil, floor + b.heightM + ROOF_SLACK_M));
  // A porch at the door, and a step below it, so a slope never makes the sill a climb.
  out.push(
    local(
      b,
      it.doorOffsetM,
      -d / 2 - 0.7,
      Math.max(it.doorWidthM + 1, 2.4),
      1.4,
      b.footM - 1,
      floor,
      {
        surface: 'wood',
      },
    ),
  );
  out.push(
    local(
      b,
      it.doorOffsetM,
      -d / 2 - 1.8,
      Math.max(it.doorWidthM + 1, 2.4),
      0.8,
      b.footM - 1,
      (floor + b.footM) / 2,
      { surface: 'wood' },
    ),
  );
  // Furniture.
  for (const f of it.furniture) {
    const piece = kitPiece(f.kit);
    const [pw, pd] = piece.sizeM;
    out.push(
      local(
        b,
        f.x,
        f.z,
        pw,
        pd,
        floor,
        floor + piece.heightM,
        { spot: 'vault', blocksSight: piece.blocksSight ?? true },
        (f.yawDeg * Math.PI) / 180,
      ),
    );
  }
  return out;
}

function cemeterySolids(b: PlacedBuilding): HarborSolid[] {
  const { widthM: w, depthM: d, floorM: floor } = b;
  const out: HarborSolid[] = [];
  const fence = (cx: number, cz: number, across: number, along: number) =>
    local(b, cx, cz, across, along, b.footM, floor + FENCE_M, {
      spot: 'vault',
      blocksSight: false,
    });
  // Back and sides, and the front with a gate in the middle.
  out.push(fence(0, d / 2, w, 0.1));
  out.push(fence(-w / 2, 0, 0.1, d));
  out.push(fence(w / 2, 0, 0.1, d));
  const seg = (w - GATE_M) / 2;
  out.push(fence(-(GATE_M / 2 + seg / 2), -d / 2, seg, 0.1));
  out.push(fence(GATE_M / 2 + seg / 2, -d / 2, seg, 0.1));
  // Grave houses in loose rows, clear of the gate's lane.
  const n = b.graves ?? 0;
  const rows = Math.max(1, Math.ceil(Math.sqrt(n / 2)));
  const perRow = Math.max(1, Math.ceil(n / rows));
  for (let k = 0; k < n; k++) {
    const r = Math.floor(k / perRow);
    const c = k % perRow;
    const gx = ((c + 0.5) / perRow - 0.5) * (w - 4) + (hash01(k, 7, 1) - 0.5) * 0.6;
    const gz = -d / 2 + 5 + (r / Math.max(1, rows - 1 || 1)) * (d - 8) * (rows > 1 ? 1 : 0.5);
    if (Math.abs(gx) < GATE_M / 2 + GRAVE.w && gz < -d / 2 + 6) continue;
    out.push(
      local(
        b,
        gx,
        gz + (hash01(k, 7, 2) - 0.5) * 0.6,
        GRAVE.w,
        GRAVE.d,
        b.footM,
        floor + GRAVE.h,
        { spot: 'vault', blocksSight: false },
        (hash01(k, 7, 3) - 0.5) * 0.12,
      ),
    );
  }
  return out;
}

/** The grave houses a cemetery draws: the solids between the fence and the ground. */
export function graveSolids(b: PlacedBuilding): HarborSolid[] {
  return cemeterySolids(b).filter((s) => s.across === GRAVE.w);
}
