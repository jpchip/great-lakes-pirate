import { describe, expect, it } from 'vitest';
import { gameLaw, tierDef } from '../src/sim/law/defs';
import { gameJail, imprison } from '../src/sim/law/jail';
import { regionWanted, setHeat, tickLaw, type LawWorld } from '../src/sim/law/law';
import { createLawState } from '../src/sim/law/state';
import type { CrewState } from '../src/sim/crew/crew';
import { T2_SCHOONER_ID } from '../src/sim/sailing/ships';
import { defaultShipState } from '../src/sim/shipyard/shipyard';
import { createWorldState } from '../src/sim/world-state';

/** Family ties and the jailhouse lawyer (plan 05 §28.5). */

const defs = gameLaw();
const jail = gameJail();
const REGION = 'region.apostles';
const NOON = 12 * 3600;

const crewWith = (perks: string[][]): CrewState => ({
  hands: perks.map((p, i) => ({ id: `h${i}`, name: `H${i}`, grade: 'seasoned', xp: 20, perks: p })),
  paidThrough: 0,
  rationS: 0,
});

const sentence = (perks: string[][]): number => {
  const s = createWorldState('perk-jail', NOON);
  s.player.ship = { ...defaultShipState(), classId: T2_SCHOONER_ID };
  s.player.crew = crewWith(perks);
  setHeat(defs, s, REGION, tierDef(defs, 3).minHeat + 50);
  return imprison(defs, jail, s, { region: REGION, by: 'law.morrill', how: 'surrender' }, NOON)
    .sentenceWeeks;
};

const coolAfterDays = (rate: number): number => {
  const w: LawWorld = {
    law: createLawState('ship.t1_schooner', 'Wren', 0),
    standing: {},
    seed: 'test',
  };
  const wanted = regionWanted(w.law, REGION);
  wanted.heat = tierDef(defs, 2).minHeat + 5;
  const start = wanted.heat;
  tickLaw(defs, w, NOON + 5 * 86_400, 5 * 24, undefined, undefined, rate);
  return start - regionWanted(w.law, REGION).heat;
};

describe('crew perks in the law', () => {
  it('a jailhouse lawyer shortens the sentence, and several stop at the cap', () => {
    const plain = sentence([[]]);
    const one = sentence([['hand.jailhouse_lawyer']]);
    const many = sentence(Array(6).fill(['hand.jailhouse_lawyer']));
    expect(plain).toBeGreaterThan(2);
    expect(one).toBeLessThanOrEqual(plain);
    expect(many).toBeLessThan(plain);
    expect(many).toBe(Math.max(1, Math.round(plain * 0.7)));
  });

  it('family ties cool heat faster', () => {
    const base = coolAfterDays(1);
    expect(base).toBeGreaterThan(0);
    expect(coolAfterDays(1.1)).toBeGreaterThan(base);
  });
});
