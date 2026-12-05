import { describe, expect, it } from 'vitest';
import { applyDeadzone, padLabel, readPad, type PadSnapshot } from '../src/core/gamepad';
import { InputMapper, PAD_DEFAULT_BINDINGS } from '../src/core/input';
import { defaultSettings, parseSettings } from '../src/core/settings';

function pad(over: { buttons?: number[]; axes?: number[]; mapping?: string } = {}): PadSnapshot {
  const buttons = Array.from({ length: 17 }, (_, i) => {
    const on = over.buttons?.includes(i) ?? false;
    return { pressed: on, value: on ? 1 : 0 };
  });
  return {
    id: 'Test pad',
    mapping: over.mapping ?? 'standard',
    connected: true,
    buttons,
    axes: over.axes ?? [0, 0, 0, 0],
  };
}

describe('gamepad reading', () => {
  it('names buttons by position and stick directions past the threshold', () => {
    const r = readPad(pad({ buttons: [0, 12], axes: [-0.9, 0, 0, 0] }), new Set(), 0.1);
    expect(r.down.has('PadSouth')).toBe(true);
    expect(r.down.has('PadUp')).toBe(true);
    expect(r.down.has('PadLStickLeft')).toBe(true);
    expect(r.down.has('PadLStickRight')).toBe(false);
  });

  it('applies a dead zone and keeps full tilt at 1', () => {
    expect(applyDeadzone(0.1, 0, 0.2)).toEqual([0, 0]);
    expect(applyDeadzone(1, 0, 0.2)[0]).toBeCloseTo(1);
    expect(applyDeadzone(0.6, 0, 0.2)[0]).toBeGreaterThan(0);
  });

  it('has hysteresis on sticks so they do not flicker', () => {
    const tilt = (v: number, prev: Set<string>) => readPad(pad({ axes: [v, 0, 0, 0] }), prev, 0);
    const on = tilt(0.8, new Set()).down;
    expect(on.has('PadLStickRight')).toBe(true);
    // Eased, 0.45 is below the 0.5 press point but above the 0.35 release point.
    expect(tilt(0.45, on).down.has('PadLStickRight')).toBe(true);
    expect(tilt(0.45, new Set()).down.has('PadLStickRight')).toBe(false);
  });

  it('labels codes', () => {
    expect(padLabel('PadSouth')).toBe('A');
    expect(padLabel('PadLStickLeft')).toBe('L stick left');
  });
});

describe('InputMapper with a pad', () => {
  it('presses and holds actions from pad buttons, once per press', () => {
    const input = new InputMapper();
    input.context = 'onFoot';
    input.poll([pad({ buttons: [0] })]);
    expect(input.pressed('Jump')).toBe(true);
    expect(input.isDown('Jump')).toBe(true);
    input.endTick();
    input.poll([pad({ buttons: [0] })]);
    expect(input.pressed('Jump')).toBe(false);
    expect(input.isDown('Jump')).toBe(true);
    input.poll([pad()]);
    expect(input.isDown('Jump')).toBe(false);
  });

  it('gives analog steering and walking, and keys still give 1', () => {
    const input = new InputMapper();
    input.padDeadzone = 0;
    input.context = 'sailing';
    input.poll([pad({ axes: [0.7, 0, 0, 0] })]);
    const steer = input.axis('SteerPort', 'SteerStarboard');
    expect(steer).toBeGreaterThan(0.3);
    expect(steer).toBeLessThan(1);
    input.poll([pad({ axes: [-1, 0, 0, 0] })]);
    expect(input.axis('SteerPort', 'SteerStarboard')).toBeCloseTo(-1);
    input.context = 'onFoot';
    input.poll([pad({ axes: [0, -1, 0, 0] })]);
    expect(input.axis('MoveBack', 'MoveForward')).toBeCloseTo(1);
  });

  it('reads the right stick as look, inverted on request', () => {
    const input = new InputMapper();
    input.padDeadzone = 0;
    input.poll([pad({ axes: [0, 0, 1, 0] })]);
    expect(input.look(1, 100).dx).toBeCloseTo(100);
    input.poll([pad({ axes: [0, 0, 0, 1] })]);
    expect(input.look(1, 100).dy).toBeCloseTo(100);
    expect(input.look(1, 100, true).dy).toBeCloseTo(-100);
  });

  it('lets go of everything when the pad goes away, and reports it', () => {
    const input = new InputMapper();
    const seen: boolean[] = [];
    input.onPadChange = (c) => seen.push(c);
    input.context = 'sailing';
    input.poll([pad({ buttons: [15] })]);
    expect(input.isDown('Anchor')).toBe(true);
    input.poll([]);
    expect(input.isDown('Anchor')).toBe(false);
    expect(seen).toEqual([true, false]);
  });

  it('ignores pads without the standard mapping', () => {
    const input = new InputMapper();
    input.context = 'onFoot';
    input.poll([pad({ buttons: [0], mapping: '' })]);
    expect(input.isDown('Jump')).toBe(false);
    expect(input.padPresent).toBe(false);
  });

  it('Start pauses in play contexts', () => {
    const input = new InputMapper();
    for (const c of ['sailing', 'onFoot', 'chart'] as const) {
      input.context = c;
      input.poll([pad()]);
      input.endTick();
      input.poll([pad({ buttons: [9] })]);
      expect(input.pressed('Pause')).toBe(true);
    }
  });

  it('flags the active device by what was touched last', () => {
    const input = new InputMapper();
    input.poll([pad({ buttons: [0] })]);
    expect(input.padActive).toBe(true);
  });
});

describe('the pad while aiming at the helm', () => {
  it('turns the D-pad into the 1/2/3 gun choice and X into the shot, and frees them after', () => {
    const input = new InputMapper();
    input.context = 'sailing';
    // Not aiming: D-pad left is the lantern, X the sweeps.
    input.poll([pad({ buttons: [14, 2] })]);
    expect(input.isDown('Lantern')).toBe(true);
    expect(input.isDown('Sweeps')).toBe(true);
    expect(input.isDown('AimSwivel')).toBe(false);
    input.poll([pad()]);
    input.endTick();
    input.padAim = true;
    input.poll([pad({ buttons: [14, 2, 12, 15] })]);
    expect(input.isDown('AimSwivel')).toBe(true);
    expect(input.isDown('CycleAmmo')).toBe(true);
    expect(input.isDown('AimBroadside')).toBe(true);
    expect(input.isDown('AimRifle')).toBe(true);
    // And they no longer light the lantern, work the sweeps, raise sail or drop anchor.
    expect(input.isDown('Lantern')).toBe(false);
    expect(input.isDown('Sweeps')).toBe(false);
    expect(input.isDown('RaiseSail')).toBe(false);
    expect(input.isDown('Anchor')).toBe(false);
    // Other buttons are untouched, and the keyboard's 1/2/3 still work.
    input.poll([pad({ buttons: [5, 7] })]);
    expect(input.isDown('TrimOut')).toBe(true);
    expect(input.isDown('Fire')).toBe(true);
  });

  it('leaves other contexts alone while aiming', () => {
    const input = new InputMapper();
    input.padAim = true;
    input.context = 'onFoot';
    input.poll([pad({ buttons: [14] })]);
    expect(input.isDown('Tool1')).toBe(true);
  });
});

describe('raw pad reads for build mode', () => {
  it('gives stick axes, held buttons and presses that last until the tick ends', () => {
    const input = new InputMapper();
    input.padDeadzone = 0;
    input.context = 'build';
    input.poll([pad({ buttons: [0], axes: [0.5, 0, 0, -1] })]);
    expect(input.stickAxes('left')[0]).toBeGreaterThan(0.2);
    expect(input.stickAxes('right')[1]).toBeCloseTo(-1);
    expect(input.padHeld('PadSouth')).toBe(true);
    expect(input.padPressed('PadSouth')).toBe(true);
    input.endTick();
    expect(input.padPressed('PadSouth')).toBe(false);
    expect(input.padHeld('PadSouth')).toBe(true);
    input.poll([pad()]);
    expect(input.padHeld('PadSouth')).toBe(false);
    expect(input.stickAxes('left')).toEqual([0, 0]);
  });
});

describe('pad settings', () => {
  it('defaults and tolerates saves from before the pad existed', () => {
    const d = defaultSettings();
    expect(d.pad.deadzone).toBeCloseTo(0.18);
    expect(d.padBindings).toEqual({});
    expect(d.pad.aimAssist).toBe('low');
    expect(d.pad.aimSpeed).toBe(1);
    const old = parseSettings({ graphics: { quality: 'low' } });
    expect(old.pad.invertY).toBe(false);
    expect(parseSettings({ pad: { deadzone: 'x' } }).pad.deadzone).toBeCloseTo(0.18);
  });
});

describe('raw pad reads for the chart cursor', () => {
  it('reports sticks, held and pressed pad codes, and leaves A off Sail', () => {
    const input = new InputMapper();
    input.context = 'chart';
    input.poll([pad({ buttons: [0, 7], axes: [0, 0, 1, 0] })]);
    expect(input.padHeld('PadRT')).toBe(true);
    expect(input.padHeld('PadLT')).toBe(false);
    expect(input.padPressed('PadSouth')).toBe(true);
    expect(input.padSticks().rx).toBeCloseTo(1);
    expect(input.pressed('Confirm')).toBe(false);
    input.endTick();
    expect(input.padPressed('PadSouth')).toBe(false);
    expect(PAD_DEFAULT_BINDINGS.chart.Confirm).toBeUndefined();
  });
});
