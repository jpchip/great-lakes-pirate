/**
 * Gamepad support, the pure half (plan 01 §4.8, plan 13 §9). The browser's Gamepad API
 * (Standard mapping) is turned into the same string codes the keyboard uses, named by
 * position so a Nintendo pad's A/B swap doesn't matter: `PadSouth` is the bottom face
 * button, `PadLStickLeft` is the left stick pushed left. The InputMapper polls these and
 * treats them like keys; the analog value stays available for steering, walking and look.
 */

/** The parts of a `Gamepad` this reads, so tests can pass plain objects. */
export interface PadSnapshot {
  id: string;
  mapping: string;
  connected: boolean;
  buttons: readonly { pressed: boolean; value: number }[];
  axes: readonly number[];
}

/** Standard-mapping button index → code. */
export const PAD_BUTTONS: readonly string[] = [
  'PadSouth', // 0 A / Cross
  'PadEast', // 1 B / Circle
  'PadWest', // 2 X / Square
  'PadNorth', // 3 Y / Triangle
  'PadLB', // 4
  'PadRB', // 5
  'PadLT', // 6
  'PadRT', // 7
  'PadSelect', // 8 View / Share
  'PadStart', // 9 Menu / Options
  'PadL3', // 10
  'PadR3', // 11
  'PadUp', // 12
  'PadDown', // 13
  'PadLeft', // 14
  'PadRight', // 15
];

/** Stick direction codes, in `[left stick x, y, right stick x, y]` order: [negative, positive]. */
const STICK_CODES: readonly [string, string][] = [
  ['PadLStickLeft', 'PadLStickRight'],
  ['PadLStickUp', 'PadLStickDown'],
  ['PadRStickLeft', 'PadRStickRight'],
  ['PadRStickUp', 'PadRStickDown'],
];

/** A stick direction counts as pressed past ON, and stays so until it falls below OFF. */
export const STICK_ON = 0.5;
export const STICK_OFF = 0.35;
export const TRIGGER_ON = 0.5;
export const TRIGGER_OFF = 0.35;

/** Buttons a rebind may not take, as Escape is for the keyboard. */
export const RESERVED_PAD_CODES: readonly string[] = ['PadStart'];

export function isPadCode(code: string): boolean {
  return code.startsWith('Pad');
}

/** True for a stick direction code (`PadLStickLeft`…), which has an analog value. */
export function isStickCode(code: string): boolean {
  return code.startsWith('PadLStick') || code.startsWith('PadRStick');
}

const LABELS: Record<string, string> = {
  PadSouth: 'A',
  PadEast: 'B',
  PadWest: 'X',
  PadNorth: 'Y',
  PadLB: 'LB',
  PadRB: 'RB',
  PadLT: 'LT',
  PadRT: 'RT',
  PadSelect: 'View',
  PadStart: 'Menu',
  PadL3: 'L3',
  PadR3: 'R3',
  PadUp: 'D-pad up',
  PadDown: 'D-pad down',
  PadLeft: 'D-pad left',
  PadRight: 'D-pad right',
};

export type PadFamily = 'xbox' | 'playstation' | 'switch' | 'generic';

/** The family a pad belongs to, guessed from the browser's `Gamepad.id` (vendor 054c, 057e). */
export function padFamilyOf(id: string): PadFamily {
  const s = id.toLowerCase();
  if (/054c|playstation|dualshock|dualsense|sony/.test(s)) return 'playstation';
  if (/057e|nintendo|switch|joy-con|pro controller/.test(s)) return 'switch';
  if (/045e|xbox|xinput|microsoft/.test(s)) return 'xbox';
  return 'generic';
}

/** Button names where a family differs from the Xbox ones. */
const FAMILY_LABELS: Record<PadFamily, Record<string, string>> = {
  xbox: {},
  generic: {},
  playstation: {
    PadSouth: 'Cross',
    PadEast: 'Circle',
    PadWest: 'Square',
    PadNorth: 'Triangle',
    PadLB: 'L1',
    PadRB: 'R1',
    PadLT: 'L2',
    PadRT: 'R2',
    PadSelect: 'Share',
    PadStart: 'Options',
  },
  switch: {
    PadSouth: 'B',
    PadEast: 'A',
    PadWest: 'Y',
    PadNorth: 'X',
    PadLB: 'L',
    PadRB: 'R',
    PadLT: 'ZL',
    PadRT: 'ZR',
    PadSelect: '−',
    PadStart: '+',
  },
};

/** A readable name for a pad code, in the pad family's own button names. */
export function padLabel(code: string, family: PadFamily = 'xbox'): string {
  const known = FAMILY_LABELS[family][code] ?? LABELS[code];
  if (known) return known;
  const m = /^Pad([LR])Stick(\w+)$/.exec(code);
  return m ? `${m[1]} stick ${(m[2] ?? '').toLowerCase()}` : code;
}

/**
 * A stick with a radial dead zone: inside `deadzone` it reads zero, outside it ramps from
 * zero at the edge to one at full tilt, keeping its direction. Returns [x, y].
 */
export function applyDeadzone(x: number, y: number, deadzone: number): [number, number] {
  const m = Math.hypot(x, y);
  if (m <= deadzone || m === 0) return [0, 0];
  const scaled = Math.min(1, (m - deadzone) / (1 - deadzone));
  // A gentle curve gives finer control near the centre.
  const eased = scaled * scaled * (3 - 2 * scaled) * 0.5 + scaled * 0.5;
  return [(x / m) * eased, (y / m) * eased];
}

/** Whether a Gamepad is one this reads: connected, with the Standard mapping. */
export function usablePad(pad: PadSnapshot | null | undefined): pad is PadSnapshot {
  return !!pad && pad.connected && pad.mapping === 'standard';
}

/** Of the pads the browser lists, the one to use: the first usable one. */
export function pickPad(pads: ArrayLike<PadSnapshot | null>): PadSnapshot | undefined {
  for (let i = 0; i < pads.length; i++) {
    const pad = pads[i];
    if (usablePad(pad)) return pad;
  }
  return undefined;
}

export interface PadReading {
  /** Every pad code now down (buttons, triggers and stick directions past their thresholds). */
  down: Set<string>;
  /** Analog 0–1 per stick direction code, after the dead zone. */
  stick: Map<string, number>;
  /** The stick values after the dead zone, for look: [lx, ly, rx, ry]. */
  axes: [number, number, number, number];
}

/**
 * Reads a pad into codes. `previous` is the set of codes down at the last poll, so the
 * triggers and sticks have hysteresis and don't flicker at their threshold.
 */
export function readPad(
  pad: PadSnapshot,
  previous: ReadonlySet<string>,
  deadzone: number,
): PadReading {
  const down = new Set<string>();
  const stick = new Map<string, number>();
  PAD_BUTTONS.forEach((code, i) => {
    const b = pad.buttons[i];
    if (!b) return;
    if (i === 6 || i === 7) {
      const limit = previous.has(code) ? TRIGGER_OFF : TRIGGER_ON;
      if (b.value >= limit || (b.pressed && b.value === 0)) down.add(code);
    } else if (b.pressed) {
      down.add(code);
    }
  });
  const axes: [number, number, number, number] = [0, 0, 0, 0];
  for (let s = 0; s < 2; s++) {
    const [x, y] = applyDeadzone(pad.axes[s * 2] ?? 0, pad.axes[s * 2 + 1] ?? 0, deadzone);
    axes[s * 2] = x;
    axes[s * 2 + 1] = y;
    for (let a = 0; a < 2; a++) {
      const value = a === 0 ? x : y;
      const [neg, pos] = STICK_CODES[s * 2 + a] ?? ['', ''];
      const negV = Math.max(0, -value);
      const posV = Math.max(0, value);
      stick.set(neg, negV);
      stick.set(pos, posV);
      for (const [code, v] of [
        [neg, negV],
        [pos, posV],
      ] as const) {
        if (v >= (previous.has(code) ? STICK_OFF : STICK_ON)) down.add(code);
      }
    }
  }
  return { down, stick, axes };
}
