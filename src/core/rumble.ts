/**
 * Controller vibration (plan 13 §9): a short buzz for a gun going off and a heavier one
 * for a hit on the player's ship. It uses the browser's `vibrationActuator` (Chromium);
 * anywhere else it quietly does nothing.
 */

export interface Rumble {
  /** Heavy motor, 0..1. */
  strong: number;
  /** Light motor, 0..1. */
  weak: number;
  ms: number;
}

/** A shot from the player's guns: more rounds (a broadside) is stronger. */
export function shotRumble(rounds: number): Rumble {
  const r = Math.max(1, Math.min(8, rounds));
  return { strong: 0.25 + 0.08 * r, weak: 0.3, ms: 90 + 15 * r };
}

/** A hit on the player's ship: `damage` is the points taken off one pool. */
export function hitRumble(damage: number): Rumble {
  const d = Math.max(0, Math.min(1, damage / 20));
  return { strong: 0.4 + 0.5 * d, weak: 0.5 + 0.3 * d, ms: 140 + 200 * d };
}

interface Actuator {
  playEffect(type: string, params: Record<string, number>): Promise<unknown>;
}

/** Plays `r` on the first connected pad that has an actuator; never throws. */
export function playRumble(r: Rumble, pads: ArrayLike<Gamepad | null>): void {
  for (let i = 0; i < pads.length; i++) {
    const pad = pads[i];
    const actuator = (pad as (Gamepad & { vibrationActuator?: Actuator }) | null)
      ?.vibrationActuator;
    if (!pad?.connected || !actuator?.playEffect) continue;
    try {
      void actuator
        .playEffect('dual-rumble', {
          startDelay: 0,
          duration: Math.round(r.ms),
          weakMagnitude: Math.max(0, Math.min(1, r.weak)),
          strongMagnitude: Math.max(0, Math.min(1, r.strong)),
        })
        .catch(() => undefined);
    } catch {
      // A pad that can't rumble is not an error.
    }
    return;
  }
}
