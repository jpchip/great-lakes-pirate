import { afterEach, describe, expect, it } from 'vitest';
import { padFamilyOf } from '../src/core/gamepad';
import { DEFAULT_BINDINGS, PAD_DEFAULT_BINDINGS, rebind } from '../src/core/input';
import {
  activeDevice,
  keyName,
  HELM_WHEEL,
  keyText,
  padFamily,
  setPadBindings,
  shortKey,
} from '../src/ui/keys';

/** The keys named on screen follow the bindings (plan 13 §9). */

describe('key names on screen', () => {
  it('leaves every prompt alone while the keys are as shipped', () => {
    for (const t of ['F board her', 'Hold F to look her over', 'A ship on the horizon']) {
      expect(keyText(t, 'sailing', DEFAULT_BINDINGS)).toBe(t);
    }
  });

  it('swaps a rebound key wherever the prompts name it', () => {
    const b = rebind(DEFAULT_BINDINGS, 'sailing', 'Interact', 'KeyE');
    expect(keyText('F board her', 'sailing', b)).toBe('E board her');
    expect(keyText('Hold F to look her over', 'sailing', b)).toBe('Hold E to look her over');
    expect(keyText('F look her over · H hail', 'sailing', b)).toBe('E look her over · H hail');
    expect(keyText('Anchor or tie up first (X, or F at a berth)', 'sailing', b)).toBe(
      'Anchor or tie up first (X, or E at a berth)',
    );
    expect(keyText('capture means the rope. F again to dock', 'sailing', b)).toBe(
      'capture means the rope. E again to dock',
    );
  });

  it('only touches key letters, not words or letters inside words', () => {
    const b = rebind(
      rebind(DEFAULT_BINDINGS, 'sailing', 'SteerPort', 'KeyJ'),
      'sailing',
      'Hail',
      'KeyY',
    );
    expect(keyText('A ship lies to (H to hail)', 'sailing', b)).toBe('A ship lies to (Y to hail)');
    expect(keyText('Hollister Hardware', 'sailing', b)).toBe('Hollister Hardware');
    expect(keyText('The R.G. Stewart', 'sailing', b)).toBe('The R.G. Stewart');
  });

  it('reads each context on its own: C is the shot at the helm and crouch on foot', () => {
    const b = rebind(DEFAULT_BINDINGS, 'onFoot', 'Crouch', 'ControlLeft');
    expect(keyText('C crouch', 'onFoot', b)).toBe('Ctrl crouch');
    expect(keyText('C changes the shot', 'sailing', b)).toBe('C changes the shot');
  });

  it('names keys short enough for a chip', () => {
    expect(keyName('Fire', 'sailing', DEFAULT_BINDINGS)).toBe('LMB');
    expect(keyName('AimMode', 'sailing', DEFAULT_BINDINGS)).toBe('Tab');
    expect(keyName('Sprint', 'onFoot', DEFAULT_BINDINGS)).toBe('Shift');
    expect(shortKey('Digit2')).toBe('2');
    const b = rebind(DEFAULT_BINDINGS, 'sailing', 'GoAshore', 'Mouse3');
    expect(keyName('GoAshore', 'sailing', b)).toBe('Mouse 4');
  });
});

describe('controller prompts', () => {
  const pad = (family: 'xbox' | 'playstation' | 'switch' = 'xbox') => {
    activeDevice.value = 'pad';
    padFamily.value = family;
  };
  afterEach(() => {
    activeDevice.value = 'kbm';
    padFamily.value = 'xbox';
    setPadBindings(PAD_DEFAULT_BINDINGS);
  });

  it('names the pad buttons while the pad is the active device', () => {
    pad();
    expect(keyName('Interact', 'sailing')).toBe('A');
    expect(keyName('Interact', 'onFoot')).toBe('X');
    expect(keyText('Hold F to look her over', 'sailing')).toBe('Hold A to look her over');
    expect(keyText('F look her over · H hail', 'sailing')).toBe('A look her over · Y hail');
  });

  it('uses the family names for the buttons', () => {
    pad('playstation');
    expect(keyName('Interact', 'sailing')).toBe('Cross');
    expect(keyName('Fire', 'sailing')).toBe('R2');
    pad('switch');
    expect(keyName('Interact', 'sailing')).toBe('B');
  });

  it('falls back to the key when the pad has nothing bound, and when the keys are in use', () => {
    pad();
    expect(keyName('CycleAmmo', 'sailing')).toBe('C');
    activeDevice.value = 'kbm';
    expect(keyName('Interact', 'sailing')).toBe('F');
    expect(keyText('Hold F to look her over', 'sailing', DEFAULT_BINDINGS)).toBe(
      'Hold F to look her over',
    );
  });

  it('follows a rebound pad button', () => {
    pad();
    setPadBindings({
      ...PAD_DEFAULT_BINDINGS,
      sailing: { ...PAD_DEFAULT_BINDINGS.sailing, Interact: ['PadNorth'] },
    });
    expect(keyName('Interact', 'sailing')).toBe('Y');
  });

  it('guesses the family from the pad id', () => {
    expect(padFamilyOf('Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)')).toBe(
      'playstation',
    );
    expect(padFamilyOf('Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)')).toBe(
      'switch',
    );
    expect(padFamilyOf('Xbox 360 Controller (XInput STANDARD GAMEPAD)')).toBe('xbox');
    expect(padFamilyOf('Mystery pad')).toBe('generic');
  });
});

describe('the helm wheel on a pad', () => {
  afterEach(() => {
    activeDevice.value = 'kbm';
  });

  it('names the wheel for the actions that have no button, and the keys on a keyboard', () => {
    activeDevice.value = 'pad';
    for (const a of HELM_WHEEL.actions) {
      expect(PAD_DEFAULT_BINDINGS.sailing[a]).toBeUndefined();
      expect(keyName(a)).toBe('L3 wheel');
    }
    expect(keyName('Interact')).toBe('A');
    activeDevice.value = 'kbm';
    expect(keyName('LieAtAnchor')).toBe('Z');
  });
});
