/**
 * The carry stage of a winter shift (plan 18 section 5.2 step 6): carry the foreman's crates
 * from the pickup to the stack, and, once you know the watchman's rounds, slip the bolt at
 * the side door on your way out. Pure state: the heist feeds it positions and holds.
 */

export interface XZ {
  x: number;
  z: number;
}

export interface CarryPlan {
  job: string;
  building: string;
  /** The goods the work crates are (the first stock line of the job). */
  good: string;
  owner: string | undefined;
  crates: number;
  boltS: number;
  leaveM: number;
  /** Whether you know the rounds: the last crate then leaves you at the bolt. */
  latchKnown: boolean;
  /** Game seconds the shift's day ends (the carry lapses then). */
  endAt: number;
}

export type CarryPhase = 'carrying' | 'bolt' | 'done';
export type CarryOutcome = 'stacked' | 'slipped' | 'seen' | 'abandoned';

export interface CarryState {
  plan: CarryPlan;
  stacked: number;
  inArms: boolean;
  phase: CarryPhase;
  outcome?: CarryOutcome | undefined;
  boltHeldS: number;
}

export function startCarry(plan: CarryPlan): CarryState {
  return { plan, stacked: 0, inArms: false, phase: 'carrying', boltHeldS: 0 };
}

const near = (a: XZ, b: XZ, reachM: number): boolean => Math.hypot(a.x - b.x, a.z - b.z) <= reachM;

export interface CarryPlaces {
  pickup: XZ;
  stack: XZ;
  /** The side door's spot, for the bolt. */
  door: XZ;
}

export interface CarryOffer {
  kind: 'takeUp' | 'stack' | 'slipBolt';
  label: string;
  holdS: number;
}

/** What F offers here, if anything. */
export function carryOffer(
  s: CarryState,
  at: XZ,
  places: CarryPlaces,
  reachM: number,
  liftS: number,
): CarryOffer | undefined {
  if (s.phase === 'done') return undefined;
  if (s.phase === 'bolt') {
    return near(at, places.door, reachM)
      ? { kind: 'slipBolt', label: 'Slip the bolt (hold)', holdS: s.plan.boltS }
      : undefined;
  }
  if (!s.inArms && s.stacked < s.plan.crates && near(at, places.pickup, reachM)) {
    return {
      kind: 'takeUp',
      label: `Take up a crate for the foreman (${s.plan.crates - s.stacked} to carry)`,
      holdS: liftS,
    };
  }
  if (s.inArms && near(at, places.stack, reachM)) {
    return { kind: 'stack', label: 'Stack the crate', holdS: 0 };
  }
  return undefined;
}

export function takeUp(s: CarryState): void {
  if (s.phase === 'carrying' && !s.inArms) s.inArms = true;
}

/** Sets a crate on the stack. The last one starts the bolt when you know the rounds. */
export function stackCrate(s: CarryState): { last: boolean } {
  if (s.phase !== 'carrying' || !s.inArms) return { last: false };
  s.inArms = false;
  s.stacked++;
  const last = s.stacked >= s.plan.crates;
  if (last) {
    if (s.plan.latchKnown) {
      s.phase = 'bolt';
    } else {
      s.phase = 'done';
      s.outcome = 'stacked';
    }
  }
  return { last };
}

/**
 * Holding F at the bolt. `seen` is a watchman with eyes on you. Seen ends it with a warning
 * and no bonus; a full hold slips the bolt.
 */
export function boltTick(
  s: CarryState,
  dt: number,
  held: boolean,
  seen: boolean,
): 'slipped' | 'seen' | undefined {
  if (s.phase !== 'bolt') return undefined;
  if (!held) {
    s.boltHeldS = 0;
    return undefined;
  }
  if (seen) {
    s.phase = 'done';
    s.outcome = 'seen';
    return 'seen';
  }
  s.boltHeldS += dt;
  if (s.boltHeldS >= s.plan.boltS) {
    s.phase = 'done';
    s.outcome = 'slipped';
    return 'slipped';
  }
  return undefined;
}

/** Walking off from the door with the bolt waiting just ends the stage: crates paid, no latch. */
export function leftDoor(s: CarryState, at: XZ, door: XZ): boolean {
  if (s.phase !== 'bolt') return false;
  if (Math.hypot(at.x - door.x, at.z - door.z) <= s.plan.leaveM) return false;
  s.phase = 'done';
  s.outcome = 'stacked';
  return true;
}

export function abandon(s: CarryState): void {
  if (s.phase === 'done') return;
  s.phase = 'done';
  s.outcome = 'abandoned';
}

export interface CarrySettlement {
  crates: number;
  /** All the crates stacked. */
  full: boolean;
  /** Seen at the bolt: no bonus. */
  paid: boolean;
  latch: boolean;
}

export function settle(s: CarryState): CarrySettlement {
  const full = s.stacked >= s.plan.crates;
  const paid = s.outcome !== 'seen';
  return { crates: s.stacked, full, paid, latch: s.outcome === 'slipped' };
}

export interface CarrySite {
  /** Crates still waiting at the pickup. */
  atPickup: number;
  /** Crates on the stack. */
  atStack: number;
  next: 'pickup' | 'stack' | 'door' | undefined;
}

/** What lies at the pickup and the stack, and where you go next. */
export function carrySite(s: CarryState): CarrySite {
  if (s.phase === 'done') return { atPickup: 0, atStack: s.stacked, next: undefined };
  const atPickup = s.phase === 'carrying' ? s.plan.crates - s.stacked - (s.inArms ? 1 : 0) : 0;
  const next = s.phase === 'bolt' ? 'door' : s.inArms ? 'stack' : 'pickup';
  return { atPickup, atStack: s.stacked, next };
}

/** The line that tells you where to go next. */
export function carryHint(s: CarryState): string | undefined {
  const site = carrySite(s);
  const n = s.plan.crates;
  switch (site.next) {
    case 'pickup':
      return `Take a crate up at the pickup (${s.stacked} of ${n} stacked)`;
    case 'stack':
      return `Carry the crate to the stack (${s.stacked} of ${n} stacked)`;
    case 'door':
      return 'Slip the bolt at the side door, or walk off';
    default:
      return undefined;
  }
}
