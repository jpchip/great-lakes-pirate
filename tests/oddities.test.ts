import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import eventsJson from '../data/events.json';
import islandsJson from '../data/islands.json';
import { eventsFileSchema } from '../data/schemas/events';
import { chartToZone } from '../src/core/coords';
import { SECONDS_PER_GAME_DAY } from '../src/core/time';
import {
  FULL_MOON_RULES,
  funkEffects,
  funkNow,
  GRIGG,
  grantFunk,
  ODDITIES,
  radiusZoneM,
  recordMeeting,
  whyNot,
  type MeetingNow,
} from '../src/sim/oddities/grigg';
import { odditiesStateSchema, type OdditiesState } from '../src/sim/oddities/state';
import { createEventsState, eventTalk, fireEvent, EVENTS } from '../src/sim/events/events';
import { worldChart } from '../src/sim/discovery/discovery';
import { landDistanceM, placeZoneIslands } from '../src/sim/islands/on-foot';
import { loadZoneTerrain } from '../src/sim/terrain/load';
import { manifestFrame } from '../src/sim/terrain/zones';
import { calendarDate } from '../src/core/time';
import { fullMoonNight, lunation, nextFullMoonNight } from '../src/sim/weather/celestial';
import { createWorldState, worldStateSchema } from '../src/sim/world-state';

const HOUR = 3600;

describe('the saloon rumor', () => {
  it('is told only at La Pointe, not across the region', () => {
    const def = EVENTS.events.find((e) => e.id === 'event.old_grigg_rumor');
    if (!def) throw new Error('no rumor event');
    const state = createEventsState(0);
    const world = { now: 0, hideouts: [] } as unknown as Parameters<typeof fireEvent>[1];
    fireEvent(state, world, def, { port: 'port.la_pointe', region: 'region.apostles' }, () => 0.5);
    const talk = eventTalk(state, 10, (_ev, t) => t);
    expect(talk).toHaveLength(1);
    expect(talk[0]?.port).toBe('port.la_pointe');
  });
});

/** A run's day 0 is May 13 1900 with the moon about 98% full (plan: the e2e's `?day=0&hour=22`). */
const nightOfDay0 = 22 * HOUR;

describe('the full-moon night', () => {
  it('holds on the first night of a run, the moon high and bright', () => {
    expect(fullMoonNight(nightOfDay0, FULL_MOON_RULES)).toBe(true);
  });

  it('does not hold by day, or on a night with a thin moon', () => {
    expect(fullMoonNight(12 * HOUR, FULL_MOON_RULES)).toBe(false);
    expect(fullMoonNight(2 * SECONDS_PER_GAME_DAY + nightOfDay0, FULL_MOON_RULES)).toBe(false);
  });

  it('finds the next one from any time', () => {
    const t = nextFullMoonNight(0, FULL_MOON_RULES);
    expect(t).toBeDefined();
    expect(fullMoonNight(t ?? 0, FULL_MOON_RULES)).toBe(true);
    // Later, when day 0's has gone by, there is still another within a few game days.
    const later = nextFullMoonNight(SECONDS_PER_GAME_DAY * 2, FULL_MOON_RULES);
    expect(later).toBeDefined();
    expect((later ?? 0) - SECONDS_PER_GAME_DAY * 2).toBeLessThan(SECONDS_PER_GAME_DAY * 6);
  });

  it('counts the moon cycles', () => {
    const a = lunation(calendarDate(0));
    const b = lunation(calendarDate(10 * SECONDS_PER_GAME_DAY));
    expect(b).toBeGreaterThan(a);
    // Four game days is about one cycle; two are within one.
    expect(lunation(calendarDate(0.1 * SECONDS_PER_GAME_DAY))).toBe(a);
  });
});

const ready: MeetingNow = {
  fromAnchor: true,
  anchorDistM: 5,
  boatDistM: 12,
  speed: 0,
  fullMoon: true,
  cloud01: 0.1,
  rain01: 0,
  lunation: 7,
  lastLunation: undefined,
  blocked: false,
};

describe('when Old Grigg surfaces', () => {
  it('does for a still boat in the cove on a clear full-moon night', () => {
    expect(whyNot(ready)).toBeUndefined();
  });

  it.each([
    ['not at anchor', { fromAnchor: false }],
    ['anchor too far', { anchorDistM: radiusZoneM() + 1 }],
    ['boat too far', { boatDistM: radiusZoneM() + 1 }],
    ['moving', { speed: 2 }],
    ['no full moon', { fullMoon: false }],
    ['clouded over', { cloud01: 0.9 }],
    ['raining', { rain01: 0.6 }],
    ['already met this moon', { lastLunation: 7 }],
    ['busy', { blocked: true }],
  ] as const)('refuses: %s', (why, patch) => {
    expect(whyNot({ ...ready, ...patch })).toBe(why);
  });

  it('comes again on the next moon', () => {
    expect(whyNot({ ...ready, lastLunation: 6 })).toBeUndefined();
  });
});

describe('the funk', () => {
  const fresh = (): OdditiesState => ({});

  it('starts at level one and lasts the days the rules give', () => {
    const s = fresh();
    expect(grantFunk(s, 1000, 3, false).level).toBe(1);
    const f = funkNow(s, 1000);
    expect(f?.level).toBe(1);
    expect(f?.until).toBe(1000 + ODDITIES.rules.funkDays * SECONDS_PER_GAME_DAY);
    expect(funkNow(s, f?.until ?? 0)).toBeUndefined();
  });

  it('deepens on each meeting while it clings, up to the cap', () => {
    const s = fresh();
    let t = 0;
    for (let i = 1; i <= 5; i++) {
      grantFunk(s, t, i, false);
      t += SECONDS_PER_GAME_DAY;
    }
    expect(funkNow(s, t - SECONDS_PER_GAME_DAY)?.level).toBe(ODDITIES.rules.maxLevel);
  });

  it('starts over once it has worn off', () => {
    const s = fresh();
    grantFunk(s, 0, 1, false);
    grantFunk(s, 10 * SECONDS_PER_GAME_DAY, 2, false);
    expect(funkNow(s, 10 * SECONDS_PER_GAME_DAY)?.level).toBe(1);
  });

  it('shows a stat out of ten that flattery adds one to', () => {
    const plain = fresh();
    grantFunk(plain, 0, 1, false);
    const sweet = fresh();
    grantFunk(sweet, 0, 1, true);
    expect(funkNow(plain, 0)?.stat).toBe(3);
    expect(funkNow(sweet, 0)?.stat).toBe(4);
    for (const s of [plain, sweet]) expect(funkNow(s, 0)?.stat).toBeLessThanOrEqual(10);
  });

  it('is mostly useless: five percent on the oars, and gulls', () => {
    expect(funkEffects(1).rowMul).toBeCloseTo(1.05);
    expect(funkEffects(1).gullMul).toBe(2);
    expect(funkEffects(3).gullMul).toBe(4);
  });

  it('has gulls circle you: three, five, then eight, and none beyond the cap', () => {
    expect([1, 2, 3].map((l) => funkEffects(l).gulls)).toEqual([3, 5, 8]);
    expect(funkEffects(9).gulls).toBe(8);
  });

  it('a meeting you rowed away from leaves no funk but uses up the moon', () => {
    const s = fresh();
    recordMeeting(s, 9);
    expect(funkNow(s, 0)).toBeUndefined();
    expect(s.grigg?.lastLunation).toBe(9);
  });

  it('survives the save: the world state keeps it', () => {
    const w = createWorldState('grigg');
    w.oddities = { grigg: { visits: 2, lastLunation: 4, sweet: true } };
    grantFunk(w.oddities, 100, 4, true);
    const back = worldStateSchema.parse(JSON.parse(JSON.stringify(w)));
    expect(back.oddities).toEqual(w.oddities);
    expect(odditiesStateSchema.parse(back.oddities).grigg?.funk?.level).toBe(1);
  });
});

describe('oddities.json', () => {
  const events = eventsFileSchema.parse(eventsJson);
  const ids = new Set(events.events.map((e) => e.id));

  it('names events that exist, and islands that exist', () => {
    for (const id of [GRIGG.event, GRIGG.againEvent, GRIGG.paperEvent]) expect(ids).toContain(id);
    expect((islandsJson as { id: string }[]).map((i) => i.id)).toContain(GRIGG.island);
  });

  it('plays both scenes with the three answers the code listens for', () => {
    for (const id of [GRIGG.event, GRIGG.againEvent]) {
      const def = events.events.find((e) => e.id === id);
      expect(def?.channels).toEqual(['scene']);
      expect(def?.draw).toBe(false);
      expect(def?.choices?.map((c) => c.id)).toEqual(['nip', 'flatter', 'row']);
    }
  });

  it('keeps the saloon rumor to La Pointe, and out of the draw for those who have met him', () => {
    const def = events.events.find((e) => e.id === 'event.old_grigg_rumor');
    expect(def?.ports).toEqual(['port.la_pointe']);
    expect(def?.rumorAtPort).toBe(true);
    expect(def?.triggers.flags?.none).toContain('flag.met_grigg');
  });
});

const dir = join(__dirname, '..', 'public', 'world', 'apostles');
const baked =
  existsSync(join(dir, 'manifest.json')) &&
  existsSync(join(dir, 'height', '0-0.bin')) &&
  readFileSync(join(dir, 'height', '0-0.bin')).byteLength > 200;

describe('the cove in the baked terrain', () => {
  it.skipIf(!baked)(
    'is open water, deep enough to anchor a schooner in',
    async () => {
      const read = async (path: string) => new Uint8Array(readFileSync(join(dir, path)));
      const zone = await loadZoneTerrain(read);
      const frame = manifestFrame(zone.manifest);
      const at = chartToZone(worldChart(GRIGG.at), frame);
      const r = radiusZoneM();
      // The middle and a ring round it: water, not shoal.
      for (const [dx, dz] of [
        [0, 0],
        [r / 2, 0],
        [-r / 2, 0],
        [0, r / 2],
        [0, -r / 2],
      ] as const) {
        expect(zone.terrain.heightAt(at.x + dx, at.z + dz)).toBeLessThan(-2.5);
      }
    },
    120_000,
  );

  it.skipIf(!baked)(
    'has Cat Island close enough to launch the boat from the anchor',
    async () => {
      const read = async (path: string) => new Uint8Array(readFileSync(join(dir, path)));
      const zone = await loadZoneTerrain(read);
      const frame = manifestFrame(zone.manifest);
      const at = chartToZone(worldChart(GRIGG.at), frame);
      const placed = placeZoneIslands(
        zone.manifest.zone,
        zone.manifest.islands ?? [],
        (x, z) => zone.terrain.heightAt(x, z),
        frame,
      );
      const cat = placed.find((i) => i.id === GRIGG.island);
      const land = cat?.land;
      if (!land) throw new Error('Cat Island has no land');
      // The same reach `island-ashore` gives an island's ground (ISLAND_PAD_M), in zone meters.
      expect(landDistanceM(land, at.x, at.z)).toBeLessThanOrEqual(160);
    },
    120_000,
  );
});
