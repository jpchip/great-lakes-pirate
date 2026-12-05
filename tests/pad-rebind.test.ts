import { describe, expect, it } from 'vitest';
import {
  bindingOverrides,
  DEFAULT_BINDINGS,
  PAD_DEFAULT_BINDINGS,
  rebindPad,
} from '../src/core/input';
import { applyBindingOverrides, defaultSettings, parseSettings } from '../src/core/settings';

describe('controller rebinding', () => {
  it('puts a button on an action and takes it off the one that had it', () => {
    // At the helm A is Interact; give it to Hail (Y's) and Hail's old Y is replaced.
    const next = rebindPad(PAD_DEFAULT_BINDINGS, 'sailing', 'Hail', 'PadSouth');
    expect(next.sailing.Hail).toEqual(['PadSouth']);
    expect(next.sailing.Interact).toEqual([]);
    // Other contexts are untouched.
    expect(next.onFoot.Jump).toEqual(['PadSouth']);
  });

  it('never takes Menu (Start), which is always the pause button', () => {
    const next = rebindPad(PAD_DEFAULT_BINDINGS, 'sailing', 'Hail', 'PadStart');
    expect(next).toBe(PAD_DEFAULT_BINDINGS);
  });

  it('leaves the keyboard bindings alone', () => {
    const before = JSON.stringify(DEFAULT_BINDINGS);
    rebindPad(PAD_DEFAULT_BINDINGS, 'sailing', 'Hail', 'PadSouth');
    expect(JSON.stringify(DEFAULT_BINDINGS)).toBe(before);
  });

  it('saves only the differences from the pad defaults, and applies them back', () => {
    const next = rebindPad(PAD_DEFAULT_BINDINGS, 'onFoot', 'Jump', 'PadNorth');
    const overrides = bindingOverrides(next, PAD_DEFAULT_BINDINGS);
    expect(overrides.onFoot?.Jump).toEqual(['PadNorth']);
    // Build had PadNorth, so it was taken off it and saved as a difference too.
    expect(overrides.onFoot?.Build).toEqual([]);
    expect(overrides.sailing).toBeUndefined();
    expect(applyBindingOverrides(PAD_DEFAULT_BINDINGS, overrides)).toEqual(next);
  });

  it('keeps pad overrides through the settings parser', () => {
    const s = defaultSettings();
    s.padBindings = { onFoot: { Jump: ['PadNorth'] } };
    const parsed = parseSettings(JSON.parse(JSON.stringify(s)));
    expect(parsed.padBindings.onFoot?.Jump).toEqual(['PadNorth']);
  });
});
