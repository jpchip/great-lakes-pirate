import { describe, expect, it } from 'vitest';
import {
  abandon,
  boltTick,
  carryHint,
  carryOffer,
  carrySite,
  leftDoor,
  settle,
  stackCrate,
  startCarry,
  takeUp,
  type CarryPlan,
} from '../src/gameplay/onfoot/shift-carry';

/** Plan 18 piece E: the carry stage as a pure state machine. */

const plan = (over: Partial<CarryPlan> = {}): CarryPlan => ({
  job: 'job.hollister',
  building: 'hollister_warehouse',
  good: 'good.salt',
  owner: 'company.hollister_fish',
  crates: 4,
  boltS: 1.5,
  leaveM: 6,
  latchKnown: true,
  endAt: 1000,
  ...over,
});
const places = {
  pickup: { x: 0, z: 0 },
  stack: { x: 10, z: 0 },
  door: { x: 12, z: 0 },
};

function carryAll(s: ReturnType<typeof startCarry>): void {
  for (let i = 0; i < s.plan.crates; i++) {
    takeUp(s);
    stackCrate(s);
  }
}

describe('the carry stage', () => {
  it('offers the pickup, then the stack, in turn', () => {
    const s = startCarry(plan());
    expect(carryOffer(s, { x: 10, z: 0 }, places, 1.7, 0.8)).toBeUndefined();
    expect(carryOffer(s, { x: 0.5, z: 0 }, places, 1.7, 0.8)).toMatchObject({ kind: 'takeUp' });
    takeUp(s);
    expect(carryOffer(s, { x: 0.5, z: 0 }, places, 1.7, 0.8)).toBeUndefined();
    expect(carryOffer(s, { x: 9.5, z: 0 }, places, 1.7, 0.8)).toMatchObject({ kind: 'stack' });
  });

  it('is done after the last crate when the rounds are not known: paid, no latch', () => {
    const s = startCarry(plan({ latchKnown: false }));
    carryAll(s);
    expect(s.phase).toBe('done');
    expect(settle(s)).toEqual({ crates: 4, full: true, paid: true, latch: false });
  });

  it('waits on the bolt after the last crate when the rounds are known', () => {
    const s = startCarry(plan());
    carryAll(s);
    expect(s.phase).toBe('bolt');
    expect(carryOffer(s, { x: 11.5, z: 0 }, places, 3, 0.8)).toMatchObject({ kind: 'slipBolt' });
    expect(carryOffer(s, { x: 0, z: 0 }, places, 3, 0.8)).toBeUndefined();
  });

  it('slips the bolt after a full hold, and a let-go starts it again', () => {
    const s = startCarry(plan());
    carryAll(s);
    expect(boltTick(s, 1, true, false)).toBeUndefined();
    expect(boltTick(s, 0.1, false, false)).toBeUndefined();
    expect(s.boltHeldS).toBe(0);
    expect(boltTick(s, 1, true, false)).toBeUndefined();
    expect(boltTick(s, 0.6, true, false)).toBe('slipped');
    expect(settle(s)).toEqual({ crates: 4, full: true, paid: true, latch: true });
  });

  it('ends with no bonus and no latch when a watchman sees you at the bolt', () => {
    const s = startCarry(plan());
    carryAll(s);
    expect(boltTick(s, 0.5, true, true)).toBe('seen');
    expect(settle(s)).toEqual({ crates: 4, full: true, paid: false, latch: false });
  });

  it('is paid for the crates when you walk off from the bolt', () => {
    const s = startCarry(plan());
    carryAll(s);
    expect(leftDoor(s, { x: 11, z: 0 }, places.door)).toBe(false);
    expect(leftDoor(s, { x: 30, z: 0 }, places.door)).toBe(true);
    expect(settle(s)).toEqual({ crates: 4, full: true, paid: true, latch: false });
  });

  it('pays only what was stacked when it is abandoned', () => {
    const s = startCarry(plan());
    takeUp(s);
    stackCrate(s);
    takeUp(s);
    abandon(s);
    expect(settle(s)).toEqual({ crates: 1, full: false, paid: true, latch: false });
    // Nothing more happens once it is done.
    expect(carryOffer(s, { x: 0, z: 0 }, places, 3, 0.8)).toBeUndefined();
  });
});

describe('the carry site', () => {
  it('follows the crates from the pickup to the stack and on to the bolt', () => {
    const s = startCarry(plan());
    expect(carrySite(s)).toEqual({ atPickup: 4, atStack: 0, next: 'pickup' });
    expect(carryHint(s)).toMatch(/pickup/);
    takeUp(s);
    expect(carrySite(s)).toEqual({ atPickup: 3, atStack: 0, next: 'stack' });
    expect(carryHint(s)).toMatch(/stack/);
    stackCrate(s);
    expect(carrySite(s)).toEqual({ atPickup: 3, atStack: 1, next: 'pickup' });
    for (let i = 0; i < 3; i++) {
      takeUp(s);
      stackCrate(s);
    }
    expect(carrySite(s)).toEqual({ atPickup: 0, atStack: 4, next: 'door' });
    expect(carryHint(s)).toMatch(/bolt/);
  });

  it('shows nothing once the carry is done', () => {
    const s = startCarry(plan({ latchKnown: false }));
    for (let i = 0; i < 4; i++) {
      takeUp(s);
      stackCrate(s);
    }
    expect(carrySite(s).next).toBeUndefined();
    expect(carryHint(s)).toBeUndefined();
  });
});
