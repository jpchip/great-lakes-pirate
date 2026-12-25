import type { XZ } from './road';

/** The bits of a pier the ladder's landing needs. */
export interface LandingPier {
  id: string;
  root: XZ;
  bearing: number;
  lengthM: number;
}

/**
 * Which dock the ladder up from the ice road lands you on (piece M): the one your ship is
 * tied up at when it's one of the town's piers, so you can walk back to her, else the city
 * dock. A hideout's island pier is no way into the town.
 */
export function ladderPier<P extends LandingPier>(
  shipPier: P | undefined,
  cityPier: P | undefined,
  isIslandPier: (p: P) => boolean,
): P | undefined {
  return shipPier && !isIslandPier(shipPier) ? shipPier : cityPier;
}

/** A pier's head: a few meters in from its seaward end, zone meters. */
export function pierHead(pier: LandingPier, inM = 3): XZ {
  const along = pier.lengthM - inM;
  return {
    x: pier.root.x + Math.sin(pier.bearing) * along,
    z: pier.root.z - Math.cos(pier.bearing) * along,
  };
}
