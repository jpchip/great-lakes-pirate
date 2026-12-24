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
    expect(shown.at(-1)?.crew?.offers).toEqual([]);
    expect(ports.actions.hireCrew?.('green')).toBe('Your hull sails without a crew.');
  });

  it('hires green and seasoned hands, but veterans only at the big northern ports', () => {
    const { ports, shown } = setup('ship.t2_schooner');
    ports.open('port.bayfield');
    expect(shown.at(-1)?.crew?.offers.map((o) => o.grade)).toEqual(['green', 'seasoned']);
    expect(ports.actions.hireCrew?.('veteran')).toBe('No veterans drink here.');
    ports.open('port.duluth');
    expect(shown.at(-1)?.crew?.offers.map((o) => o.grade)).toEqual([
      'green',
      'seasoned',
      'veteran',
    ]);
  });

  it('takes the signing fee, signs the crew on at the port, and refuses a second', () => {
    const { state, ports, shown } = setup('ship.t2_schooner');
    ports.open('port.duluth');
    expect(ports.actions.hireCrew?.('veteran')).toBeUndefined();
    expect(state.player.purse).toBe(100_000 - 6 * 1_700);
    expect(state.player.crew).toMatchObject({ port: 'port.duluth' });
    expect(state.player.crew?.hands.map((h) => h.grade)).toEqual(Array(6).fill('veteran'));
    expect(shown.at(-1)?.crew?.hired?.grade).toBe('veteran');
    expect(ports.actions.hireCrew?.('green')).toBe('Every berth is filled. Pay a hand off first.');
  });

  it("refuses a fee the purse can't cover, and pays a crew off for nothing", () => {
    const { state, ports } = setup('ship.t2_schooner', 500);
    ports.open('port.bayfield');
    expect(ports.actions.hireCrew?.('green')).toBe("You can't cover the signing fee.");
    expect(state.player.purse).toBe(500);
    state.player.purse = 50_000;
    expect(ports.actions.hireCrew?.('green')).toBeUndefined();
    expect(ports.actions.dismissCrew?.()).toBeUndefined();
    expect(state.player.crew).toBeNull();
    expect(ports.actions.dismissCrew?.()).toBe('You have no crew to pay off.');
  });

  it('charges a rehire premium at a port a crew walked off from', () => {
    const { state, ports, shown } = setup('ship.t2_schooner');
    state.player.saloonRep = { 'port.bayfield': state.environment.clock.gameSeconds + DAY };
    ports.open('port.bayfield');
    expect(shown.at(-1)?.crew?.badName).toBe(true);
    expect(shown.at(-1)?.crew?.offers[0]?.feeCents).toBe(1800);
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
