import { PALETTE } from '../style/palette';
import type { NpcShipLines } from './npc-lines';

/** Deterministic 0..1 from a string, so a given wreck always breaks the same way. */
function hash01(seed: string, salt: number): number {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10000) / 10000;
}

function mix(a: number, b: number, t: number): number {
  const ch = (shift: number): number => {
    const x = (a >> shift) & 255;
    const y = (b >> shift) & 255;
    return Math.round(x + (y - x) * t);
  };
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

/**
 * A derelict's lines, made from an intact ship's: grey and weathered, the foremast gone
 * over the side, the others snapped short with no canvas, no boats, no lamps and no lit
 * windows. Read at any distance as a ship that's finished, not one that's merely quiet.
 */
export function wreckLines(l: NpcShipLines, seed: string): NpcShipLines {
  const dull = 0x6f6a5f;
  const grey = (c: number): number => mix(c, dull, 0.55);
  const p = l.paint;
  const masts = l.masts.slice(1).map((m, i) => {
    return {
      at: m.at,
      radius: m.radius,
      height: m.height * (0.3 + 0.25 * hash01(seed, i)),
      rakeDeg: m.rakeDeg + (hash01(seed, 10 + i) - 0.5) * 16,
    };
  });
  const fore = l.masts[0];
  const { bowsprit, ...rest } = l;
  delete (rest as { jib?: boolean }).jib;
  return {
    ...rest,
    id: `${l.id}.wreck`,
    masts,
    sailsSet: false,
    boats: [],
    colors: false,
    lights: [],
    houses: l.houses.map((h) => {
      const hh = { ...h };
      if (hh.windows) hh.windows = { ...hh.windows, lit: 0 };
      return hh;
    }),
    stacks: l.stacks.map((s) => ({ ...s, height: s.height * 0.5 })),
    ...(bowsprit ? { bowsprit: { ...bowsprit, length: bowsprit.length * 0.3 } } : {}),
    ...(fore
      ? {
          wreckage: [
            {
              from: { at: fore.at, x: 0, up: 0.3 },
              to: { at: fore.at + fore.height * 0.55, x: l.beam * 0.75, up: -0.2 },
              radius: fore.radius,
            },
          ],
        }
      : {}),
    paint: {
      ...p,
      topsides: grey(p.topsides),
      boot: grey(p.boot),
      bottom: grey(p.bottom),
      rail: grey(p.rail),
      bulwarkInside: grey(p.bulwarkInside),
      deck: grey(p.deck),
      house: grey(p.house),
      roof: grey(p.roof),
      hatch: grey(p.hatch),
      spar: mix(p.spar, PALETTE.weatheredWood, 0.5),
    },
  };
}
