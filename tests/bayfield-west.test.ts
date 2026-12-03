import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/rng';
import { SECONDS_PER_GAME_DAY } from '../src/core/time';
import { westernSuperiorChart } from '../src/sim/chart/chart-data';
import { createContacts } from '../src/sim/chart/traffic';
import {
  boardOffers,
  compileContracts,
  createContractsState,
  gameContracts,
  type BoardSources,
} from '../src/sim/economy/contracts';
import { gameEconomy, portInfo } from '../src/sim/economy/defs';
import { passageTable } from '../src/sim/economy/passages';
import { roundTrip } from '../src/sim/economy/round-trip';
import { smugglerAnchorage } from '../src/sim/economy/smuggler';
import { rumorDefs, tellRumor, type RumorWorld, type ToldRumor } from '../src/sim/rumors/rumors';
import { gameTraffic } from '../src/sim/traffic/cargo';
import { createWorldState, type Rumor } from '../src/sim/world-state';
import { portRemarks, roundTripText } from '../src/ui/port/model';

/** Bayfield's pull toward the Twin Ports and Two Harbors (plan 05 §27). */

const DAY = SECONDS_PER_GAME_DAY;
const econ = gameEconomy();
const defs = gameContracts();
const passages = passageTable(econ);
const SUMMER = 100 * DAY;

function src(seed: string, gameSeconds: number, d = defs): BoardSources {
  return {
    defs: d,
    econ,
    passages,
    seed,
    state: createContractsState(),
    standing: {},
    gameSeconds,
  };
}

describe('contracts up the lake', () => {
  const from = (port: string) => defs.templates.filter((t) => t.from.includes(port));

  it('sends Bayfield freight to Duluth, Superior and Two Harbors that is not mail', () => {
    for (const to of ['port.duluth', 'port.superior', 'port.two_harbors']) {
      const t = from('port.bayfield').filter((x) => x.to.includes(to) && x.kind !== 'mail');
      expect(t.length, to).toBeGreaterThan(0);
    }
    expect(from('port.superior').some((t) => t.to.includes('port.bayfield'))).toBe(true);
  });

  it('pays a premium template exactly payMult over the same one without it', () => {
    const premium = defs.templates.filter((t) => t.payMult && t.from.includes('port.bayfield'));
    expect(premium.length).toBeGreaterThan(0);
    const plain = compileContracts(
      defs.templates.map((t) => {
        const rest = { ...t, payMult: undefined };
        return rest;
      }),
      [...defs.companies.values()],
      econ,
    );
    let checked = 0;
    for (let day = 0; day < 120 && checked < 5; day++) {
      const a = boardOffers(src('pm', SUMMER + day * DAY), 'port.bayfield');
      const b = boardOffers(src('pm', SUMMER + day * DAY, plain), 'port.bayfield');
      a.forEach((o, i) => {
        const mult = premium.find((t) => t.id === o.terms.template)?.payMult;
        if (!mult) return;
        const base = b[i]?.terms.payCents ?? 0;
        expect(Math.abs(o.terms.payCents - base * mult)).toBeLessThanOrEqual(100);
        checked++;
      });
    }
    expect(checked).toBeGreaterThan(0);
  });

  it('puts each western destination on Bayfield boards over a season', () => {
    const seen = new Set<string>();
    for (let day = 0; day < 200; day++) {
      for (const o of boardOffers(src('west', SUMMER + day * DAY), 'port.bayfield')) {
        if (o.terms.kind !== 'mail') seen.add(o.terms.to);
      }
    }
    for (const p of ['port.duluth', 'port.superior', 'port.two_harbors']) expect(seen).toContain(p);
  });
});

describe('the freight agent’s rule of thumb', () => {
  it('names a cargo each way to Duluth and Superior from the list prices', () => {
    const duluth = roundTrip(econ, 'port.bayfield', 'port.duluth', SUMMER);
    expect(duluth?.out?.good).toBeDefined();
    expect(duluth?.back?.good).toBe('good.flour');
    const superior = roundTrip(econ, 'port.bayfield', 'port.superior', SUMMER);
    expect(superior?.out?.good).toBe('good.salted_fish');
    expect(superior?.back?.good).toBe('good.rope_canvas');
  });

  it('stays silent for Two Harbors, where nothing pays', () => {
    expect(roundTrip(econ, 'port.bayfield', 'port.two_harbors', SUMMER)).toBeUndefined();
    expect(roundTripText(econ, 'port.bayfield', 'port.two_harbors', SUMMER)).toBeUndefined();
  });

  it('reads the same trip from both ends', () => {
    const there = roundTrip(econ, 'port.bayfield', 'port.duluth', SUMMER);
    const here = roundTrip(econ, 'port.duluth', 'port.bayfield', SUMMER);
    expect(here?.out).toEqual(there?.back);
  });

  it('words it without T3 and in plain money', () => {
    const text = roundTripText(econ, 'port.bayfield', 'port.superior', SUMMER) ?? '';
    expect(text).toMatch(/Superior pays more for salted fish/);
    expect(text).toMatch(/\$\d/);
  });
});

describe('talk up the lake', () => {
  const geo = westernSuperiorChart();
  const contacts = createContacts(geo.projection, 'west-traffic', 0).filter((c) => c.schedule);
  const world = (state = createWorldState('west')): RumorWorld => ({
    economy: econ,
    markets: state.markets,
    traffic: { defs: gameTraffic(), contacts },
    weather: { state: state.environment.weather, geo },
    smugglerAnchorage: () => smugglerAnchorage(),
  });
  const tell = (port: string, n: number, w = world()): ToldRumor[] => {
    const heard: Rumor[] = [];
    const told: ToldRumor[] = [];
    const r = Rng.fromSeed('west-tell');
    for (let i = 0; i < n; i++) {
      const t = tellRumor(w, heard, port, SUMMER + i * DAY, () => r.next());
      if (!t) continue;
      heard.unshift(t.rumor);
      told.push(t);
    }
    return told;
  };
  const western = (t: ToldRumor[]) => t.filter((x) => x.rumor.kind === 'western');

  it('is told at Bayfield, names a western port and carries its price', () => {
    const heard = western(tell('port.bayfield', 80));
    expect(heard.length).toBeGreaterThan(0);
    for (const t of heard) {
      expect(t.rumor.text).toMatch(/Duluth|Superior|Two Harbors/);
      expect(t.rumor.text).not.toMatch(/[{}]|\bCU\b|\bT3\b/);
      expect(['port.duluth', 'port.superior', 'port.two_harbors']).toContain(t.price?.port);
    }
  });

  it('is not told in the western ports’ own saloons', () => {
    for (const port of ['port.duluth', 'port.superior', 'port.two_harbors']) {
      expect(
        tell(port, 40).some((r) => r.kind === 'western'),
        port,
      ).toBe(false);
    }
  });

  it('is dropped when the stock says otherwise', () => {
    const state = createWorldState('west-glut');
    // A glut of what Duluth is said to be crying for takes the line away.
    const sf = state.markets['port.duluth']?.['good.salted_fish'];
    expect(sf).toBeDefined();
    if (sf) sf.stock *= 20;
    const heard = western(tell('port.bayfield', 80, world(state)));
    expect(
      heard.some((t) => t.price?.port === 'port.duluth' && t.price.good === 'good.salted_fish'),
    ).toBe(false);
  });

  it('only names ports the market data has', () => {
    for (const e of rumorDefs().western) {
      expect(portInfo(e.port), e.id).toBeDefined();
      expect(econ.markets.get(e.port)?.goods.has(e.good), e.id).toBe(true);
    }
  });
});

describe('Bayfield’s remarks', () => {
  const remarks = portInfo('port.bayfield')?.remarks;
  const none = { threeMaster: false, divingSuit: false, knownFame: false };

  it('tease the yards, the suit, the fence and the freight, a line per counter', () => {
    const r = portRemarks(remarks, none, 0);
    expect(r?.chandlery).toBeDefined();
    expect(r?.saloon).toBeDefined();
    expect(r?.freight).toBeDefined();
  });

  it('drop the tease for what the captain already has', () => {
    const lines = (f: typeof none) =>
      [0, 1, 2, 3].map((d) => portRemarks(remarks, f, d)?.chandlery ?? '');
    expect(lines(none).join()).toMatch(/three-masters/);
    expect(lines(none).join()).toMatch(/diving suits/);
    expect(lines({ ...none, threeMaster: true }).join()).not.toMatch(/three-masters/);
    expect(lines({ ...none, divingSuit: true }).join()).not.toMatch(/diving suits/);
    const saloon = [0, 1, 2, 3].map(
      (d) => portRemarks(remarks, { ...none, knownFame: true }, d)?.saloon,
    );
    expect(saloon.join()).not.toMatch(/back room/);
  });

  it('never say T3', () => {
    const files = ['contracts', 'rumors', 'ports'].map((f) =>
      readFileSync(`data/${f}.json`, 'utf8'),
    );
    for (const text of files) expect(text).not.toMatch(/\bT3\b/);
  });
});
