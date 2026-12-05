import { describe, expect, it } from 'vitest';
import { hitRumble, playRumble, shotRumble } from '../src/core/rumble';
import { defaultSettings } from '../src/core/settings';

function fakePad(calls: unknown[], connected = true, fail = false): Gamepad {
  return {
    connected,
    vibrationActuator: {
      playEffect: (type: string, params: unknown) => {
        calls.push([type, params]);
        return fail ? Promise.reject(new Error('no')) : Promise.resolve('complete');
      },
    },
  } as unknown as Gamepad;
}

describe('rumble', () => {
  it('scales a shot with its rounds and a hit with its damage, within 0..1', () => {
    expect(shotRumble(8).strong).toBeGreaterThan(shotRumble(1).strong);
    expect(hitRumble(20).ms).toBeGreaterThan(hitRumble(2).ms);
    for (const r of [shotRumble(0), shotRumble(99), hitRumble(-5), hitRumble(500)]) {
      expect(r.strong).toBeGreaterThanOrEqual(0);
      expect(r.strong).toBeLessThanOrEqual(1);
      expect(r.weak).toBeLessThanOrEqual(1);
      expect(r.ms).toBeGreaterThan(0);
    }
  });

  it('plays a dual-rumble effect on the first connected pad that has an actuator', () => {
    const calls: unknown[] = [];
    playRumble(shotRumble(1), [null, fakePad([], false), fakePad(calls)]);
    expect(calls).toHaveLength(1);
    const [type, params] = calls[0] as [string, Record<string, number>];
    expect(type).toBe('dual-rumble');
    expect(params['duration']).toBeGreaterThan(0);
    expect(params['strongMagnitude']).toBeLessThanOrEqual(1);
  });

  it('does nothing without an actuator, and survives one that fails', () => {
    expect(() =>
      playRumble(hitRumble(5), [{ connected: true } as unknown as Gamepad]),
    ).not.toThrow();
    expect(() => playRumble(hitRumble(5), [fakePad([], true, true)])).not.toThrow();
    expect(() => playRumble(hitRumble(5), [])).not.toThrow();
  });

  it('is on by default', () => {
    expect(defaultSettings().pad.vibration).toBe(true);
  });
});
