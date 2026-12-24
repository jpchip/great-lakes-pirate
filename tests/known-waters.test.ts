import { describe, expect, it } from 'vitest';
import {
  DEPART_MAX_WIND_KN,
  GATES_NEEDED,
  KNOWN_WATERS_ZONE,
  PLACES_NEEDED,
  departureRefusal,
  knownWatersProgress,
  placesFound,
  recordGate,
  recordPortCall,
  type DepartureFacts,
} from '../src/sim/chart/known-waters';
import type { DiscoveryState } from '../src/sim/discovery/discovery';
import discoveriesJson from '../data/discoveries.json';
import { CREW } from '../src/sim/crew/crew';
import { chartHud } from '../src/ui/chart/model';
import { westernSuperiorChart } from '../src/sim/chart/chart-data';
import { planCourse, PROTOTYPE_SCHOONER } from '../src/sim/chart/voyage';

/** Known waters (plan 03 §30). */

const counted = (discoveriesJson as { places: { id: string; kind: string }[] }).places
  .filter((p) => (p.kind === 'poi' || p.kind === 'wonder') && p.id !== 'poi.quarry_point')
  .map((p) => p.id);

const found = (ids: string[], how: 'sight' | 'survey' = 'sight'): DiscoveryState => ({
  found: Object.fromEntries(ids.map((id) => [id, { at: 0, how }])),
  heard: {},
});

const learned = { places: PLACES_NEEDED, gates: GATES_NEEDED, learned: true };
const fair: DepartureFacts = {
  zoneId: KNOWN_WATERS_ZONE,
  pilot: false,
  progress: learned,
  moored: false,
  aground: false,
  inHarbor: false,
  iceHere: false,
  windKn: 10,
  courseOk: true,
  weather: undefined,
};

describe('known waters', () => {
  it('counts only landmarks and wonders inside the Apostles, ten of sixteen', () => {
    expect(counted).toHaveLength(16);
    expect(counted).not.toContain('poi.quarry_point');
    expect(placesFound(found(counted.slice(0, 9)))).toBe(9);
    expect(placesFound(found(counted.slice(0, 10)))).toBe(10);
    // Coves and shoals, which a survey sells, don't count.
    expect(placesFound(found(['anchorage.nothing', 'shoal.nothing']))).toBe(0);
  });

  it('needs both the places and the gates', () => {
    const ten = found(counted.slice(0, 10));
    expect(knownWatersProgress(ten, { gates: ['a'] }).learned).toBe(false);
    expect(knownWatersProgress(ten, { gates: ['a', 'b'] }).learned).toBe(true);
    expect(knownWatersProgress(found(counted.slice(0, 9)), { gates: ['a', 'b'] }).learned).toBe(
      false,
    );
    expect(knownWatersProgress(undefined, undefined)).toMatchObject({ places: 0, gates: 0 });
  });

  it('a gate counts once, and only after a call at a port since the last', () => {
    let kw = recordGate(undefined, 'entry.west');
    expect(kw.gates).toEqual(['entry.west']);
    // Edge-hopping straight on: no port between, so the next gate doesn't count.
    kw = recordGate(kw, 'entry.north');
    expect(kw.gates).toEqual(['entry.west']);
    kw = recordPortCall(kw);
    kw = recordGate(kw, 'entry.west');
    expect(kw.gates).toEqual(['entry.west']);
    kw = recordPortCall(kw);
    kw = recordGate(kw, 'entry.north');
    expect(kw.gates).toEqual(['entry.west', 'entry.north']);
  });

  it('refuses in the order of the plan, and only in the Apostles', () => {
    expect(departureRefusal(fair)).toBeUndefined();
    expect(departureRefusal({ ...fair, zoneId: 'zone.twin_ports', pilot: false })).toBeUndefined();
    const unlearned = { places: 6, gates: 1, learned: false };
    expect(departureRefusal({ ...fair, progress: unlearned })).toMatch(/6 of 10.*1 of 2/);
    // A lake pilot stands in for the lessons.
    expect(departureRefusal({ ...fair, progress: unlearned, pilot: true })).toBeUndefined();
    expect(departureRefusal({ ...fair, progress: unlearned, moored: true })).toMatch(/know these/);
    expect(departureRefusal({ ...fair, moored: true, aground: true })).toMatch(/Cast off/);
    expect(departureRefusal({ ...fair, aground: true, inHarbor: true })).toMatch(/off the bottom/);
    expect(departureRefusal({ ...fair, inHarbor: true, iceHere: true })).toMatch(/harbor/);
    expect(departureRefusal({ ...fair, iceHere: true, windKn: 40 })).toMatch(/ice/);
    expect(departureRefusal({ ...fair, windKn: DEPART_MAX_WIND_KN })).toMatch(/too hard/);
    const fog = { kind: 'fog' as const, hours: 2, pos: { x: 0, y: 0 } };
    expect(departureRefusal({ ...fair, weather: fog })).toMatch(/Fog on the course/);
    // No course yet: nothing to say about its weather.
    expect(departureRefusal({ ...fair, courseOk: false, weather: fog })).toBeUndefined();
  });

  it('puts the lake pilot in the crew data, weighted to the islands’ ports', () => {
    expect(CREW.perks['hand.lake_pilot']?.name).toBe('Lake pilot');
    for (const port of ['port.bayfield', 'port.la_pointe', 'port.red_cliff'])
      expect(CREW.pools[port]?.perks['hand.lake_pilot'], port).toBeGreaterThan(0);
    expect(CREW.pools['port.duluth']?.perks['hand.lake_pilot']).toBeUndefined();
  });

  it('the chart card sets sail on a look only when she may, and says why when not', () => {
    const base = {
      session: {
        geo: westernSuperiorChart(),
        ship: PROTOTYPE_SCHOONER,
        position: { x: 0, y: 0 },
        heading: 0,
        wind: { from: 0, speedKn: 10 },
        contacts: [],
        waypoints: [],
        course: undefined,
        voyage: undefined,
        lookout: 'threatsAndPrizes' as const,
        timeScale: 1,
        pending: undefined,
        handled: new Set<string>(),
        quietUntil: 0,
      },
      trip: 'look' as const,
      gameSeconds: 8 * 3600,
      backLabel: undefined,
      notice: undefined,
      locked: false,
    };
    const geo = base.session.geo;
    const from = geo.projection.geoToChart({ lat: 47.0, lon: -91.0 });
    const to = geo.projection.geoToChart({ lat: 47.4, lon: -91.0 });
    const session = { ...base.session, position: from, course: planCourse(geo, from, [to]) };
    const ok = chartHud({ ...base, session, departure: { applies: true, refusal: undefined } });
    expect(ok.canSail).toBe(true);
    expect(ok.sailLabel).toBe('Set sail');
    const no = chartHud({
      ...base,
      session,
      departure: { applies: true, refusal: 'Fog on the course. Wait, or plot around it.' },
    });
    expect(no.canSail).toBe(false);
    expect(no.departureText).toMatch(/Fog/);
    // Elsewhere a look can't set sail, as before.
    const elsewhere = chartHud({ ...base, session });
    expect(elsewhere.canSail).toBe(false);
    expect(elsewhere.sailLabel).toMatch(/zone edge/);
  });
});
