import { addToHold } from '../economy/hold';
import { gameCombat } from '../combat/defs';
import { createWorldState, type WorldState } from '../world-state';
import { TUTORIAL_ZONE, type Lesson } from './lessons';

/**
 * A tutorial lesson's world (plan 13 §5.1): a fresh run on its own fixed seed, so every
 * try at a lesson meets the same lake, in the tutorial zone, with the lesson's hold, guns,
 * powder and stores. No First Week checklist: the lesson's card stands in for it. It's never saved.
 */
export function tutorialWorld(lesson: Lesson): WorldState {
  const state = createWorldState(`tutorial.${lesson.id}`);
  state.player.location = { mode: 'zone', zoneId: TUTORIAL_ZONE };
  const setup = lesson.setup;
  if (setup.hold) state.player.cargo = setup.hold.map((s) => ({ good: s.good, qty: s.qty }));
  const ship = state.player.ship;
  if (ship && setup.guns) {
    for (const g of setup.guns) ship.weapons.push({ weapon: g.weapon, mount: g.mount });
  }
  for (const [store, n] of Object.entries(setup.stores ?? {})) state.player.stores[store] = n;
  if (setup.powderKegs) {
    addToHold(state.player.cargo, { good: gameCombat().powder.good, qty: setup.powderKegs });
  }
  return state;
}
