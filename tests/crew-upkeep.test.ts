import { describe, expect, it } from 'vitest';
import { EventBus } from '../src/core/events';
import { SECONDS_PER_GAME_DAY } from '../src/core/time';
import { attachCrew } from '../src/gameplay/crew';
import type { GameContext, GameEvents } from '../src/modes/context';
import { CREW, fullCrew } from '../src/sim/crew/crew';
import { defaultShipState } from '../src/sim/shipyard/shipyard';
import { createWorldState } from '../src/sim/world-state';

/** The crew's wages, food and walking off (plan 05 §28.3). */

const DAY = SECONDS_PER_GAME_DAY;

const setup = (classId = 'ship.t2_schooner') => {
  const state = createWorldState('crew-upkeep');
  state.environment.clock.gameSeconds = 5 * DAY;
  state.player.ship = { ...defaultShipState(), classId };
  state.player.purse = 10_000;
  const events = new EventBus<GameEvents>();
  const ctx = { state, events } as unknown as GameContext;
  const notices: string[] = [];
  const walked: GameEvents['CrewWalkedOff'][] = [];
  events.on('CrewWalkedOff', (e) => walked.push(e));
  const at: { port: string | undefined } = { port: undefined };
  const crew = attachCrew({ ctx, notice: (t) => notices.push(t), dockedAt: () => at.port });
  const run = (days: number) => {
    const steps = Math.round((days * DAY) / 600);
    for (let i = 0; i < steps; i++) {
      state.environment.clock.gameSeconds += 600;
      events.emit('WorldTick', { gameSeconds: state.environment.clock.gameSeconds });
    }
  };
  events.emit('WorldTick', { gameSeconds: state.environment.clock.gameSeconds });
  return { state, crew, notices, run, walked, at, events };
};

describe('crew upkeep', () => {
  it('eats provisions from the lockers as days pass', () => {
    const { state, run } = setup();
    state.player.crew = fullCrew('green', 2, state.environment.clock.gameSeconds, 'port.duluth');
    state.player.stores['store.provisions'] = 6 * 3;
    run(2);
    // Six hands, two days: twelve rations, the open day still burning.
    expect(state.player.stores['store.provisions']).toBeLessThanOrEqual(6);
    expect(state.player.crew?.hungrySince).toBeUndefined();
  });

  it('pays the wages owed when docking, and says how much', () => {
    const { state, crew, run } = setup();
    state.player.crew = fullCrew('green', 2, state.environment.clock.gameSeconds, 'port.duluth');
    state.player.stores['store.provisions'] = 80;
    run(3);
    crew.dock('port.duluth');
    // Six green hands at 50 cents, three days.
    expect(crew.dockNotes()).toEqual(['Paid the crew $9.00 in wages.']);
    expect(state.player.purse).toBe(10_000 - 900);
  });

  it('warns after a day unpaid, and the crew walks off at seven, with a bad name', () => {
    const { state, notices, run, walked } = setup();
    state.player.crew = fullCrew('green', 2, state.environment.clock.gameSeconds, 'port.duluth');
    state.player.stores['store.provisions'] = 80;
    run(2);
    expect(notices.some((n) => n.includes('wages owed'))).toBe(true);
    run(5.2);
    expect(state.player.crew).toBeNull();
    expect(notices.at(-1)).toContain('A week unpaid');
    expect(walked).toEqual([{ port: 'port.duluth', region: expect.any(String), why: 'wages' }]);
    expect(state.player.saloonRep?.['port.duluth']).toBeGreaterThan(
      state.environment.clock.gameSeconds,
    );
  });

  it('walks off a week after the food runs out', () => {
    const { state, notices, run } = setup();
    state.player.crew = fullCrew('green', 2, state.environment.clock.gameSeconds, 'port.duluth');
    for (let d = 0; d < 9; d++) {
      if (state.player.crew) state.player.crew.paidThrough = state.environment.clock.gameSeconds;
      run(1);
    }
    expect(state.player.crew).toBeNull();
    expect(notices.at(-1)).toContain('A week unfed');
  });

  it('pays a crew off with no penalty, and drops it from a hull that takes none', () => {
    const { state, crew, run } = setup();
    state.player.crew = fullCrew('green', 2, state.environment.clock.gameSeconds, 'port.duluth');
    crew.payOff();
    expect(state.player.crew).toBeNull();
    expect(state.player.saloonRep).toBeUndefined();
    state.player.crew = fullCrew('green', 2, state.environment.clock.gameSeconds);
    state.player.ship = { ...defaultShipState() };
    run(0.1);
    expect(state.player.crew).toBeNull();
  });

  it('pays wages as the days pass while docked, so a long stay never runs up a debt', () => {
    const { state, crew, run, at, walked } = setup();
    state.player.crew = fullCrew('green', 2, state.environment.clock.gameSeconds, 'port.duluth');
    state.player.stores['store.provisions'] = 80;
    at.port = 'port.duluth';
    crew.dock('port.duluth');
    run(10);
    expect(walked).toHaveLength(0);
    // Ten days at 6 hands x 50 cents, settled a day at a time as it went.
    expect(state.player.purse).toBeLessThanOrEqual(10_000 - 2700);
    expect(state.player.purse).toBeGreaterThanOrEqual(10_000 - 3000);
    expect(crew.dockNotes()[0]).toMatch(/^Paid the crew \$(2[7-9]|30)\.00 in wages\.$/);
  });

  it('says what is still owed when the purse runs dry while docked', () => {
    const { state, crew, run, at } = setup();
    state.player.crew = fullCrew('green', 2, state.environment.clock.gameSeconds, 'port.duluth');
    state.player.stores['store.provisions'] = 80;
    state.player.purse = 0;
    at.port = 'port.duluth';
    crew.dock('port.duluth');
    run(2);
    expect(crew.dockNotes()[0]).toMatch(/owed .* and you haven't a cent/);
  });

  it('tells the port screen when the crew walked off behind it', () => {
    const { state, crew, run, at, walked } = setup();
    state.player.crew = fullCrew('green', 2, state.environment.clock.gameSeconds, 'port.duluth');
    state.player.stores['store.provisions'] = 80;
    state.player.purse = 0;
    at.port = 'port.duluth';
    crew.dock('port.duluth');
    run(8);
    expect(walked).toHaveLength(1);
    expect(crew.dockNotes().some((l) => l.startsWith('Your crew has gone ashore'))).toBe(true);
  });

  it('keeps a seasoned crew on retainer through the winter, for a quarter of wages', () => {
    const { state, crew } = setup();
    const t = state.environment.clock.gameSeconds;
    state.player.crew = fullCrew('seasoned', 2, t, 'port.duluth');
    state.player.stores['store.provisions'] = 80;
    const winter = 100 * DAY;
    // Six seasoned hands at 80 cents is $4.80 a day; a quarter of it for 100 days.
    expect(crew.retainerQuote(winter)).toEqual({ grade: 'Seasoned hands', costCents: 12_000 });
    state.player.purse = 20_000;
    expect(crew.layUp(true, winter)).toBeUndefined();
    expect(state.player.purse).toBe(8_000);
    expect(state.player.crew).toBeNull();
    // The winter passes with nobody aboard to eat or be owed.
    state.environment.clock.gameSeconds += winter;
    crew.springUp();
    expect(state.player.crew?.hands.map((h) => h.grade)).toEqual(Array(6).fill('seasoned'));
    expect(state.player.crew?.paidThrough).toBe(state.environment.clock.gameSeconds);
    expect(state.player.stores['store.provisions']).toBe(80);
  });

  it('offers no retainer to green hands, and refuses one the purse cannot cover', () => {
    const { state, crew } = setup();
    const t = state.environment.clock.gameSeconds;
    state.player.crew = fullCrew('green', 2, t, 'port.duluth');
    expect(crew.retainerQuote(100 * DAY)).toBeUndefined();
    expect(crew.layUp(true, 100 * DAY)).toMatch(/seasoned or veteran/);
    state.player.crew = fullCrew('veteran', 2, t, 'port.duluth');
    state.player.purse = 100;
    expect(crew.layUp(true, 100 * DAY)).toMatch(/can't cover the retainer/);
    expect(state.player.crew?.hands.map((h) => h.grade)).toEqual(Array(6).fill('veteran'));
    expect(state.player.purse).toBe(100);
  });

  it('pays a crew off with no retainer when laying up without one', () => {
    const { state, crew } = setup();
    state.player.crew = fullCrew('veteran', 2, state.environment.clock.gameSeconds, 'port.duluth');
    expect(crew.layUp(false, 100 * DAY)).toBeUndefined();
    expect(state.player.crew).toBeNull();
    crew.springUp();
    expect(state.player.crew).toBeNull();
  });
});

describe('experience aboard', () => {
  it('green hands become seasoned after 20 game days, and not before', () => {
    const { state, run, at } = setup();
    at.port = 'port.duluth';
    state.player.crew = fullCrew('green', 2, state.environment.clock.gameSeconds, 'port.duluth');
    state.player.stores['store.provisions'] = 1000;
    state.player.purse = 1_000_000;
    run(19);
    expect(state.player.crew?.hands.every((h) => h.grade === 'green')).toBe(true);
    run(2);
    expect(state.player.crew?.hands.every((h) => h.grade === 'seasoned')).toBe(true);
  });
});

describe('experience from fights and storms', () => {
  it('a fight come through and a knockdown ridden out each give every hand experience', () => {
    const { state, events } = setup();
    state.player.crew = fullCrew('green', 2, state.environment.clock.gameSeconds, 'port.duluth');
    events.emit('ArenaExited', { contactId: 'c', result: 'resolved', elapsedS: 60 });
    expect(state.player.crew?.hands.every((h) => h.xp === CREW.xp.perFight)).toBe(true);
    events.emit('ShipKnockedDown', { shipId: undefined, riggingDamage: 1, hullDamage: 1 });
    expect(
      state.player.crew?.hands.every((h) => h.xp === CREW.xp.perFight + CREW.xp.perStorm),
    ).toBe(true);
    events.emit('ArenaExited', { contactId: 'c', result: 'left', elapsedS: 60 });
    expect(state.player.crew?.hands[0]?.xp).toBe(CREW.xp.perFight + CREW.xp.perStorm);
  });
});
