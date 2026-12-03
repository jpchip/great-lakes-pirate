import { describe, expect, it } from 'vitest';
import caches from '../data/caches.json';
import curios from '../data/curios.json';
import {
  curioEffects,
  curioSets,
  completedSets,
  placeDef,
  placeTargets,
} from '../src/sim/discovery/discovery';
import { grantRewards, hasKey, holeAt, yardDiscount } from '../src/sim/rewards';
import { fitShip } from '../src/sim/shipyard/fit';
import { defaultHazardRules } from '../src/sim/sailing/hazard-rules';
import { sailShipRecord } from '../src/sim/sailing/ships';
import { defaultShipState } from '../src/sim/shipyard/shipyard';
import { gameEconomy } from '../src/sim/economy/defs';
import { yardSnapshot } from '../src/ui/port/shipyard-model';
import { createWorldState } from '../src/sim/world-state';

const gap = 'anchorage.eagle_gap';

describe('rewards that change play', () => {
  it('charts a hidden anchorage only from a find, once', () => {
    expect(placeTargets().some((t) => t.id === gap)).toBe(false);
    const state = createWorldState('rewards');
    const charted: string[] = [];
    const rewards = { chart: [gap], text: 'on the chart' };
    const a = grantRewards(state, 'cache.x', rewards, (id) => !!charted.push(id));
    const b = grantRewards(state, 'cache.x', rewards, (id) => !!charted.push(id));
    expect(a.text).toBe('on the chart');
    expect(b.text).toBeUndefined();
    expect(charted).toEqual([gap]);
  });

  it('fits a found part at once, once', () => {
    const state = createWorldState('rewards2');
    const before = state.player.ship?.upgrades.length ?? 0;
    const out = grantRewards(state, 'cache.y', { part: 'upgrade.improved_blocks' }, () => true);
    expect(out.fitted).toBe('upgrade.improved_blocks');
    expect(state.player.ship?.upgrades.length).toBe(before + 1);
  });

  it('lies up only in a hidden anchorage you have charted', () => {
    const def = placeDef(gap);
    if (!def) throw new Error('no gap');
    expect(holeAt({}, def.at)).toBeUndefined();
    expect(holeAt({ [gap]: { at: 0, how: 'told' } }, def.at)).toBe(def.name);
    expect(holeAt({ [gap]: { at: 0, how: 'told' } }, { lat: 47.5, lon: -90 })).toBeUndefined();
  });

  it("every cache reward names real places and gear, and the island's own caches are always stocked", () => {
    for (const c of caches.caches) {
      for (const id of c.rewards?.chart ?? []) expect(placeDef(id), id).toBeDefined();
      if (c.rewards) expect(c.always, c.id).toBe(true);
    }
  });

  it('a curio nudges the ship, and the full cabinet pays on top', () => {
    const base = fitShip(sailShipRecord(defaultShipState().classId), defaultHazardRules(), []);
    const withBell = fitShip(
      sailShipRecord(defaultShipState().classId),
      defaultHazardRules(),
      [],
      curioEffects([{ id: 'curio.ships_bell' }]),
    );
    expect(withBell.rules.anchorHoldKn).toBeGreaterThan(base.rules.anchorHoldKn);
    const all = curios.map((c) => ({ id: c.id }));
    expect(completedSets(all.slice(1))).toHaveLength(0);
    expect(completedSets(all).map((s) => s.id)).toEqual(curioSets().map((s) => s.id));
  });

  it("holds a keeper's key and a yard discount, the larger discount standing", () => {
    const state = createWorldState('rewards3');
    expect(hasKey(state, 'light.michigan')).toBe(false);
    expect(yardDiscount(state, 'port.bayfield')).toBe(0);
    grantRewards(
      state,
      'a',
      { key: 'light.michigan', discount: { port: 'port.bayfield', share: 0.1 } },
      () => true,
    );
    grantRewards(state, 'b', { discount: { port: 'port.bayfield', share: 0.05 } }, () => true);
    expect(hasKey(state, 'light.michigan')).toBe(true);
    expect(hasKey(state, 'light.sand')).toBe(false);
    expect(yardDiscount(state, 'port.bayfield')).toBe(0.1);
    expect(yardDiscount(state, 'port.ashland')).toBe(0);
  });

  it('prices gear and hulls less where a discount is owed', () => {
    const world = createWorldState('rewards4');
    const owner = world.player;
    const markets = world.markets;
    const base = {
      defs: gameEconomy(),
      markets,
      owner,
      ship: defaultShipState(),
      shipName: 'T',
      port: 'port.bayfield',
      place: 'shipyard' as const,
      gameSeconds: 0,
    };
    const full = yardSnapshot(base);
    const owed = yardSnapshot({ ...base, discount: 0.1 });
    expect(owed.upgrades[0]?.priceCents).toBeLessThan(full.upgrades[0]?.priceCents ?? 0);
  });

  it('names real lights and ports in every reward', () => {
    for (const c of caches.caches) {
      if (c.rewards?.key) expect(c.rewards.key).toMatch(/^light\./);
      if (c.rewards?.discount) expect(c.rewards.discount.port).toMatch(/^port\./);
    }
  });
});
