import { describe, expect, it } from 'vitest';
import { ladderPier, pierHead } from '../src/sim/cold/landing';

const city = { id: 'bayfield_city', root: { x: 0, z: 0 }, bearing: 0, lengthM: 40 };
const fish = { id: 'bayfield_fish', root: { x: -100, z: 20 }, bearing: Math.PI / 2, lengthM: 30 };
const island = { id: 'siskiwit_dock', root: { x: 500, z: 500 }, bearing: 0, lengthM: 10 };
const isIsland = (p: { id: string }): boolean => p.id === 'siskiwit_dock';

describe('the ice road ladder up into Bayfield', () => {
  it('lands at the dock the ship is tied up at, so the captain can walk back aboard', () => {
    expect(ladderPier(fish, city, isIsland)).toBe(fish);
    expect(ladderPier(city, city, isIsland)).toBe(city);
  });

  it('lands at the city dock when she is not tied up, or lies at an island pier', () => {
    expect(ladderPier(undefined, city, isIsland)).toBe(city);
    expect(ladderPier(island, city, isIsland)).toBe(city);
  });

  it("stands a pier's head in from its seaward end, along its bearing", () => {
    const h = pierHead(fish);
    // Bearing east: out along +x, 27 m from the root.
    expect(h.x).toBeCloseTo(-100 + 27, 6);
    expect(h.z).toBeCloseTo(20, 6);
    expect(pierHead(city)).toEqual({ x: 0, z: -37 });
  });
});
