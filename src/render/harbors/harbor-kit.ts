import * as THREE from 'three';
import type { HarborLayout, PlacedBuilding, PlacedPier } from '../../sim/harbors';
import { kitPiece } from '../../sim/district/kit';
import { graveSolids } from '../../sim/harbor-solids';
import { PALETTE } from '../style/palette';
import { box, frustum, gable, merged, part, strut } from '../style/parts';

/**
 * The harbor kit (plan 03 §3.4, plan 14 §8; Phase 2 piece G, Phase 3 piece I): piers, the
 * ore docks, the canal piers and the waterfront and town buildings, all at 1:1, merged per
 * harbor into a body mesh and a lit-windows mesh. Plank piers stand on piles down to the
 * real seabed; an ore dock is a timber trestle with its pocket body and chutes, climbing to
 * the land on an approach; a canal pier is a timber crib to the bottom with a concrete cap
 * going on (the 1896–1902 rebuilding). Buildings are boxes with gable roofs, each kind with
 * its own touch: the sawmill's stack and sawdust burner, the church steeple, the store's
 * false front, the grain elevator's headhouse, and a whaleback on the shipyard's ways.
 */

/** House paints, 1900 small-town: white lead, cream, red ochre, weathered and gray-green. */
const PAINTS = [0xe2dccb, 0xd5c59c, 0x8e4a35, 0x8b857a, 0x7d8a78, 0xb59a5c] as const;
const ROOFS = [PALETTE.roofGray, 0x5a4636, 0x3a3a38] as const;
const DECK = 0x6b5643;
const PILE = 0x3d3229;
const ORE_TIMBER = 0x5b4636;
const ORE_STAIN = 0x7a3d2a;
const DARK_GLASS = 0x2a3036;
const CRIB = 0x5e554b;
const CONCRETE = 0xb3ad9f;
const COAL = 0x232224;
const ELEVATOR = 0x8d8578;
const ELEVATOR_ROOF = 0x5d564e;
const ELEV_TRIM = 0x766f63;
const WHALEBACK = 0x5a2e24;
const FOUNDATION = PALETTE.slopeRock;

export interface HarborParts {
  body: THREE.BufferGeometry;
  /** Windows lit at night (about half of them). */
  litWindows: THREE.BufferGeometry;
  triangles: number;
}

interface Sink {
  body: THREE.BufferGeometry[];
  lit: THREE.BufferGeometry[];
}

/** Moves parts built in a local frame (front toward -z) to the world. */
function toWorld(
  parts: THREE.BufferGeometry[],
  x: number,
  y: number,
  z: number,
  facing: number,
): void {
  for (const g of parts) g.rotateY(-facing).translate(x, y, z);
}

// --- Buildings ----------------------------------------------------------------------

/** Windows along one wall: `wall` is 'front' (z = -d/2) or 'back'. */
function windows(
  out: Sink,
  b: PlacedBuilding,
  w: number,
  d: number,
  rows: number[],
  spacing: number,
  salt: number,
  size: readonly [number, number] = [0.9, 1.3],
): void {
  const n = Math.max(1, Math.floor((w - 2) / spacing));
  const xs: number[] = [];
  for (let i = 0; i < n; i++) xs.push((i - (n - 1) / 2) * spacing);
  windowGrid(out, b, xs, rows, d, size, salt);
}

/** Windows at explicit x positions and heights on both long walls. */
function windowGrid(
  out: Sink,
  b: PlacedBuilding,
  xs: number[],
  rows: number[],
  d: number,
  size: readonly [number, number],
  salt: number,
): void {
  for (const wall of [-1, 1]) {
    for (const [r, y] of rows.entries()) {
      for (const [i, x] of xs.entries()) {
        const lit = hash(b.seed * 9973 + salt + wall * 31 + r * 7 + i) < 0.55;
        const g = box(
          size[0],
          size[1],
          0.12,
          x,
          y,
          wall * (d / 2 + 0.04),
          lit ? PALETTE.windowAmber : DARK_GLASS,
        );
        (lit ? out.lit : out.body).push(g);
      }
    }
  }
}

function hash(n: number): number {
  const s = Math.sin(n * 12.9898) * 43758.5453;
  return s - Math.floor(s);
}

function building(b: PlacedBuilding, out: Sink): void {
  const local: Sink = { body: [], lit: [] };
  const { widthM: w, depthM: d, heightM: h } = b;
  const paint = PAINTS[Math.floor(b.seed * PAINTS.length) % PAINTS.length] as number;
  const roof = ROOFS[Math.floor(b.seed * 7) % ROOFS.length] as number;
  const sink = local.body;
  // A foundation down to the lowest ground, so a house on a slope doesn't float.
  const drop = b.floorM - b.footM + 0.4;
  sink.push(box(w + 0.4, drop, d + 0.4, 0, -drop, 0, FOUNDATION));
  switch (b.kind) {
    case 'packingHouse': {
      sink.push(box(w, h, d, 0, 0, 0, 0xc9bfa6));
      sink.push(gable(d, w, h * 0.35, 0, h, 0, ROOFS[0]).rotateY(Math.PI / 2));
      // A cupola for the drying lofts.
      sink.push(box(2.4, 1.6, 2.4, 0, h + h * 0.35 - 0.4, 0, 0xc9bfa6));
      windows(local, b, w, d, [1.6, 4.4], 3.2, 1);
      break;
    }
    case 'cooperage':
    case 'warehouse':
    case 'fishShed': {
      const shed = b.kind === 'warehouse' ? 0x8b7a66 : b.kind === 'fishShed' ? 0x7d6f5f : 0x9a8468;
      sink.push(box(w, h, d, 0, 0, 0, shed));
      sink.push(gable(w, d, Math.min(3, d * 0.25), 0, h, 0, roof));
      if (b.kind === 'cooperage') sink.push(box(1, 3, 1, w * 0.3, h, d * 0.2, PALETTE.brick));
      windows(local, b, w, d, [1.6], 4, 2);
      break;
    }
    case 'sawmill': {
      sink.push(box(w, h, d, 0, 0, 0, 0x8a7258));
      sink.push(gable(w, d, 3, 0, h, 0, roof));
      // The boiler stack and the sawdust burner beside the mill.
      sink.push(frustum(0.7, 0.8, h + 12, 8, -w * 0.3, 0, d * 0.25, 0x3a3634));
      sink.push(frustum(2.2, 4.2, 9, 10, w / 2 + 6, 0, 0, 0x4a4542));
      sink.push(frustum(1.4, 2.2, 1.2, 10, w / 2 + 6, 9, 0, 0x2f2c2a));
      // A jack ladder up from the water for the logs.
      sink.push(
        strut(
          new THREE.Vector3(0, 0.5, -d / 2 - 14),
          new THREE.Vector3(0, h * 0.7, -d / 2),
          0.6,
          DECK,
        ),
      );
      windows(local, b, w, d, [2, 5], 4, 3);
      break;
    }
    case 'store': {
      sink.push(box(w, h, d, 0, 0, 0, paint));
      // The false front: a square facade taller than the roof.
      sink.push(box(w + 0.4, h + 2.2, 0.4, 0, 0, -d / 2 - 0.2, paint));
      sink.push(gable(d, w, 2.2, 0, h, 0, roof).rotateY(Math.PI / 2));
      sink.push(box(w + 0.8, 0.25, 2.4, 0, 3, -d / 2 - 1.2, roof));
      windows(local, b, w, d, [1.5, Math.max(4.2, h - 2.4)], 2.8, 4);
      break;
    }
    case 'depot': {
      sink.push(box(w, h, d, 0, 0, 0, 0x9a6b3e));
      // A low roof with deep eaves over the platform.
      sink.push(gable(d + 4, w + 5, 2.4, 0, h, 0, 0x4a3d33).rotateY(Math.PI / 2));
      windows(local, b, w, d, [1.6], 3, 5);
      break;
    }
    case 'church': {
      sink.push(box(w, h, d, 0, 0, 0, 0xe6e0d0));
      sink.push(gable(d, w, 4, 0, h, 0, roof).rotateY(Math.PI / 2));
      sink.push(box(3.2, h + 6, 3.2, 0, 0, -d / 2 - 1.2, 0xe6e0d0));
      sink.push(
        part(new THREE.ConeGeometry(2.6, 7, 4), roof)
          .rotateY(Math.PI / 4)
          .translate(0, h + 9.5, -d / 2 - 1.2),
      );
      windows(local, b, w, d, [3], 3.4, 6);
      break;
    }
    case 'elevator': {
      // A wooden grain elevator: a plinth, belt courses and pilasters and rows of small
      // windows to give the bin house its scale, a tall cupola (headhouse) along the ridge,
      // a marine leg with its boot reaching out to the grain boats, loading spouts on the
      // water face, and a rail siding with boxcars on the land side.
      const waterY = -b.floorM;
      sink.push(box(w, h, d, 0, 0, 0, ELEVATOR));
      sink.push(gable(w, d, 4, 0, h, 0, ELEVATOR_ROOF));
      sink.push(box(w + 0.6, 1.2, d + 0.6, 0, 0, 0, 0x6f675c));
      for (const y of [h * 0.33, h * 0.66, h - 0.4]) {
        sink.push(box(w + 0.3, 0.35, d + 0.3, 0, y, 0, ELEV_TRIM));
      }
      for (let k = -3; k <= 3; k++) {
        for (const side of [-1, 1]) {
          sink.push(box(0.5, h, 0.3, (k * w) / 6, 0, side * (d / 2 + 0.15), ELEV_TRIM));
        }
      }
      // Cupola.
      const hw = w * 0.36;
      const hd = d * 0.5;
      const hh = h * 0.45;
      const hy = h + 1.5;
      sink.push(box(hw, hh, hd, 0, hy, 0, ELEVATOR));
      sink.push(box(hw + 0.3, 0.3, hd + 0.3, 0, hy + hh * 0.5, 0, ELEV_TRIM));
      sink.push(gable(hw, hd, 3.5, 0, hy + hh, 0, ELEVATOR_ROOF));
      sink.push(box(2.4, 2.2, 2.4, 0, hy + hh + 2.4, 0, ELEVATOR));
      sink.push(gable(2.4, 2.4, 1.2, 0, hy + hh + 4.6, 0, ELEVATOR_ROOF));
      windows(
        local,
        b,
        hw,
        hd,
        [hy + hh * 0.22, hy + hh * 0.5 + 1, hy + hh * 0.78],
        2.6,
        8,
        [0.8, 1.1],
      );
      // Marine leg tower, its tilted leg and boot.
      const xL = -w * 0.22;
      const zL = -d / 2 - 1.9;
      const towerH = h + hh * 0.7;
      sink.push(box(3.4, towerH, 3.4, xL, 0, zL, 0x6f675c));
      sink.push(gable(3.8, 3.8, 1.6, xL, towerH, zL, ELEVATOR_ROOF));
      sink.push(box(3, 2.6, 3, xL, towerH - 3.2, zL - 2.6, 0x6f675c));
      sink.push(
        strut(
          new THREE.Vector3(xL, h * 0.35, zL - 1.7),
          new THREE.Vector3(xL, Math.min(waterY + 1.2, -0.5), -d / 2 - 11),
          0.9,
          0x5f584e,
        ),
      );
      sink.push(box(2, 1.6, 2, xL, Math.min(waterY + 0.4, -1.3), -d / 2 - 11, 0x4a443d));
      sink.push(box(2.2, h + hh * 0.4, 2.2, w * 0.3, 0, -d / 2 - 1.1, 0x6f675c));
      // Loading spouts on the water face.
      for (const x of [w * 0.02, w * 0.14, w * 0.26]) {
        sink.push(box(1.4, 1.2, 0.9, x, h * 0.62, -d / 2 - 0.45, ELEV_TRIM));
        sink.push(
          strut(
            new THREE.Vector3(x, h * 0.62, -d / 2 - 0.6),
            new THREE.Vector3(x, h * 0.62 - 7, -d / 2 - 6.5),
            0.35,
            0x4a443d,
          ),
        );
      }
      // Rail siding and boxcars inland.
      const zt = d / 2 + 4.5;
      const tl = w + 10;
      sink.push(box(tl, 1.3, 3.4, 0, -1, zt, 0x5a524a));
      for (const s of [-0.72, 0.72]) sink.push(box(tl, 0.15, 0.12, 0, 0.3, zt + s, 0x3a3634));
      for (let i = 0; i < 10; i++) {
        sink.push(box(0.25, 0.12, 2.6, (i / 9 - 0.5) * (tl - 1), 0.28, zt, PILE));
      }
      for (const x of [-w * 0.18, w * 0.08]) {
        sink.push(box(12, 3.4, 3, x, 1.1, zt, 0x7a3a2a));
        sink.push(box(12.2, 0.25, 3.2, x, 4.5, zt, 0x4a2a22));
        for (const t of [-4.2, 4.2]) sink.push(box(1.8, 0.8, 2.4, x + t, 0.3, zt, COAL));
      }
      sink.push(box(w * 0.3, 0.25, 6, w * 0.3, 5.6, d / 2 + 3, ELEVATOR_ROOF));
      for (const t of [-0.12, 0.12, 0.36]) {
        sink.push(box(0.3, 5.6, 0.3, w * (0.3 + t * 0.4), 0, d / 2 + 5.8, PILE));
      }
      // Bin-house windows: two columns per bay, clear of the pilasters and the legs.
      const xs: number[] = [];
      for (let k = -3; k <= 2; k++) {
        for (const o of [-w / 24, w / 24]) {
          const x = (k + 0.5) * (w / 6) + o;
          if (Math.abs(x - xL) > 2.5 && Math.abs(x - w * 0.3) > 2) xs.push(x);
        }
      }
      windowGrid(
        local,
        b,
        xs,
        [0.11, 0.23, 0.42, 0.55, 0.77, 0.89].map((f) => h * f),
        d,
        [0.7, 0.9],
        9,
      );
      break;
    }
    case 'shipShed': {
      // The building shed, open to the water, and a whaleback barge on the ways in front.
      sink.push(box(w, h, d, 0, 0, d * 0.1, 0x7b6c5c));
      sink.push(gable(w, d, 4.5, 0, h, d * 0.1, roof));
      sink.push(box(w * 0.7, h * 0.8, 0.3, 0, 0, -d * 0.4 - 0.2, 0x2c2a28));
      const hullL = Math.min(w * 1.1, 80);
      const r = 4.2;
      const hull = part(new THREE.CylinderGeometry(r, r, hullL - 2 * r * 2, 10, 1), WHALEBACK)
        .rotateZ(Math.PI / 2)
        .translate(0, r + 0.6, -d / 2 - 14);
      const bow = part(new THREE.ConeGeometry(r, r * 2, 10, 1), WHALEBACK)
        .rotateZ(-Math.PI / 2)
        .translate(hullL / 2 - r, r + 0.6, -d / 2 - 14);
      const stern = part(new THREE.ConeGeometry(r, r * 2, 10, 1), WHALEBACK)
        .rotateZ(Math.PI / 2)
        .translate(-hullL / 2 + r, r + 0.6, -d / 2 - 14);
      sink.push(hull, bow, stern);
      // Turrets fore and aft, and the cradle of the ways under her.
      for (const x of [hullL * 0.38, -hullL * 0.4]) {
        sink.push(frustum(1.6, 1.8, 3.2, 8, x, r * 2 + 0.2, -d / 2 - 14, WHALEBACK));
      }
      for (let k = -3; k <= 3; k++) {
        sink.push(box(1, 1.2, 9, (k * hullL) / 8, 0, -d / 2 - 14, DECK));
      }
      windows(local, b, w, d, [2.2], 6, 10);
      break;
    }
    // The Stockton stash (Phase 4 piece E): a weathered fish shack with a stovepipe, a
    // squat iron-strapped strongbox, and a storage shed with barrels and crates outside.
    case 'shack': {
      sink.push(box(w, h, d, 0, 0, 0, 0x6f6152));
      sink.push(gable(w, d, 1.4, 0, h, 0, ROOFS[1]));
      sink.push(box(0.35, 1.6, 0.35, -w * 0.3, h + 0.7, d * 0.15, 0x2b2927));
      // A lean-to porch and a door on the bay side.
      sink.push(box(w * 0.7, 0.18, 1.6, 0, 0, -d / 2 - 0.8, DECK));
      sink.push(box(1, 1.9, 0.1, w * 0.18, 0, -d / 2 - 0.02, 0x3e342b));
      windows(local, b, w, d, [1.3], 3, 11);
      break;
    }
    case 'strongbox': {
      sink.push(box(w, h, d, 0, 0, 0, 0x4a4a46));
      for (const x of [-w * 0.3, w * 0.3]) sink.push(box(0.12, h + 0.04, d + 0.04, x, 0, 0, COAL));
      sink.push(box(w + 0.06, 0.16, d + 0.06, 0, h - 0.16, 0, COAL));
      break;
    }
    case 'storageShed': {
      sink.push(box(w, h, d, 0, 0, 0, 0x7a6a58));
      sink.push(gable(w, d, 1.8, 0, h, 0, roof));
      sink.push(box(w * 0.4, h * 0.75, 0.1, 0, 0, -d / 2 - 0.02, 0x3e342b));
      // Barrels and crates stacked by the door.
      for (let k = 0; k < 3; k++) {
        sink.push(
          part(new THREE.CylinderGeometry(0.32, 0.32, 0.9, 8, 1), 0x6b4a2e).translate(
            w / 2 + 0.6,
            0.45,
            -d / 2 + 0.8 + k * 0.75,
          ),
        );
      }
      sink.push(box(0.9, 0.7, 0.9, -w / 2 - 0.7, 0, -d / 2 + 1, 0x9a7b55));
      sink.push(box(0.8, 0.6, 0.8, -w / 2 - 0.7, 0.7, -d / 2 + 1, 0x8d7150));
      break;
    }
    case 'townHall': {
      // Two storeys of white clapboard, a flag staff and a small belfry on the ridge.
      sink.push(box(w, h, d, 0, 0, 0, 0xe3dccb));
      sink.push(gable(d, w, 2.6, 0, h, 0, roof).rotateY(Math.PI / 2));
      sink.push(box(2, 2.2, 2, 0, h + 1.2, -d / 2 + 2, 0xe3dccb));
      sink.push(
        part(new THREE.ConeGeometry(1.6, 2, 4), roof)
          .rotateY(Math.PI / 4)
          .translate(0, h + 4.4, -d / 2 + 2),
      );
      sink.push(box(0.15, 5, 0.15, w / 2 + 1, 0, -d / 2 - 1, 0x6b5643));
      sink.push(box(1.6, 0.9, 0.05, w / 2 + 1.8, 4.1, -d / 2 - 1, 0xb8453a));
      windows(local, b, w, d, [1.5, 4.4], 2.8, 8);
      break;
    }
    case 'cottage': {
      // A summer cottage: a story and a half, a deep front porch on posts.
      sink.push(box(w, h, d, 0, 0, 0, paint));
      sink.push(gable(w, d, 2 + d * 0.14, 0, h, 0, roof));
      sink.push(box(w, 0.25, 1.8, 0, 0, -d / 2 - 0.9, DECK));
      sink.push(box(w + 0.4, 0.2, 2, 0, 2.5, -d / 2 - 1, roof));
      for (const side of [-1, 1])
        sink.push(box(0.2, 2.5, 0.2, side * (w / 2 - 0.2), 0, -d / 2 - 1.7, 0xd8d0bd));
      windows(local, b, w, d, [1.4], 2.6, 9);
      break;
    }
    case 'hotel': {
      hotel(b, local, paint, roof);
      break;
    }
    case 'cemetery': {
      cemetery(b, local);
      break;
    }
    case 'house': {
      sink.push(box(w, h, d, 0, 0, 0, paint));
      sink.push(gable(w, d, 2.4 + d * 0.12, 0, h, 0, roof));
      sink.push(box(0.9, 2.2, 0.9, w * 0.25, h + 0.8, 0, PALETTE.brick));
      windows(local, b, w, d, h > 5.6 ? [1.4, 4.2] : [1.4], 2.6, 7);
      break;
    }
  }
  toWorld(local.body, b.x, b.floorM, b.z, b.facing);
  toWorld(local.lit, b.x, b.floorM, b.z, b.facing);
  out.body.push(...local.body);
  out.lit.push(...local.lit);
}

const FURNITURE = 0x7a5f45;

/** A 5x5 block alphabet for the inn's signboard, rows top to bottom, '#' a lit pixel. */
const LETTERS: Record<string, readonly string[]> = {
  O: ['.###.', '#...#', '#...#', '#...#', '.###.'],
  L: ['#....', '#....', '#....', '#....', '#####'],
  D: ['####.', '#...#', '#...#', '#...#', '####.'],
  M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'],
  I: ['#####', '..#..', '..#..', '..#..', '#####'],
  S: ['.####', '#....', '.###.', '....#', '####.'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#'],
};

/**
 * A painted signboard on a facade (read from the street, so its letters run along -x), its letters built from small blocks so it merges with
 * the building. `at` is the board's centre in the building's frame; it faces -z.
 */
function signboard(out: Sink, text: string, x: number, y: number, z: number): void {
  const px = 0.17;
  const gap = px * 1.4;
  const space = px * 3.5;
  let width = 0;
  for (const ch of text) width += ch === ' ' ? space : px * 5 + gap;
  width -= gap;
  const boardW = width + 1.4;
  const boardH = px * 5 + 0.9;
  out.body.push(box(boardW, boardH, 0.12, x, y - boardH / 2, z + 0.02, 0x2f4a3a));
  out.body.push(box(boardW + 0.2, 0.1, 0.16, x, y + boardH / 2, z + 0.02, 0xd8d0bd));
  out.body.push(box(boardW + 0.2, 0.1, 0.16, x, y - boardH / 2 - 0.1, z + 0.02, 0xd8d0bd));
  let cx = x - width / 2;
  for (const ch of text) {
    const glyph = LETTERS[ch];
    if (!glyph) {
      cx += space;
      continue;
    }
    for (const [r, row] of glyph.entries()) {
      for (let c = 0; c < 5; c++) {
        if (row[c] !== '#') continue;
        out.body.push(
          box(
            px,
            px,
            0.06,
            2 * x - (cx + c * px + px / 2),
            y + (2 - r) * px - px / 2,
            z - 0.04,
            0xe8dcb0,
          ),
        );
      }
    }
    cx += px * 5 + gap;
  }
}

/** The Old Mission Inn: a hollow ground storey you walk into, a second storey and a veranda. */
function hotel(b: PlacedBuilding, out: Sink, paint: number, roof: number): void {
  const { widthM: w, depthM: d, heightM: h } = b;
  const sink = out.body;
  const it = b.interior;
  if (!it) {
    sink.push(box(w, h, d, 0, 0, 0, paint));
    sink.push(gable(w, d, 3, 0, h, 0, roof));
    windows(out, b, w, d, [1.6, 4.6], 3, 10);
    return;
  }
  const t = 0.25;
  const c = it.ceilingM;
  sink.push(box(w, 0.2, d, 0, -0.2, 0, DECK));
  sink.push(box(w, c, t, 0, 0, d / 2 - t / 2, paint));
  sink.push(box(t, c, d, -w / 2 + t / 2, 0, 0, paint));
  sink.push(box(t, c, d, w / 2 - t / 2, 0, 0, paint));
  const half = it.doorWidthM / 2;
  const doorL = it.doorOffsetM - half;
  const doorR = it.doorOffsetM + half;
  const fz = -d / 2 + t / 2;
  sink.push(box(doorL + w / 2, c, t, (doorL - w / 2) / 2, 0, fz, paint));
  sink.push(box(w / 2 - doorR, c, t, (doorR + w / 2) / 2, 0, fz, paint));
  sink.push(box(it.doorWidthM, c - 2.2, t, it.doorOffsetM, 2.2, fz, paint));
  // The upper storey and a low-pitched roof.
  sink.push(box(w, h - c, d, 0, c, 0, paint));
  sink.push(gable(w, d, 3, 0, h, 0, roof));
  sink.push(box(1, 3.2, 1, w * 0.3, h, d * 0.15, PALETTE.brick));
  // A veranda along the front: deck, posts and a roof.
  sink.push(box(w - 2, 0.25, 2.2, 0, 0, -d / 2 - 1.1, DECK));
  sink.push(box(w - 1.6, 0.2, 2.6, 0, c - 0.2, -d / 2 - 1.3, roof));
  for (const x of [-w / 2 + 1.2, -w / 4, w / 4, w / 2 - 1.2]) {
    sink.push(box(0.2, c - 0.2, 0.2, x, 0, -d / 2 - 2.1, 0xd8d0bd));
  }
  // Window panes on the ground storey, set in the walls and clear of the door.
  windows(out, b, w, d, [1.5, c + 1.4], 3.6, 10);
  signboard(out, 'OLD MISSION INN', 0, h - 1.7, -d / 2 - 0.08);
  // A glow in the dining room at night.
  out.lit.push(box(0.9, 1.2, 0.12, it.doorOffsetM + 3, 1.1, -d / 2 - 0.05, PALETTE.windowAmber));
  for (const f of it.furniture) {
    const piece = kitPiece(f.kit);
    const [pw, pd] = piece.sizeM;
    if (f.kit === 'kit.stove') {
      // A stove: dark iron, a stovepipe up through the ceiling and a lit firebox door.
      sink.push(box(pw, piece.heightM, pd, f.x, 0, f.z, 0x2b2a2a));
      sink.push(box(0.2, c + 0.6, 0.2, f.x, piece.heightM, f.z, 0x2b2a2a));
      out.lit.push(box(0.35, 0.3, 0.06, f.x, 0.4, f.z - pd / 2 - 0.02, PALETTE.windowAmber));
      continue;
    }
    sink.push(
      box(pw, piece.heightM, pd, 0, 0, 0, FURNITURE)
        .rotateY(-(f.yawDeg * Math.PI) / 180)
        .translate(f.x, 0, f.z),
    );
  }
}

/** A burying ground: a picket fence with a gate toward the street, and low grave houses. */
function cemetery(b: PlacedBuilding, out: Sink): void {
  const { widthM: w, depthM: d } = b;
  const sink = out.body;
  const post = 0xd8d0bd;
  const gate = 2.2;
  const run = (x0: number, z0: number, x1: number, z1: number): void => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.max(2, Math.round(len / 1.2));
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      sink.push(box(0.12, 1.1, 0.12, x0 + (x1 - x0) * u, 0, z0 + (z1 - z0) * u, post));
    }
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    const horiz = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    sink.push(box(horiz ? len : 0.06, 0.1, horiz ? 0.06 : len, cx, 0.8, cz, post));
  };
  run(-w / 2, d / 2, w / 2, d / 2);
  run(-w / 2, -d / 2, w / 2, d / 2 - d);
  run(w / 2, -d / 2, w / 2, d / 2);
  run(-w / 2, -d / 2, -gate / 2, -d / 2);
  run(gate / 2, -d / 2, w / 2, -d / 2);
  // The grave houses: little gabled roofs over each grave.
  for (const g of graveSolids(b)) {
    const l = zoneToLocalPoint(b, g.x, g.z);
    const yaw = g.bearing - b.facing;
    const wood = 0x8a7b66 + (Math.floor(hash(g.x * 13 + g.z) * 3) << 8);
    const parts = [
      box(g.across, 0.35, g.along, 0, 0, 0, wood),
      gable(g.across + 0.1, g.along + 0.1, 0.5, 0, 0.35, 0, 0x5a4a3a),
    ];
    for (const p of parts) sink.push(p.rotateY(-yaw).translate(l.x, 0, l.z));
  }
}

function zoneToLocalPoint(b: PlacedBuilding, x: number, z: number): { x: number; z: number } {
  const dx = x - b.x;
  const dz = z - b.z;
  const c = Math.cos(b.facing);
  const s = Math.sin(b.facing);
  return { x: dx * c + dz * s, z: -dx * s + dz * c };
}

// --- Piers --------------------------------------------------------------------------

const PILE_SPACING_M = 5;

/** A plank pier on piles. Local frame: x across, the pier running out along -z from the root. */
function plankPier(p: PlacedPier, heightAt: (x: number, z: number) => number, out: Sink): void {
  const local: THREE.BufferGeometry[] = [];
  const deck = 0.4;
  local.push(box(p.widthM, deck, p.lengthM, 0, p.deckM - deck, -p.lengthM / 2, DECK));
  const fx = Math.sin(p.bearing);
  const fz = -Math.cos(p.bearing);
  const rx = -fz;
  const rz = fx;
  for (let s = PILE_SPACING_M / 2; s <= p.lengthM; s += PILE_SPACING_M) {
    for (const side of [-1, 1]) {
      const across = side * (p.widthM / 2 - 0.25);
      const wx = p.root.x + fx * s + rx * across;
      const wz = p.root.z + fz * s + rz * across;
      const bottom = Math.min(heightAt(wx, wz), p.deckM - 1) - 1;
      const top = p.deckM - deck;
      local.push(frustum(0.22, 0.22, top - bottom, 6, across, bottom, -s, PILE));
    }
  }
  // Bollards along both edges of the outer berths, and a fish house or lumber at the end.
  for (const side of [-1, 1]) {
    for (const s of [p.lengthM - 4, p.lengthM - 30]) {
      local.push(frustum(0.25, 0.3, 0.7, 6, side * (p.widthM / 2 - 0.45), p.deckM, -s, PILE));
    }
  }
  if (p.kind === 'lumber') {
    for (let k = 0; k < 3; k++) {
      local.push(box(3.2, 2.2, 6, (k - 1) * 3.6, p.deckM, -p.shoreM - 8, 0xb59268));
    }
  }
  if (p.kind === 'fish') local.push(box(p.widthM - 2, 3, 6, 0, p.deckM, -p.lengthM + 10, 0x7d6f5f));
  if (p.kind === 'coal') {
    // Coal heaps down the dock and a hoisting bridge over the outer end.
    for (let s = p.shoreM + 8; s < p.lengthM - 10; s += 11) {
      local.push(
        part(new THREE.ConeGeometry(p.widthM * 0.42, 5, 6, 1), COAL).translate(
          0,
          p.deckM + 2.5,
          -s,
        ),
      );
    }
    const at = -p.lengthM + 6;
    for (const side of [-1, 1]) {
      local.push(box(0.8, 16, 0.8, side * (p.widthM / 2 - 0.6), p.deckM, at, PILE));
    }
    local.push(box(p.widthM + 10, 1.4, 1.6, -4, p.deckM + 16, at, PILE));
  }
  for (const g of local) g.rotateY(-p.bearing).translate(p.root.x, 0, p.root.z);
  out.body.push(...local);
}

/** Bent spacing along an ore dock and its approach, meters. */
const BENT_M = 9;
/** The approach climbs this far over the land to the dock's height. */
const APPROACH_M = 140;
/** The pocket body hangs this deep below the ore dock's deck. */
const POCKETS_M = 8;

/** A wooden ore dock: trestle bents, the pocket body, chutes each side, and its approach. */
function oreDock(p: PlacedPier, heightAt: (x: number, z: number) => number, out: Sink): void {
  const local: THREE.BufferGeometry[] = [];
  const fx = Math.sin(p.bearing);
  const fz = -Math.cos(p.bearing);
  const half = p.widthM / 2;
  // The pocket body and the deck with its rails, over the water part.
  const span = p.lengthM - p.shoreM;
  local.push(
    box(p.widthM, POCKETS_M, span, 0, p.deckM - POCKETS_M, -p.shoreM - span / 2, ORE_STAIN),
  );
  local.push(box(p.widthM + 1.2, 0.6, span, 0, p.deckM, -p.shoreM - span / 2, ORE_TIMBER));
  for (const x of [-1.6, 1.6]) {
    local.push(box(0.25, 0.3, span, x, p.deckM + 0.6, -p.shoreM - span / 2, 0x2f2b28));
  }
  // Bents: a row of posts to the bottom, with a brace, every few meters.
  for (let s = -APPROACH_M + 4; s <= p.lengthM; s += BENT_M) {
    const wx = p.root.x + fx * s;
    const wz = p.root.z + fz * s;
    const ground = heightAt(wx, wz);
    // Over the land the deck climbs from the ground to full height.
    const rise =
      s < p.shoreM ? Math.max(0, Math.min(1, (s + APPROACH_M) / (APPROACH_M + p.shoreM))) : 1;
    const top = s < p.shoreM ? ground + (p.deckM - ground) * rise : p.deckM - POCKETS_M;
    const bottom = Math.min(ground, top - 0.5) - 1;
    if (top - bottom < 1) continue;
    for (const x of [-half + 0.5, -half / 3, half / 3, half - 0.5]) {
      local.push(box(0.5, top - bottom, 0.5, x, bottom, -s, ORE_TIMBER));
    }
    local.push(
      strut(
        new THREE.Vector3(-half + 0.5, bottom + 1, -s),
        new THREE.Vector3(half - 0.5, top - 0.5, -s),
        0.18,
        ORE_TIMBER,
      ),
    );
    if (s < p.shoreM)
      local.push(box(p.widthM * 0.5, 0.5, BENT_M, 0, top, -s - BENT_M / 2, ORE_TIMBER));
  }
  // Chutes, lowered toward the water each side, every few pockets.
  for (let s = p.shoreM + 6; s <= p.lengthM - 3; s += 12) {
    for (const side of [-1, 1]) {
      local.push(
        strut(
          new THREE.Vector3(side * half, p.deckM - POCKETS_M + 1, -s),
          new THREE.Vector3(side * (half + 5), p.deckM - POCKETS_M - 2.5, -s),
          0.35,
          0x3b3330,
        ),
      );
    }
  }
  for (const g of local) g.rotateY(-p.bearing).translate(p.root.x, 0, p.root.z);
  out.body.push(...local);
}

/** Crib segments along a canal pier, meters. */
const CRIB_M = 10;

/**
 * A canal pier: timber cribs filled with stone from the bottom up to a concrete cap, with
 * bollards, and (the 1896–1902 rebuilding) a derrick and stacked forms partway along.
 */
function canalPier(p: PlacedPier, heightAt: (x: number, z: number) => number, out: Sink): void {
  const local: THREE.BufferGeometry[] = [];
  const fx = Math.sin(p.bearing);
  const fz = -Math.cos(p.bearing);
  const cap = 0.7;
  for (let s = 0; s < p.lengthM; s += CRIB_M) {
    const len = Math.min(CRIB_M, p.lengthM - s);
    const mid = s + len / 2;
    let low = Infinity;
    for (const t of [s, mid, s + len])
      low = Math.min(low, heightAt(p.root.x + fx * t, p.root.z + fz * t));
    const bottom = Math.min(low, p.deckM - cap - 0.5) - 1;
    local.push(box(p.widthM, p.deckM - cap - bottom, len + 0.02, 0, bottom, -mid, CRIB));
  }
  local.push(box(p.widthM + 0.4, cap, p.lengthM, 0, p.deckM - cap, -p.lengthM / 2, CONCRETE));
  for (let s = 8; s < p.lengthM - 4; s += 24) {
    for (const side of [-1, 1]) {
      local.push(frustum(0.28, 0.32, 0.7, 6, side * (p.widthM / 2 - 0.5), p.deckM, -s, PILE));
    }
  }
  // The rebuilding: a stiff-leg derrick and a stack of forms near the lake end.
  const work = -p.lengthM * 0.62;
  local.push(box(2.4, 1.2, 6, -p.widthM / 4, p.deckM, work - 6, 0x8a7a64));
  local.push(
    strut(
      new THREE.Vector3(p.widthM / 4, p.deckM, work),
      new THREE.Vector3(p.widthM / 4, p.deckM + 14, work - 3),
      0.25,
      PILE,
    ),
  );
  local.push(
    strut(
      new THREE.Vector3(p.widthM / 4, p.deckM + 0.5, work),
      new THREE.Vector3(p.widthM / 4 + 1, p.deckM + 11, work - 13),
      0.18,
      PILE,
    ),
  );
  for (const g of local) g.rotateY(-p.bearing).translate(p.root.x, 0, p.root.z);
  out.body.push(...local);
}

function emptyGeometry(): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([], 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute([], 3));
  return g;
}

/** Builds one harbor's meshes. */
export function buildHarbor(
  layout: HarborLayout,
  heightAt: (x: number, z: number) => number,
): HarborParts {
  const sink: Sink = { body: [], lit: [] };
  for (const p of layout.piers) {
    const build = p.kind === 'ore' ? oreDock : p.kind === 'canal' ? canalPier : plankPier;
    build(p, heightAt, sink);
  }
  for (const b of layout.buildings) building(b, sink);
  const body = merged(sink.body);
  // An entry's piers have no windows: an empty mesh keeps two draws per harbor's shape.
  const lit = sink.lit.length ? merged(sink.lit) : emptyGeometry();
  const triangles = (body.getAttribute('position').count + lit.getAttribute('position').count) / 3;
  return { body, litWindows: lit, triangles };
}
