import { describe, expect, it } from 'vitest';
import eventsJson from '../data/events.json';
import islandsJson from '../data/islands.json';
import { SECONDS_PER_GAME_DAY } from '../src/core/time';
import {
  ALONGSIDE_KN,
  approach,
  bayIced,
  nightSchooner,
  schoonerDue,
} from '../src/sim/economy/night-schooner';
import { nightOf } from '../src/sim/economy/smuggler';
import type { PlacedResident } from '../src/sim/islands/on-foot';
import { talkFor, withTalkAfter } from '../src/sim/islands/talk';
import { gameEconomy } from '../src/sim/economy/defs';
import { SHIP_RECORDS } from '../src/sim/sailing/ships';

const def = nightSchooner();
const D = SECONDS_PER_GAME_DAY;
/** Eleven at night on game day `d`: well after dark. */
const lateOn = (d: number): number => d * D + 23 * 3600;
/** One in the morning on game day `d`. */
const smallHours = (d: number): number => d * D + 3600;

describe('the dark schooner in East Bay: her nights', () => {
  it('lies in the bay one night in three', () => {
    const due = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((d) => schoonerDue(def, lateOn(d), []));
    expect(due).toEqual([1, 4, 7, 10]);
  });

  it('keeps her night past midnight', () => {
    expect(schoonerDue(def, smallHours(2), [])).toBe(schoonerDue(def, lateOn(1), []));
    expect(nightOf(smallHours(2))).toBe(nightOf(lateOn(1)));
  });

  it('is gone by day', () => {
    expect(schoonerDue(def, 4 * D + 12 * 3600, [])).toBe(false);
  });

  it('never returns once dealt with or asked', () => {
    expect(schoonerDue(def, lateOn(4), ['flag.east_bay_dealt'])).toBe(false);
    expect(schoonerDue(def, lateOn(4), ['flag.east_bay_asked'])).toBe(false);
    expect(schoonerDue(def, lateOn(4), ['flag.something_else'])).toBe(true);
  });

  it('is not there when the bay is iced', () => {
    const iced = [...Array(120).keys()].filter((d) => bayIced(lateOn(d)));
    expect(iced.length).toBeGreaterThan(0);
    for (const d of iced) expect(schoonerDue(def, lateOn(d), [])).toBe(false);
  });

  it("is there the night before Ole Johnson's schooner line", () => {
    // Ole's talk is a line a day in turn (`residentLine`); the schooner line is the third.
    const ole = islandsJson
      .flatMap((i) => (i as { onFoot?: { residents?: unknown[] } }).onFoot?.residents ?? [])
      .find((r) => (r as { id: string }).id === 'ole_johnson') as
      { talk: string[]; after: { replaces: number; flag: string }[] } | undefined;
    expect(ole?.talk[2]).toMatch(/East Bay/);
    for (const d of [2, 5, 8, 11, 14, 17]) {
      expect(d % 3).toBe(2);
      expect(schoonerDue(def, smallHours(d), [])).toBe(true);
    }
    for (const a of ole?.after ?? []) expect(a.replaces).toBe(2);
    expect(ole?.after.map((a) => a.flag).sort()).toEqual([...def.doneFlags].sort());
  });
});

describe('the dark schooner: your approach', () => {
  it('is out of sight past the notice range', () => {
    expect(approach(def, def.noticeM + 1, 5, false)).toBe('far');
  });

  it('is seen dark from a distance', () => {
    expect(approach(def, def.noticeM - 10, 5, false)).toBe('seen');
    expect(approach(def, def.noticeM - 10, 5, true)).toBe('seen');
  });

  it('spooks at a lit lantern close in', () => {
    expect(approach(def, def.spookM - 1, 1, true)).toBe('spooked');
  });

  it('offers F only dark, slow and alongside', () => {
    expect(approach(def, 60, ALONGSIDE_KN, false)).toBe('alongside');
    expect(approach(def, 60, ALONGSIDE_KN + 1, false)).toBe('near');
    expect(approach(def, 60, 0, true)).toBe('spooked');
    expect(approach(def, 200, 0, false)).toBe('near');
  });
});

describe('the dark schooner: her data', () => {
  const eco = gameEconomy();

  it('sells a good that exists, as a lot worth more than it costs', () => {
    const good = eco.goods.get(def.cargo.good);
    expect(good).toBeDefined();
    const smugglerPrice = good?.smugglerPriceCents ?? 0;
    expect(def.cargo.costCents / def.cargo.cu).toBeLessThan(smugglerPrice);
  });

  it('lets you buy the barrels after asking', () => {
    const events = (eventsJson as { events: { id: string; choices?: { id: string }[] }[] }).events;
    const first = events.find((e) => e.id === def.event);
    const then = events.find((e) => e.id === def.followEvent);
    expect(first?.choices?.map((c) => c.id)).toEqual(
      expect.arrayContaining([def.buyChoice, def.askChoice]),
    );
    expect(then?.choices?.map((c) => c.id)).toContain(def.buyChoice);
  });

  it('is drawn as an NPC ship class', () => {
    expect(SHIP_RECORDS.find((r) => r.id === def.classId)?.role).toBe('npc');
  });
});

describe('Ole Johnson after the schooner', () => {
  const ole = (after: PlacedResident['after']): PlacedResident => ({
    id: 'ole_johnson',
    name: 'Ole Johnson',
    kind: 'farmer',
    type: 'npc.farmer',
    route: [],
    talk: ['one', 'two', 'schooner'],
    ...(after ? { after } : {}),
  });
  const after = [
    { flag: 'flag.a', replaces: 2, line: 'dealt' },
    { flag: 'flag.b', replaces: 2, line: 'asked' },
  ];

  it('keeps his lines with no flag set', () => {
    expect(talkFor(ole(after), [])).toEqual(['one', 'two', 'schooner']);
    expect(talkFor(ole(undefined), ['flag.a'])).toEqual(['one', 'two', 'schooner']);
  });

  it('swaps only the schooner line when a flag is set', () => {
    expect(talkFor(ole(after), ['flag.b'])).toEqual(['one', 'two', 'asked']);
    expect(talkFor(ole(after), ['flag.a', 'flag.b'])).toEqual(['one', 'two', 'dealt']);
  });

  it('ignores a line past the end of his talk', () => {
    expect(talkFor(ole([{ flag: 'flag.a', replaces: 9, line: 'x' }]), ['flag.a'])).toEqual([
      'one',
      'two',
      'schooner',
    ]);
  });

  it('hands back the same island when nobody has anything to swap', () => {
    const island = { residents: [ole(undefined)] };
    expect(withTalkAfter(island, ['flag.a'])).toBe(island);
    expect(withTalkAfter({ residents: [ole(after)] }, ['flag.a']).residents[0]?.talk[2]).toBe(
      'dealt',
    );
  });
});
