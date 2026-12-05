import { describe, expect, it } from 'vitest';
import type { PadSnapshot } from '../src/core/gamepad';
import { InputMapper } from '../src/core/input';
import { PadWheel, wheelIndex, type WheelSpec } from '../src/gameplay/pad-wheel';

function pad(buttons: number[] = [], axes: number[] = [0, 0, 0, 0]): PadSnapshot {
  return {
    id: 'test',
    mapping: 'standard',
    connected: true,
    buttons: Array.from({ length: 17 }, (_, i) => ({
      pressed: buttons.includes(i),
      value: buttons.includes(i) ? 1 : 0,
    })),
    axes,
  };
}

const SPEC: WheelSpec = {
  hold: 'PadL3',
  title: 'Helm',
  slices: [
    { action: 'Journal', label: 'Journal' },
    { action: 'Port', label: 'Port' },
    { action: 'Repair', label: 'Repair' },
    { action: 'LieAtAnchor', label: 'Lie' },
  ],
};

describe('wheelIndex', () => {
  it('points up, right, down and left at four slices, clockwise from the top', () => {
    expect(wheelIndex(0, -1, 4)).toBe(0);
    expect(wheelIndex(1, 0, 4)).toBe(1);
    expect(wheelIndex(0, 1, 4)).toBe(2);
    expect(wheelIndex(-1, 0, 4)).toBe(3);
  });

  it('is -1 near the centre and with no slices, and wraps at the top for nine', () => {
    expect(wheelIndex(0.1, 0.1, 4)).toBe(-1);
    expect(wheelIndex(1, 0, 0)).toBe(-1);
    expect(wheelIndex(-0.05, -1, 9)).toBe(0);
  });
});

describe('PadWheel', () => {
  it('opens on the held button, follows the right stick, and does the choice on release', () => {
    const input = new InputMapper();
    input.padDeadzone = 0;
    input.context = 'sailing';
    const wheel = new PadWheel();
    input.poll([pad([10])]);
    wheel.update(input, SPEC);
    expect(wheel.isOpen).toBe(true);
    expect(wheel.view()?.slices.every((s) => !s.selected)).toBe(true);
    // Right stick right: the second slice, Port.
    input.poll([pad([10], [0, 0, 1, 0])]);
    wheel.update(input, SPEC);
    expect(wheel.view()?.slices.map((s) => s.selected)).toEqual([false, true, false, false]);
    expect(input.pressed('Port')).toBe(false);
    input.poll([pad([], [0, 0, 1, 0])]);
    wheel.update(input, SPEC);
    expect(wheel.isOpen).toBe(false);
    expect(input.pressed('Port')).toBe(true);
    input.endTick();
    expect(input.pressed('Port')).toBe(false);
  });

  it('does nothing when let go with the stick at rest', () => {
    const input = new InputMapper();
    input.context = 'sailing';
    const wheel = new PadWheel();
    input.poll([pad([10])]);
    wheel.update(input, SPEC);
    input.poll([pad()]);
    wheel.update(input, SPEC);
    expect(wheel.isOpen).toBe(false);
    for (const a of ['Journal', 'Port', 'Repair', 'LieAtAnchor'] as const) {
      expect(input.pressed(a)).toBe(false);
    }
  });

  it('closes without a choice when the context offers no wheel any more', () => {
    const input = new InputMapper();
    input.context = 'sailing';
    const wheel = new PadWheel();
    input.poll([pad([10])]);
    wheel.update(input, SPEC);
    wheel.update(input, undefined);
    expect(wheel.isOpen).toBe(false);
  });

  it('opening the helm wheel does not open the journal by itself', () => {
    const input = new InputMapper();
    input.context = 'sailing';
    input.poll([pad([10])]);
    expect(input.pressed('Journal')).toBe(false);
  });
});
