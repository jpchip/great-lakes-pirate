import { describe, expect, it } from 'vitest';
import { chartToZone, zoneToChart, type Chart } from '../src/core/coords';
import {
  ARENA_HALF_M,
  CAUGHT_RANGE_M,
  LOOK_HOLD_S,
  SQUALL_RIDE_S,
  arenaStatus,
  createArenaRun,
  OPENING_HOLD_S,
  layoutArena,
  stepArenaRun,
  type ArenaInputs,
} from '../src/sim/arena/arena';
import { BACK_INLAND, coastRuns } from '../src/sim/arena/coast';
import {
  CONTACT_CLASS,
  DEV_ARENA_AT_GEO,
  DEV_ENCOUNTERS,
  arenaFromChartEncounter,
  devEncounter,
} from '../src/sim/arena/encounter';
import { OPEN_LAKE, clearArenaCentre, sampleArenaLand } from '../src/sim/arena/land';
import { probesOnLand, separateSteeredFromLand } from '../src/sim/arena/land-separation';
import {
  PASSING_MARGIN_M,
  createHelm,
  steerShips,
  type SteeredShip,
  type Traffic,
} from '../src/sim/arena/steering';
import { westernSuperiorChart } from '../src/sim/chart/chart-data';
import { distance, isWater } from '../src/sim/chart/geography';
import type { Contact, ContactKind } from '../src/sim/chart/traffic';
import { SHIP_RECORDS, serviceSpeedKn } from '../src/sim/sailing/ships';
import { arenaFrame } from '../src/sim/arena/arena';

const DEG = Math.PI / 180;
const geo = westernSuperiorChart();
const devAt = geo.projection.geoToChart(DEV_ARENA_AT_GEO);

function record(id: string) {
  const r = SHIP_RECORDS.find((s) => s.id === id);
  if (!r) throw new Error(id);
  return r;
}

function ship(id: string, x: number, z: number, heading: number, hunting = false): SteeredShip {
  const r = record(id);
  const kn = serviceSpeedKn(r);
  return {
    x,
    z,
    vx: 0,
    vz: 0,
    heading,
    lengthM: r.lengthM * r.displayScale,
    helm: createHelm(r, heading, kn, hunting),
  };
}

function bowPoint(s: SteeredShip): { x: number; z: number } {
  const fx = Math.sin(s.heading);
  const fz = -Math.cos(s.heading);
  const bow = s.lengthM * 0.45;
  return { x: s.x + fx * bow, z: s.z + fz * bow };
}

/** Moves the ships on their velocities, then holds them off the land like the game loop. */
function run(
  ships: SteeredShip[],
  seconds: number,
  player?: Traffic,
  land = OPEN_LAKE,
  each?: () => void,
): void {
  const dt = 1 / 30;
  for (let t = 0; t < seconds; t += dt) {
    const prev = ships.map((s) => ({ x: s.x, z: s.z }));
    steerShips(ships, player, land, dt);
    for (let i = 0; i < ships.length; i++) {
      const s = ships[i] as SteeredShip;
      const p = prev[i] as { x: number; z: number };
      s.x += s.vx * dt;
      s.z += s.vz * dt;
      separateSteeredFromLand(s, land, p);
    }
    if (player) {
      player.x += player.vx * dt;
      player.z += player.vz * dt;
    }
    each?.();
  }
}

function shoreHeadingToward(land: typeof OPEN_LAKE, start: { x: number; z: number }): number {
  for (let k = 0; k < 36; k++) {
    const h = k * 10 * DEG;
    if (land.isLand(start.x + Math.sin(h) * 700, start.z - Math.cos(h) * 700)) return h;
  }
  return 0;
}

function waterSpotOn(land: typeof OPEN_LAKE): { x: number; z: number } {
  let start = { x: 0, z: 0 };
  for (let r = 0; r < 1400 && land.isLand(start.x, start.z); r += 50) start = { x: 0, z: r };
  return start;
}

describe('arena encounters', () => {
  it('has a dev check for every kind §20.3 criterion 5 names', () => {
    for (const id of DEV_ENCOUNTERS) {
      const enc = devEncounter(id, devAt, 0);
      expect(enc.at).toEqual(devAt);
      if (id === 'squall' || id === 'fogbank') expect(enc.ships).toHaveLength(0);
      else expect(enc.ships.length).toBeGreaterThan(0);
      for (const s of enc.ships) expect(() => record(s.classId)).not.toThrow();
    }
    // Every NPC class in ships.json can be met.
    const met = new Set(
      DEV_ENCOUNTERS.flatMap((id) => devEncounter(id, devAt, 0).ships.map((s) => s.classId)),
    );
    for (const r of SHIP_RECORDS.filter((r) => r.role === 'npc')) expect(met.has(r.id)).toBe(true);
    expect(devEncounter('derelict', devAt, 0).ships[0]?.derelict).toBe(true);
    expect(devEncounter('cutter', devAt, 0).ships[0]?.hostile).toBe(true);
  });

  it('turns an S8 chart encounter into an arena', () => {
    const kinds: ContactKind[] = [
      'freighter',
      'steamer',
      'barge',
      'tug',
      'cutter',
      'derelict',
      'storm',
      'fog',
    ];
    for (const kind of kinds) {
      const contact: Contact = {
        id: `c.${kind}`,
        kind,
        name: kind,
        pos: devAt,
        heading: 1,
        speedKn: 9,
        conspicuity: 1,
        hostile: kind === 'cutter',
        threat: kind === 'cutter',
        prize: false,
        ...(kind === 'storm' || kind === 'fog' ? { radiusM: 9000 } : {}),
      };
      const enc = arenaFromChartEncounter(
        { contact, forced: false, distanceM: 5000, bearing: 0.5 },
        devAt,
        2,
      );
      expect(enc.contactId).toBe(contact.id);
      expect(enc.playerHeading).toBe(2);
      if (kind === 'storm' || kind === 'fog') {
        // The weather met comes with it, so the arena can stand the sim's own around you.
        expect(enc.kind).toBe(kind === 'storm' ? 'squall' : 'fogbank');
        expect(enc.weather).toEqual({ center: devAt, radiusM: 9000 });
        continue;
      }
      expect(enc.ships[0]?.classId).toBe(CONTACT_CLASS[kind]);
      expect(enc.ships[0]?.heading).toBe(1);
      if (kind === 'derelict') expect(enc.ships[0]?.speedKn).toBe(0);
    }
  });

  it('puts the player off on the bearing the ship was sighted on, as they sailed', () => {
    const enc = devEncounter('freighter', devAt, 40 * DEG);
    const layout = layoutArena(enc, devAt, OPEN_LAKE);
    const p = layout.player;
    expect(Math.hypot(p.x, p.z)).toBeCloseTo(650, 0);
    // The ship is on the player's bearing.
    const b = Math.atan2(0 - p.x, -(0 - p.z));
    expect(Math.cos(b - enc.bearing)).toBeCloseTo(1, 5);
    expect(p.heading).toBe(enc.playerHeading);
    expect(layout.ships[0]?.pose).toMatchObject({ x: 0, z: 0 });
    // The convoy's consort sits astern of the freighter.
    const convoy = layoutArena(devEncounter('convoy', devAt, 0), devAt, OPEN_LAKE);
    expect(convoy.ships).toHaveLength(3);
  });
});

describe('arena land', () => {
  it('the default check point is open water', () => {
    expect(isWater(geo, devAt)).toBe(true);
    const land = sampleArenaLand(geo, arenaFrame(devAt), 900);
    expect(land.allWater).toBe(true);
  });

  it('samples the chart land mask the same as isWater', () => {
    // Off Two Harbors, where the North Shore runs through the arena.
    const at = geo.projection.geoToChart({ lat: 47.0, lon: -91.62 });
    const frame = arenaFrame(at);
    const land = sampleArenaLand(geo, frame, ARENA_HALF_M);
    expect(land.allWater).toBe(false);
    let agree = 0;
    let total = 0;
    for (let x = -1400; x <= 1400; x += 97) {
      for (let z = -1400; z <= 1400; z += 101) {
        total++;
        if (land.isLand(x, z) === !isWater(geo, zoneToChart({ x, z }, frame))) agree++;
      }
    }
    // Cells are 25 m; points near the shore can fall either side.
    expect(agree / total).toBeGreaterThan(0.97);
  });

  it('moves an arena met against the shore out into clear water', () => {
    const at = geo.projection.geoToChart({ lat: 47.0, lon: -91.62 });
    const centre = clearArenaCentre(geo, at, 900);
    expect(distance(centre, at)).toBeGreaterThan(0);
    expect(distance(centre, at)).toBeLessThan(20_000);
    const land = sampleArenaLand(geo, arenaFrame(centre), 900);
    expect(land.allWater).toBe(true);
    // Open water stays where it is.
    expect(clearArenaCentre(geo, devAt, 900)).toEqual(devAt);
  });

  it('draws coast silhouettes with the land on their inland side', () => {
    const at = geo.projection.geoToChart({ lat: 46.9, lon: -91.4 });
    const frame = arenaFrame(at);
    const runs = coastRuns(geo, frame);
    expect(runs.length).toBeGreaterThan(0);
    let inland = 0;
    let n = 0;
    for (const r of runs) {
      for (const p of r.points) {
        expect(Math.hypot(p.x, p.z)).toBeLessThanOrEqual(6000);
        n++;
        const c: Chart = zoneToChart({ x: p.x + p.nx * 30, z: p.z + p.nz * 30 }, frame);
        if (!isWater(geo, c)) inland++;
      }
    }
    expect(n).toBeGreaterThan(50);
    expect(inland / n).toBeGreaterThan(0.85);
    // An island too: the Apostles from off Sand Island.
    const off = arenaFrame(geo.projection.geoToChart({ lat: 47.05, lon: -90.98 }));
    const isl = coastRuns(geo, off).filter((r) => r.ringId.startsWith('island'));
    expect(isl.length).toBeGreaterThan(0);
    const q = isl[0]?.points[0];
    if (q)
      expect(isWater(geo, zoneToChart({ x: q.x + q.nx * 30, z: q.z + q.nz * 30 }, off))).toBe(
        false,
      );
    expect(chartToZone(off.origin, off)).toEqual({ x: 0, z: -0 });
  });

  it('keeps each silhouette on its own land, never out over the water beyond it', () => {
    // Among the Apostles, where Sand, York and Eagle islands are narrower than a full
    // profile: their back slopes used to stand out over the lake as a dark wall.
    const frame = arenaFrame(geo.projection.geoToChart({ lat: 46.96, lon: -90.98 }));
    const runs = coastRuns(geo, frame);
    let over = 0;
    let n = 0;
    let narrowed = 0;
    for (const r of runs) {
      for (const p of r.points) {
        n++;
        if (p.inlandM < p.heightM * BACK_INLAND) narrowed++;
        // The back slope's foot, a little short of it so a shore's own wobble doesn't count.
        const reach = p.inlandM * 0.9;
        const c = zoneToChart({ x: p.x + p.nx * reach, z: p.z + p.nz * reach }, frame);
        if (isWater(geo, c)) over++;
      }
    }
    expect(n).toBeGreaterThan(200);
    expect(narrowed).toBeGreaterThan(0);
    expect(over / n).toBeLessThan(0.02);
  });

  it('draws no coast along the edge where the chart data was cut off', () => {
    // The lake ring's straight eastern edge (chart x ≈ 83.5 km) is open lake, not shore.
    const ring = geo.water.points;
    const east = Math.max(...ring.map((p) => p.x));
    const frame = arenaFrame({ x: east - 2000, y: 20_000 });
    const edgeX = chartToZone({ x: east, y: 0 }, frame).x;
    const ends = ring.filter((p) => p.x === east).map((p) => chartToZone(p, frame).z);
    expect(ends.length).toBe(2);
    // Only the real shores that meet it at its two ends may come near it.
    const along = coastRuns(geo, frame).flatMap((r) =>
      r.points.filter((p) => edgeX - p.x < 50 && ends.every((z) => Math.abs(p.z - z) > 500)),
    );
    expect(along).toEqual([]);
  });
});

describe('arena steering', () => {
  it('two steamers meeting end on both give way to starboard and pass clear', () => {
    const a = ship('ship.package_steamer', 0, 900, 0);
    const b = ship('ship.ore_freighter', 20, -900, Math.PI);
    let closest = Infinity;
    run([a, b], 240, undefined, OPEN_LAKE, () => {
      closest = Math.min(closest, Math.hypot(a.x - b.x, a.z - b.z));
    });
    expect(closest).toBeGreaterThan((a.lengthM + b.lengthM) / 2);
    expect(closest).toBeGreaterThan(PASSING_MARGIN_M);
    // And both came back to their courses after.
    expect(Math.cos(a.heading - 0)).toBeGreaterThan(0.95);
    expect(Math.cos(b.heading - Math.PI)).toBeGreaterThan(0.95);
  });

  it('gives way to the player standing on across its bow', () => {
    const tug = ship('ship.fish_tug', -500, 0, Math.PI / 2);
    const player: Traffic = { x: 0, z: 400, vx: 0, vz: -4, lengthM: 30 };
    let closest = Infinity;
    run([tug], 150, player, OPEN_LAKE, () => {
      closest = Math.min(closest, Math.hypot(tug.x - player.x, tug.z - player.z));
    });
    expect(closest).toBeGreaterThan(30);
  });

  it('steers clear of the shore it is heading for', () => {
    const at = geo.projection.geoToChart({ lat: 46.99, lon: -91.62 });
    const frame = arenaFrame(at);
    const land = sampleArenaLand(geo, frame, ARENA_HALF_M + 400);
    const start = waterSpotOn(land);
    const heading = shoreHeadingToward(land, start);
    const s = ship('ship.package_steamer', start.x, start.z, heading);
    let ashore = false;
    run([s], 180, undefined, land, () => {
      // Past the arena's edge the voyage has resumed; the grid ends a little beyond it.
      const inside = Math.max(Math.abs(s.x), Math.abs(s.z)) < ARENA_HALF_M;
      if (inside && land.isLand(s.x, s.z)) ashore = true;
    });
    expect(ashore).toBe(false);
  });

  it('keeps an ore freighter bow in the water when she runs for the shore', () => {
    const at = geo.projection.geoToChart({ lat: 46.99, lon: -91.62 });
    const frame = arenaFrame(at);
    const land = sampleArenaLand(geo, frame, ARENA_HALF_M + 400);
    const start = waterSpotOn(land);
    const heading = shoreHeadingToward(land, start);
    const s = ship('ship.ore_freighter', start.x, start.z, heading);
    s.helm.deepDraft = true;
    s.helm.orders = { mode: 'flee', kn: s.helm.serviceKn };
    run([s], 180, undefined, land);
    const bow = bowPoint(s);
    expect(land.isLand(bow.x, bow.z)).toBe(false);
    expect(probesOnLand(land, true, s.x, s.z, s.heading, s.lengthM)).toBe(false);
  });

  it('pushes a freighter already on the bank back into the lake', () => {
    const at = geo.projection.geoToChart({ lat: 46.99, lon: -91.62 });
    const frame = arenaFrame(at);
    const land = sampleArenaLand(geo, frame, ARENA_HALF_M + 400);
    const start = waterSpotOn(land);
    const heading = shoreHeadingToward(land, start);
    let edge = { ...start };
    for (let n = 0; n < 80; n++) {
      const next = {
        x: edge.x + Math.sin(heading) * 25,
        z: edge.z - Math.cos(heading) * 25,
      };
      if (land.isLand(next.x, next.z)) break;
      edge = next;
    }
    const s = ship('ship.ore_freighter', edge.x, edge.z, heading);
    s.helm.deepDraft = true;
    s.helm.speedKn = 4;
    s.vx = Math.sin(heading) * 2;
    s.vz = -Math.cos(heading) * 2;
    expect(probesOnLand(land, true, s.x, s.z, s.heading, s.lengthM)).toBe(true);
    const inland0 = Math.sin(heading) * (s.x - start.x) - Math.cos(heading) * (s.z - start.z);
    for (let i = 0; i < 20; i++) {
      const prev = { x: s.x, z: s.z };
      separateSteeredFromLand(s, land, prev);
    }
    expect(probesOnLand(land, true, s.x, s.z, s.heading, s.lengthM)).toBe(false);
    const inland1 = Math.sin(heading) * (s.x - start.x) - Math.cos(heading) * (s.z - start.z);
    expect(inland1).toBeLessThan(inland0 + 1);
  });

  it('the hunting cutter runs down a ship hove to', () => {
    const cutter = ship('ship.cutter_morrill', 0, 0, 0, true);
    const player: Traffic = { x: 600, z: 300, vx: 0, vz: 0, lengthM: 30 };
    let caught = false;
    run([cutter], 120, player, OPEN_LAKE, () => {
      if (Math.hypot(cutter.x - player.x, cutter.z - player.z) < CAUGHT_RANGE_M) caught = true;
    });
    expect(caught).toBe(true);
  });

  it('a derelict lies still', () => {
    const r = record('ship.schooner_barge');
    const wreck: SteeredShip = {
      x: 0,
      z: 0,
      vx: 0,
      vz: 0,
      heading: 1,
      lengthM: r.lengthM,
      helm: createHelm(r, 1, 0),
    };
    run([wreck], 30);
    expect(Math.hypot(wreck.x, wreck.z)).toBe(0);
    expect(wreck.helm.state).toBe('stopped');
  });
});

describe('arena rules', () => {
  const inputs = (x: number, z: number, ships: ArenaInputs['ships'] = []): ArenaInputs => ({
    player: { x, z },
    ships,
    lookHeld: false,
    chartPressed: false,
  });

  it('sailing off the edge goes back to the chart', () => {
    const r = createArenaRun(devEncounter('freighter', devAt, 0));
    stepArenaRun(r, inputs(0, -1400), 0.1);
    expect(r.result).toBeUndefined();
    expect(arenaStatus(r, inputs(0, -1400))).toContain('Sail on for the chart');
    stepArenaRun(r, inputs(0, -ARENA_HALF_M - 1), 0.1);
    expect(r.result).toBe('left');
  });

  it('a wreck, once looked over, says there is nothing aboard to board', () => {
    const r = createArenaRun(devEncounter('derelict', devAt, 0));
    const near = inputs(0, 100, [{ id: 'dev.derelict', x: 0, z: 0, hunting: false }]);
    for (let t = 0; t < LOOK_HOLD_S + 0.2; t += 0.1)
      stepArenaRun(r, { ...near, lookHeld: true }, 0.1);
    expect(arenaStatus(r, near).join(' ')).toContain('nothing aboard to board');
  });

  it('looking a ship over resolves the encounter', () => {
    const r = createArenaRun(devEncounter('steamer', devAt, 0));
    const near = inputs(0, 100, [{ id: 'dev.steamer', x: 0, z: 0, hunting: false }]);
    expect(arenaStatus(r, near)).toContain('Hold F to look her over');
    for (let t = 0; t < LOOK_HOLD_S + 0.2; t += 0.1)
      stepArenaRun(r, { ...near, lookHeld: true }, 0.1);
    expect(r.resolved).toBe(true);
    stepArenaRun(r, inputs(ARENA_HALF_M + 5, 0), 0.1);
    expect(r.result).toBe('resolved');
  });

  it('a hunting cutter locks the chart and holds the edge until shaken off', () => {
    const r = createArenaRun(devEncounter('cutter', devAt, 0, true));
    const hunter = { id: 'dev.cutter', x: 0, z: -ARENA_HALF_M + 400, hunting: true };
    const atEdge = { ...inputs(0, -ARENA_HALF_M - 2, [hunter]), chartPressed: true };
    stepArenaRun(r, atEdge, 0.1);
    expect(r.pursued).toBe(true);
    expect(r.result).toBeUndefined();
    expect(arenaStatus(r, atEdge)).not.toContain('Sail on for the chart');
    // Out of range, and away.
    stepArenaRun(r, inputs(0, -ARENA_HALF_M - 2, [{ ...hunter, z: 0 }]), 0.1);
    expect(r.result).toBe('left');
    // Caught close aboard.
    const c = createArenaRun(devEncounter('cutter', devAt, 0, true));
    stepArenaRun(c, inputs(0, 0, [{ ...hunter, z: 20 }]), 0.1);
    expect(c.result).toBe('caught');
  });

  it('lets a ship that keeps pulling away from the cutter off the edge', () => {
    const r = createArenaRun(devEncounter('cutter', devAt, 0, true));
    const law = { locked: true, captured: false };
    const at = (playerZ: number, hunterZ: number): ArenaInputs => ({
      ...inputs(0, playerZ, [{ id: 'dev.cutter', x: 0, z: hunterZ, hunting: true }]),
      law,
    });
    // Neck and neck: the edge holds.
    for (let t = 0; t < 10; t += 0.5) stepArenaRun(r, at(-1400 - t, -900 - t), 0.5);
    expect(r.edgeOpen).toBe(false);
    stepArenaRun(r, at(-ARENA_HALF_M - 2, -1000), 0.5);
    expect(r.result).toBeUndefined();
    // Pulling away for a few seconds: it opens, and sailing off it leaves the arena.
    const g = createArenaRun(devEncounter('cutter', devAt, 0, true));
    for (let t = 0; t <= OPENING_HOLD_S; t += 0.5) stepArenaRun(g, at(-1400 - t, -900 + t), 0.5);
    expect(g.edgeOpen).toBe(true);
    expect(arenaStatus(g, at(-1450, -890))).toContain('Pulling away: sail on for the chart');
    stepArenaRun(g, at(-ARENA_HALF_M - 2, -880), 0.5);
    expect(g.result).toBe('left');
    // She closes again before you reach it: it holds once more.
    const c = createArenaRun(devEncounter('cutter', devAt, 0, true));
    for (let t = 0; t <= OPENING_HOLD_S; t += 0.5) stepArenaRun(c, at(-1400, -900 + t), 0.5);
    stepArenaRun(c, at(-1400, -1000), 0.5);
    expect(c.edgeOpen).toBe(false);
  });

  it('a squall is ridden out', () => {
    const r = createArenaRun(devEncounter('squall', devAt, 0));
    for (let t = 0; t < SQUALL_RIDE_S + 0.5; t += 0.5) stepArenaRun(r, inputs(0, 0), 0.5);
    expect(r.resolved).toBe(true);
    expect(arenaStatus(r, inputs(0, 0))).toContain('Squall passed');
  });
});

describe('arena weather frame', () => {
  it('samples the weather sim at the encounter point, in the lake-wide frame', async () => {
    const { ChartProjection, zoneToChart: z2c } = await import('../src/core/coords');
    const { arenaWeatherFrame } = await import('../src/sim/arena/arena');
    const frame = arenaFrame(devAt);
    const weather = arenaWeatherFrame(geo, frame);
    const world = new ChartProjection();
    // A point 1 km east of the arena centre lands at the same place on the globe in both.
    const a = geo.projection.chartToGeo(zoneToChart({ x: 1000, z: 0 }, frame));
    const b = world.chartToGeo(z2c({ x: 1000, z: 0 }, weather));
    expect(Math.abs(a.lat - b.lat)).toBeLessThan(0.001);
    expect(Math.abs(a.lon - b.lon)).toBeLessThan(0.002);
    expect(b.lat).toBeCloseTo(DEV_ARENA_AT_GEO.lat, 1);
  });
});
