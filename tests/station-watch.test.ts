import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/rng';
import { ColliderSet } from '../src/gameplay/onfoot/colliders';
import { createCharacter } from '../src/gameplay/onfoot/controller';
import { gameNpcs } from '../src/gameplay/onfoot/guards';
import { Heightfield } from '../src/gameplay/onfoot/heightfield';
import { LampSet } from '../src/gameplay/onfoot/light';
import { lineBlocked } from '../src/gameplay/onfoot/sightline';
import { createStealth, type StealthInputs } from '../src/gameplay/onfoot/stealth';
import { WATCH_START, galleryNav, watchRound } from '../src/gameplay/onfoot/station-watch';
import { stationColliders } from '../src/gameplay/island-ashore';
import { LIGHTHOUSES, lightsIn, type PlacedLight } from '../src/sim/lighthouses';
import { placeStation } from '../src/sim/light-stations';
import type { SkyLight } from '../src/sim/law/perception';

const DEG = Math.PI / 180;
const NEW_MOON: SkyLight = {
  sunElevationRad: -40 * DEG,
  moonElevationRad: 45 * DEG,
  moonIllumination01: 0,
  cloud01: 0,
};
const GROUND_M = 3;
const LIGHTS = lightsIn('zone.apostles').map((l) => l.id);

function stationOf(id: string) {
  const def = LIGHTHOUSES.find((l) => l.id === id);
  if (!def) throw new Error(`no light ${id}`);
  const p = { def, x: 0, z: 0, groundM: GROUND_M, seaward: 0 } as PlacedLight;
  const st = placeStation(p, () => GROUND_M);
  if (!st) throw new Error(`no station ${id}`);
  return st;
}

function sceneOf(st: ReturnType<typeof stationOf>) {
  const colliders = new ColliderSet();
  for (const s of st.solids) for (const c of stationColliders(s)) colliders.add(c);
  const n = 161;
  const ground = new Heightfield(n, n, 1, -80, -80, new Float32Array(n * n).fill(GROUND_M));
  return { ground, colliders, waterLevel: 0 };
}

const dist = (a: { x: number; z: number }, b: { x: number; z: number }) =>
  Math.hypot(a.x - b.x, a.z - b.z);
const eye = (p: { x: number; y?: number; z: number }, y: number) => ({
  x: p.x,
  y: y + 1.6,
  z: p.z,
});

describe('the keeper on night watch (plan 11 §18.4 piece H)', () => {
  it('has posts away from the stair top, and starts out of sight of it', () => {
    for (const l of LIGHTS) {
      const st = stationOf(l);
      const route = watchRound(st);
      const stand = st.gallery.stand;
      expect(route.points).toHaveLength(4);
      for (const p of route.points) expect(dist(p, stand)).toBeGreaterThan(1.2);
      const start = route.points[WATCH_START % 4];
      expect(start).toBeDefined();
      if (!start) continue;
      expect(dist(start, stand)).toBeGreaterThan(2.5);
      const { colliders } = sceneOf(st);
      expect(
        lineBlocked(colliders, eye(stand, stand.y), eye(start, stand.y)),
        `${l}: the lantern room hides his first post`,
      ).toBe(true);
    }
  });

  it('walks a ring that clears the lantern and the rail', () => {
    for (const l of LIGHTS) {
      const st = stationOf(l);
      const lamp = st.gallery.lamp;
      const r = dist(st.gallery.stand, lamp);
      const nav = galleryNav(st);
      const path = nav.findPath(watchRound(st).points[0] ?? lamp, watchRound(st).points[2] ?? lamp);
      expect(path && path.length).toBeGreaterThan(3);
      for (const p of path ?? []) {
        expect(Math.abs(dist(p, lamp) - r)).toBeLessThan(0.01);
        expect(nav.walkable(p)).toBe(true);
      }
      expect(nav.walkable({ x: lamp.x, z: lamp.z })).toBe(false);
    }
  });

  it('actually walks his round (it used to stand frozen on the stair top)', () => {
    const st = stationOf('light.raspberry');
    const zone = sceneOf(st);
    const route = watchRound(st);
    const stealth = createStealth(
      { zone, nav: galleryNav(st), lamps: new LampSet([]), rng: Rng.fromSeed('watch') },
      gameNpcs(),
      [
        {
          id: 'keeper.test',
          type: 'npc.keeper',
          route,
          startAt: WATCH_START,
          nav: galleryNav(st),
        },
      ],
      0,
    );
    const keeper = stealth.guards[0];
    if (!keeper) throw new Error('no keeper');
    keeper.body.position.y = st.gallery.stand.y;
    keeper.previous.y = st.gallery.stand.y;
    const start = { x: keeper.body.position.x, z: keeper.body.position.z };
    // The player waits on the ground, far from the keeper's eyes.
    const player = createCharacter({ x: -40, y: GROUND_M, z: 40 }, 0);
    const inputs: StealthInputs = {
      player,
      sky: NEW_MOON,
      fogM: 20000,
      rain01: 0,
      gameSeconds: 1 * 3600,
      suspect: false,
      fame01: 0,
      wantedTier: 0,
    };
    const reached = new Set<number>();
    let far = 0;
    for (let i = 0; i < 60 * 130; i++) {
      stealth.step(1 / 60, inputs);
      const p = keeper.body.position;
      far = Math.max(far, dist(p, start));
      route.points.forEach((q, k) => {
        if (dist(p, q) < 0.5) reached.add(k);
      });
    }
    expect(far).toBeGreaterThan(2);
    expect(reached.size).toBe(4);
    expect(keeper.body.position.y).toBeGreaterThan(st.gallery.stand.y - 1);
    expect(keeper.state).toBe('patrol');
  });

  it('does not see you on the stair top while he is round the lantern, but notices you as he comes by', () => {
    const st = stationOf('light.raspberry');
    const zone = sceneOf(st);
    const stealth = createStealth(
      { zone, nav: galleryNav(st), lamps: new LampSet([]), rng: Rng.fromSeed('watch2') },
      gameNpcs(),
      [
        {
          id: 'keeper.test',
          type: 'npc.keeper',
          route: watchRound(st),
          startAt: WATCH_START,
          nav: galleryNav(st),
        },
      ],
      0,
    );
    const keeper = stealth.guards[0];
    if (!keeper) throw new Error('no keeper');
    keeper.body.position.y = st.gallery.stand.y;
    keeper.previous.y = st.gallery.stand.y;
    const stand = st.gallery.stand;
    const player = createCharacter({ x: stand.x, y: stand.y, z: stand.z }, 0);
    const inputs: StealthInputs = {
      player,
      sky: NEW_MOON,
      fogM: 20000,
      rain01: 0,
      gameSeconds: 1 * 3600,
      suspect: false,
      fame01: 0,
      wantedTier: 0,
    };
    let firstNoticed: number | undefined;
    for (let i = 0; i < 60 * 150; i++) {
      stealth.step(1 / 60, inputs);
      if (firstNoticed === undefined && keeper.meter > 0) firstNoticed = i / 60;
    }
    // Quiet while he is on the far side of the lantern; he notices you when he comes round.
    expect(firstNoticed).toBeDefined();
    expect(firstNoticed ?? 0).toBeGreaterThan(30);
  });
});
