import type { Action, InputMapper } from '../core/input';

/**
 * The pad's radial wheels (plan 13 §9): hold a stick click, tilt the right stick toward a
 * choice, let go to do it. They carry the actions that don't fit on the buttons: the port
 * screen, the journal, repairs and lying at anchor at the helm, and the tool belt on foot.
 * A wheel's hold button is not bound to anything else, so opening one never does a thing.
 */

export interface WheelSlice {
  action: Action;
  label: string;
}

export interface WheelSpec {
  /** The pad code held to open it. */
  hold: string;
  title: string;
  slices: readonly WheelSlice[];
}

/** The slice a stick at (x, y) points to, of `count` laid clockwise from the top; -1 if it's near the centre. */
export function wheelIndex(x: number, y: number, count: number, threshold = 0.5): number {
  if (count <= 0 || Math.hypot(x, y) < threshold) return -1;
  // The stick's y grows downward: up is the first slice, then clockwise.
  const angle = (Math.atan2(x, -y) + Math.PI * 2) % (Math.PI * 2);
  const step = (Math.PI * 2) / count;
  return Math.round(angle / step) % count;
}

export interface WheelView {
  title: string;
  slices: { label: string; selected: boolean }[];
}

/** Which wheel is open and what it points at; call `update` once a frame. */
export class PadWheel {
  private open: WheelSpec | undefined;
  private index = -1;

  /** The wheel to draw, or undefined when none is open. */
  view(): WheelView | undefined {
    const spec = this.open;
    if (!spec) return undefined;
    return {
      title: spec.title,
      slices: spec.slices.map((s, i) => ({ label: s.label, selected: i === this.index })),
    };
  }

  get isOpen(): boolean {
    return this.open !== undefined;
  }

  /**
   * `spec` is the wheel this context offers now (undefined: none). Holding its button opens
   * it; the right stick picks; letting go does the pick (or nothing, if the stick was at rest).
   */
  update(input: InputMapper, spec: WheelSpec | undefined): void {
    if (this.open && (!spec || spec.hold !== this.open.hold)) {
      this.open = undefined;
      this.index = -1;
    }
    if (!spec) return;
    const held = input.isPadDown(spec.hold);
    if (!this.open) {
      if (held && input.padActive) {
        this.open = spec;
        this.index = -1;
      }
      return;
    }
    // Labels (the tool belt's names) can change under an open wheel.
    this.open = spec;
    if (held) {
      const stick = input.look(1, 1);
      this.index = wheelIndex(stick.dx, stick.dy, spec.slices.length);
      return;
    }
    const chosen = this.index >= 0 ? spec.slices[this.index] : undefined;
    this.open = undefined;
    this.index = -1;
    if (chosen) input.trigger(chosen.action);
  }
}
