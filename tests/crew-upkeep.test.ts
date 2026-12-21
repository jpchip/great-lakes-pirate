import { describe, expect, it } from 'vitest';
import { EventBus } from '../src/core/events';
import { SECONDS_PER_GAME_DAY } from '../src/core/time';
import { attachCrew } from '../src/gameplay/crew';
import type { GameContext, GameEvents } from '../src/modes/context';
import { hireCrew } from '../src/sim/crew/crew';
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
  return { state, crew, notices, run, walked, at };
};

describe('crew upkeep', () => {
  it('eats provisions from the lockers as days pass', () => {
    const { state, run } = setup();
    state.player.crew = hireCrew('green', state.environment.clock.gameSeconds, 'port.duluth');
    state.player.stores['store.provisions'] = 6 * 3;
    run(2);
    // Six hands, two days: twelve rations, the open day still burning.
    expect(state.player.stores['store.provisions']).toBeLessThanOrEqual(6);
    expect(state.player.crew?.hungrySince).toBeUndefined();
  });

  it('pays the wages owed when docking, and says how much', () => {
    const { state, crew, run } = setup();
    state.player.crew = hireCrew('green', state.environment.clock.gameSeconds, 'port.duluth');
    state.player.stores['store.provisions'] = 80;
    run(3);
    crew.dock('port.duluth');
    // Six green hands at 50 cents, three days.
    expect(crew.dockNotes()).toEqual(['Paid the crew $9.00 in wages.']);
    expect(state.player.purse).toBe(10_000 - 900);
  });

  it('warns after a day unpaid, and the crew walks off at seven, with a bad name', () => {
    const { state, notices, run, walked } = setup();
    state.player.crew = hireCrew('green', state.environment.clock.gameSeconds, 'port.duluth');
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
    state.player.crew = hireCrew('green', state.environment.clock.gameSeconds, 'port.duluth');
    for (let d = 0; d < 9; d++) {
      if (state.player.crew) state.player.crew.paidThrough = state.environment.clock.gameSeconds;
      run(1);
    }
    expect(state.player.crew).toBeNull();
    expect(notices.at(-1)).toContain('A week unfed');
  });

  it('pays a crew off with no penalty, and drops it from a hull that takes none', () => {
    const { state, crew, run } = setup();
    state.player.crew = hireCrew('green', state.environment.clock.gameSeconds, 'port.duluth');
    crew.payOff();
    expect(state.player.crew).toBeNull();
    expect(state.player.saloonRep).toBeUndefined();
    state.player.crew = hireCrew('green', state.environment.clock.gameSeconds);
    state.player.ship = { ...defaultShipState() };
    run(0.1);
    expect(state.player.crew).toBeNull();
  });

  it('pays wages as the days pass while docked, so a long stay never runs up a debt', () => {
    const { state, crew, run, at, walked } = setup();
    state.player.crew = hireCrew('green', state.environment.clock.gameSeconds, 'port.duluth');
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
    state.player.crew = hireCrew('green', state.environment.clock.gameSeconds, 'port.duluth');
    state.player.stores['store.provisions'] = 80;
    state.player.purse = 0;
    at.port = 'port.duluth';
    crew.dock('port.duluth');
    run(2);
    expect(crew.dockNotes()[0]).toMatch(/owed .* and you haven't a cent/);
  });

  it('tells the port screen when the crew walked off behind it', () => {
    const { state, crew, run, at, walked } = setup();
    state.player.crew = hireCrew('green', state.environment.clock.gameSeconds, 'port.duluth');
    state.player.stores['store.provisions'] = 80;
    state.player.purse = 0;
    at.port = 'port.duluth';
    crew.dock('port.duluth');
    run(8);
    expect(walked).toHaveLength(1);
    expect(crew.dockNotes().some((l) => l.startsWith('Your crew has gone ashore'))).toBe(true);
  });
});
