import { pickPad, readPad, type PadSnapshot } from '../../core/gamepad';

/**
 * Turns controller presses into menu commands (plan 13 §9). It keeps its own record of
 * what was down, so it needs no InputMapper and works before the game has loaded. It
 * always tracks the pad, active or not, so a button that opened a screen is not a fresh
 * press inside it.
 */

export type NavCommand =
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'confirm'
  | 'back'
  | 'shift'
  | 'ctrl'
  | 'tabPrev'
  | 'tabNext'
  | 'subPrev'
  | 'subNext'
  | 'start';

const BUTTON_COMMANDS: Record<string, NavCommand> = {
  PadSouth: 'confirm',
  PadEast: 'back',
  PadWest: 'shift',
  PadNorth: 'ctrl',
  PadLB: 'tabPrev',
  PadRB: 'tabNext',
  PadLT: 'subPrev',
  PadRT: 'subNext',
  PadStart: 'start',
  PadUp: 'up',
  PadDown: 'down',
  PadLeft: 'left',
  PadRight: 'right',
  PadLStickUp: 'up',
  PadLStickDown: 'down',
  PadLStickLeft: 'left',
  PadLStickRight: 'right',
};

const REPEATING = new Set<NavCommand>(['up', 'down', 'left', 'right']);
export const REPEAT_FIRST_MS = 400;
export const REPEAT_EVERY_MS = 120;
const STICK_DEADZONE = 0.25;

export class PadNav {
  private prevDown: ReadonlySet<string> = new Set();
  private readonly repeatAt = new Map<string, number>();

  /** The commands this frame's presses (and held-direction repeats) give. */
  update(pads: ArrayLike<PadSnapshot | null>, nowMs: number): NavCommand[] {
    const pad = pickPad(pads);
    if (!pad) {
      this.prevDown = new Set();
      this.repeatAt.clear();
      return [];
    }
    const reading = readPad(pad, this.prevDown, STICK_DEADZONE);
    const out: NavCommand[] = [];
    for (const code of reading.down) {
      const command = BUTTON_COMMANDS[code];
      if (!command) continue;
      if (!this.prevDown.has(code)) {
        out.push(command);
        this.repeatAt.set(code, nowMs + REPEAT_FIRST_MS);
      } else if (REPEATING.has(command) && nowMs >= (this.repeatAt.get(code) ?? Infinity)) {
        out.push(command);
        this.repeatAt.set(code, nowMs + REPEAT_EVERY_MS);
      }
    }
    for (const code of this.repeatAt.keys())
      if (!reading.down.has(code)) this.repeatAt.delete(code);
    this.prevDown = reading.down;
    return out;
  }
}
