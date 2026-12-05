import * as THREE from 'three';
import { CARRIED_CRATE } from '../characters/accessories';
import { box, merged } from '../style/parts';

/**
 * The crate a character sets down (heist crates, a station's kerosene case): the same size
 * as the one in their arms (`CARRIED_CRATE`), slatted and banded like the district's.
 */

const PLANK_DARK = 0x5d4a3a;
const WOOD = 0x9b7d55;

const TINTS: Readonly<Record<string, number>> = {
  'good.kerosene': 0x7d6a4a,
  'good.salted_fish': 0xa38a62,
  'good.furs': 0x8a6c47,
  'good.whiskey': 0x8f6f4a,
};

/** A crate's wood: a little different per good, so a stack of them reads as varied. */
export function crateTint(good: string | undefined): number {
  if (!good) return WOOD;
  const known = TINTS[good];
  if (known !== undefined) return known;
  let h = 0;
  for (let i = 0; i < good.length; i++) h = (h * 31 + good.charCodeAt(i)) >>> 0;
  const c = new THREE.Color(WOOD).offsetHSL(0, 0, ((h % 9) - 4) * 0.012);
  return c.getHex();
}

/** A crate standing on the ground at the origin (feet at y = 0), coloured by vertex. */
export function droppedCrateGeometry(tint: number): THREE.BufferGeometry {
  const { w, h, d } = CARRIED_CRATE;
  const band = 0.05;
  return merged([
    box(w, h, d, 0, 0, 0, tint),
    box(w + 0.012, band, d + 0.012, 0, h * 0.1, 0, PLANK_DARK),
    box(w + 0.012, band, d + 0.012, 0, h * 0.75, 0, PLANK_DARK),
    box(0.04, h + 0.012, d + 0.012, -w / 2 + 0.02, -0.006, 0, PLANK_DARK),
    box(0.04, h + 0.012, d + 0.012, w / 2 - 0.02, -0.006, 0, PLANK_DARK),
  ]);
}
