import { describe, expect, it } from 'vitest';
import { EventBus } from '../src/core/events';
import { Rng } from '../src/core/rng';
import { SECONDS_PER_GAME_DAY } from '../src/core/time';
import { attachEconomy } from '../src/gameplay/economy';
import { attachPorts } from '../src/gameplay/port';
import { attachRumors } from '../src/gameplay/rumors';
import { createSchooner } from '../src/gameplay/schooner';
import type { GameContext } from '../src/modes/context';
import { westernSuperiorChart } from '../src/sim/chart/chart-data';
import { createContacts } from '../src/sim/chart/traffic';
import { smugglerAnchorage } from '../src/sim/economy/smuggler';
import { gameTraffic } from '../src/sim/traffic/cargo';
import { defaultShipState } from '../src/sim/shipyard/shipyard';
import { createWorldState } from '../src/sim/world-state';
import type { LedgerSnapshot, PortSnapshot } from '../src/ui/port/model';
import { fullCrew } from '../src/sim/crew/crew';

/** Hiring a crew at the saloon (plan 05 §28). */

const DAY = SECONDS_PER_GAME_DAY;
const geo = westernSuperiorChart();
const contacts = createContacts(geo.projection, 'crew-traffic', 0).filter((c) => c.schedule);

const setup = (classId?: string, purse = 100_000) => {
  const state = createWorldState('crew-hiring');
  state.environment.clock.gameSeconds = 3 * DAY + 13 * 3600;
  state.player.purse = purse;
  if (classId) state.player.ship = { ...defaultShipState(), classId };
  const ctx = {
    state,
    events: new EventBus(),
    rng: Rng.fromSeed('crew'),
  } as unknown as GameContext;
  const { hazards } = createSchooner(0, 0, 0);
  const econ = attachEconomy(ctx, hazards);
  const rumors = attachRumors({
    ctx,
    economy: econ.defs,
    traffic: { defs: gameTraffic(), contacts },
    smugglerAnchorage: () => smugglerAnchorage(),
  });
  const shown: (PortSnapshot | undefined)[] = [];
  const journals: LedgerSnapshot[] = [];
  const ports = attachPorts({
    ctx,
    economy: econ,
    hazards,
    rumors,
    berthPier: () => undefined,
    showPort: (s) => shown.push(s),
    showJournal: (l) => {
      if (l) journals.push(l);
    },
    onOpen: () => undefined,
    castOff: () => undefined,
  });
  return { state, ports, shown, journals };
};

describe('the saloon crew desk', () => {
  it('offers nothing to a crewless T1', () => {
    const { ports, shown } = setup();
    ports.open('port.bayfield');
    expect(shown.at(-1)?.crew?.hands).toBe(0);
    expect(shown.at(-1)?.crew?.pool).toEqual([]);
    expect(ports.actions.hireHand?.(0)).toBe('Your hull sails without a crew.');
  });

  it('lists the saloon’s pool: 2 to 4 hands, with veterans only at the big northern ports', () => {
    const { ports, shown } = setup('ship.t2_schooner');
    ports.open('port.bayfield');
    const bay = shown.at(-1)?.crew?.pool ?? [];
    expect(bay.length).toBeGreaterThanOrEqual(2);
    expect(bay.length).toBeLessThanOrEqual(3);
    expect(bay.some((h) => h.grade === 'veteran')).toBe(false);
    ports.open('port.duluth');
    const dul = shown.at(-1)?.crew?.pool ?? [];
    expect(dul.length).toBeGreaterThanOrEqual(3);
    expect(dul.every((h) => h.feeCents > 0 && h.wageCents > 0 && h.background)).toBe(true);
  });

  it('signs one hand at a time, takes the fee, and leaves their slot empty', () => {
    const { state, ports, shown } = setup('ship.t2_schooner');
    ports.open('port.duluth');
    const first = shown.at(-1)?.crew?.pool[0];
    const before = shown.at(-1)?.crew?.pool.length ?? 0;
    expect(first).toBeDefined();
    expect(ports.actions.hireHand?.(first?.slot ?? -1)).toBeUndefined();
    expect(state.player.purse).toBe(100_000 - (first?.feeCents ?? 0));
    expect(state.player.crew?.hands).toHaveLength(1);
    expect(state.player.crew?.hands[0]?.name).toBe(first?.name);
    expect(state.player.crew).toMatchObject({ port: 'port.duluth' });
    const desk = shown.at(-1)?.crew;
    expect(desk?.pool).toHaveLength(before - 1);
    expect(desk?.roster).toHaveLength(1);
    expect(desk?.open).toBe(5);
    expect(ports.actions.hireHand?.(first?.slot ?? -1)).toBe(
      'That hand has signed with someone else.',
    );
  });

  it('a hired slot stays empty after a reload, and fills again at the next refresh', () => {
    const { state, ports, shown } = setup('ship.t2_schooner');
    ports.open('port.duluth');
    const slot = shown.at(-1)?.crew?.pool[0]?.slot ?? -1;
    ports.actions.hireHand?.(slot);
    ports.open('port.duluth');
    expect(shown.at(-1)?.crew?.pool.some((h) => h.slot === slot)).toBe(false);
    state.environment.clock.gameSeconds += 8 * DAY;
    ports.open('port.duluth');
    expect(shown.at(-1)?.crew?.pool.length).toBeGreaterThanOrEqual(3);
  });

  it('refuses when every berth is filled, and pays hands off one by one', () => {
    const { state, ports, shown } = setup('ship.t2_schooner');
    state.player.crew = fullCrew('green', 2, state.environment.clock.gameSeconds, 'port.duluth');
    ports.open('port.duluth');
    expect(ports.actions.hireHand?.(0)).toBe('Every berth is filled. Pay a hand off first.');
    const id = state.player.crew.hands[0]?.id ?? '';
    expect(ports.actions.payOffHand?.(id)).toBeUndefined();
    expect(state.player.crew?.hands).toHaveLength(5);
    expect(shown.at(-1)?.crew?.open).toBe(1);
    expect(ports.actions.payOffHand?.(id)).toBe('No such hand aboard.');
  });

  it('lists who is for hire with every berth filled, with perk lines and level progress', () => {
    const { state, ports, shown } = setup('ship.t2_schooner');
    state.player.crew = fullCrew('green', 2, state.environment.clock.gameSeconds, 'port.duluth');
    ports.open('port.duluth');
    const desk = shown.at(-1)?.crew;
    expect(desk?.open).toBe(0);
    expect(desk?.pool.length).toBeGreaterThan(0);
    for (const h of desk?.pool ?? [])
      for (const k of h.perks) expect(k.line.length).toBeGreaterThan(10);
    // Greens start at zero experience: 20 days to seasoned.
    expect(desk?.roster[0]?.level).toMatchObject({ nextName: 'Seasoned', share: 0 });
    expect(desk?.roster[0]?.level?.days).toBe(20);
  });

  it('never offers a hand under the name of one already aboard', () => {
    const { state, ports, shown } = setup('ship.t2_schooner');
    ports.open('port.duluth');
    const first = shown.at(-1)?.crew?.pool[0];
    const raw = first?.name ?? '';
    state.player.crew = fullCrew('green', 2, state.environment.clock.gameSeconds, 'port.duluth');
    const mine = state.player.crew.hands[0];
    if (mine) mine.name = raw;
    ports.open('port.duluth');
    const desk = shown.at(-1)?.crew;
    const row = desk?.pool.find((h) => h.slot === first?.slot);
    expect(row?.name).not.toBe(raw);
    for (const h of desk?.pool ?? []) expect(h.name).not.toBe(raw);
    // Pay one off, hire that slot: the hand who joins is the one the desk showed.
    const id = state.player.crew.hands[1]?.id ?? '';
    ports.actions.payOffHand?.(id);
    state.player.purse = 50_000;
    const shownName = shown.at(-1)?.crew?.pool.find((h) => h.slot === first?.slot)?.name;
    expect(ports.actions.hireHand?.(first?.slot ?? 0)).toBeUndefined();
    expect(state.player.crew?.hands.at(-1)?.name).toBe(shownName);
  });

  it("refuses a fee the purse can't cover, and pays the crew off for nothing", () => {
    const { state, ports, shown } = setup('ship.t2_schooner', 1);
    ports.open('port.bayfield');
    const slot = shown.at(-1)?.crew?.pool[0]?.slot ?? 0;
    expect(ports.actions.hireHand?.(slot)).toBe("You can't cover the signing fee.");
    expect(state.player.purse).toBe(1);
    state.player.purse = 50_000;
    expect(ports.actions.hireHand?.(slot)).toBeUndefined();
    expect(ports.actions.dismissCrew?.()).toBeUndefined();
    expect(state.player.crew).toBeNull();
    expect(ports.actions.dismissCrew?.()).toBe('You have no crew to pay off.');
  });

  it('settles owed wages before a new hand joins', () => {
    const { state, ports, shown } = setup('ship.t2_schooner');
    const now = state.environment.clock.gameSeconds;
    state.player.crew = { ...fullCrew('seasoned', 2, now - 2 * DAY, 'port.duluth') };
    state.player.crew.hands.length = 3;
    ports.open('port.duluth');
    const slot = shown.at(-1)?.crew?.pool[0]?.slot ?? 0;
    const purse = state.player.purse;
    const fee = shown.at(-1)?.crew?.pool[0]?.feeCents ?? 0;
    expect(ports.actions.hireHand?.(slot)).toBeUndefined();
    expect(state.player.purse).toBe(purse - fee - 2 * 3 * 80);
    expect(state.player.crew?.paidThrough).toBe(now);
  });

  it('charges a rehire premium at a port a crew walked off from', () => {
    const { state, ports, shown } = setup('ship.t2_schooner');
    ports.open('port.bayfield');
    const normal = shown.at(-1)?.crew?.pool[0]?.feeCents ?? 0;
    state.player.saloonRep = { 'port.bayfield': state.environment.clock.gameSeconds + DAY };
    ports.open('port.bayfield');
    expect(shown.at(-1)?.crew?.badName).toBe(true);
    expect(shown.at(-1)?.crew?.pool[0]?.feeCents).toBe(Math.round(normal * 1.5));
  });
});

describe('the ledger crew block', () => {
  it('is hidden on a hull that takes no crew', () => {
    const { ports, journals } = setup();
    ports.openJournal();
    expect(journals.at(-1)?.crew).toBeUndefined();
  });

  it('says no crew is hired on a T2 with nobody aboard', () => {
    const { ports, journals } = setup('ship.t2_schooner');
    ports.openJournal();
    expect(journals.at(-1)?.crew).toEqual({ hands: 6, hired: false });
  });

  it('shows grade, wages owed, provisions and how the crew feels', () => {
    const { state, ports, journals } = setup('ship.t2_schooner');
    const now = state.environment.clock.gameSeconds;
    state.player.crew = fullCrew('seasoned', 2, now - 3 * DAY, 'port.duluth');
    state.player.stores['store.provisions'] = 12;
    ports.openJournal();
    expect(journals.at(-1)?.crew).toMatchObject({
      hired: true,
      gradeName: 'Seasoned hands',
      wagePerDayCents: 6 * 80,
      owedCents: 3 * 6 * 80,
      provisionDays: 2,
      status: { tone: 'warn' },
    });
  });
});

describe('a dock rat in the ledger', () => {
  it('tells what one good sells for at one port while aboard', () => {
    const { state, ports, journals } = setup('ship.t2_schooner');
    const now = state.environment.clock.gameSeconds;
    const crew = fullCrew('seasoned', 2, now, 'port.duluth');
    crew.hands[0] = {
      ...(crew.hands[0] as (typeof crew.hands)[number]),
      name: 'Pete',
      perks: ['hand.dock_rat'],
      tip: { port: 'port.duluth', good: 'good.iron_ore' },
    };
    state.player.crew = crew;
    ports.openJournal();
    const tips = journals.at(-1)?.crew?.tips ?? [];
    expect(tips).toHaveLength(1);
    expect(tips[0]).toMatch(/^Pete: .* sells for \$[\d.,]+ at Duluth/);
  });
});
