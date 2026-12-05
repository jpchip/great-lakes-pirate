/**
 * Input action map (plan 01 §4.8): physical keys and mouse buttons map to semantic
 * actions, with one binding context per mode. Bindings are plain data, so the player's
 * rebinds are saved as overrides in the settings store (plan 13 §9, core/settings).
 *
 * Keys use KeyboardEvent.code (layout-independent); mouse buttons are `Mouse0`…`Mouse4`.
 */

import { isStickCode, pickPad, readPad, RESERVED_PAD_CODES, type PadSnapshot } from './gamepad';

export type InputContext = 'menu' | 'sailing' | 'onFoot' | 'chart' | 'build';

export type Action =
  | 'Pause'
  | 'Confirm'
  | 'Cancel'
  | 'Interact'
  | 'MoveForward'
  | 'MoveBack'
  | 'MoveLeft'
  | 'MoveRight'
  | 'Crouch'
  | 'Sprint'
  | 'Jump'
  | 'SteerPort'
  | 'SteerStarboard'
  | 'RaiseSail'
  | 'LowerSail'
  | 'TrimIn'
  | 'TrimOut'
  | 'Anchor'
  | 'Sweeps'
  | 'Lantern'
  | 'Spyglass'
  | 'AimMode'
  | 'Fire'
  | 'AimSwivel'
  | 'AimBroadside'
  | 'AimRifle'
  | 'CycleAmmo'
  | 'ToggleChart'
  | 'Hail'
  | 'Port'
  | 'Journal'
  | 'LieAtAnchor'
  | 'Repair'
  | 'GoAshore'
  // The tool belt on foot (plan 08 §3.1: 1–6; Phase 7 piece E).
  | 'Tool1'
  | 'Tool2'
  | 'Tool3'
  | 'Tool4'
  | 'Tool5'
  | 'Tool6'
  | 'Tool7'
  | 'Tool8'
  | 'Tool9'
  // Lean and peek on foot (plan 08 §3.1: Q/E).
  | 'LeanLeft'
  | 'LeanRight'
  // Build mode at a hideout (plan 09 §9; Phase 8 piece C).
  | 'Build';

export type Bindings = Record<InputContext, Partial<Record<Action, readonly string[]>>>;

/**
 * Default controller bindings (Xbox names; see core/gamepad.ts), kept apart from the
 * keyboard ones: an action is down if a key or a pad input bound to it is down. Phase 1
 * covers the helm, walking and the chart; the radial wheels for the rest (port, repair,
 * lie at anchor, the tool belt) and weapon choice follow in later phases (plan 13 §9).
 */
/**
 * While aiming at the helm, some pad buttons change meaning (the D-pad picks the gun as
 * 1/2/3 do on the keyboard, X changes the shot). Buttons claimed here stop doing what they
 * do the rest of the time, so choosing a gun never also drops the anchor.
 */
export const PAD_AIM_BINDINGS: Partial<Record<Action, readonly string[]>> = {
  AimSwivel: ['PadLeft'],
  AimBroadside: ['PadUp'],
  AimRifle: ['PadRight'],
  CycleAmmo: ['PadWest'],
};
const PAD_AIM_CLAIMED = new Set(Object.values(PAD_AIM_BINDINGS).flat());

export const PAD_DEFAULT_BINDINGS: Bindings = {
  menu: {
    Confirm: ['PadSouth'],
    Cancel: ['PadEast'],
  },
  sailing: {
    Pause: ['PadStart'],
    SteerPort: ['PadLStickLeft'],
    SteerStarboard: ['PadLStickRight'],
    RaiseSail: ['PadUp'],
    LowerSail: ['PadDown'],
    TrimIn: ['PadLB'],
    TrimOut: ['PadRB'],
    Anchor: ['PadRight'],
    Sweeps: ['PadWest'],
    Lantern: ['PadLeft'],
    Spyglass: ['PadR3'],
    Interact: ['PadSouth'],
    Hail: ['PadNorth'],
    ToggleChart: ['PadSelect'],
    Journal: ['PadL3'],
    GoAshore: ['PadEast'],
    AimMode: ['PadLT'],
    Fire: ['PadRT'],
  },
  onFoot: {
    Pause: ['PadStart'],
    MoveForward: ['PadLStickUp'],
    MoveBack: ['PadLStickDown'],
    MoveLeft: ['PadLStickLeft'],
    MoveRight: ['PadLStickRight'],
    Sprint: ['PadL3'],
    Crouch: ['PadEast'],
    Jump: ['PadSouth'],
    Interact: ['PadWest'],
    LeanLeft: ['PadLB'],
    LeanRight: ['PadRB'],
    ToggleChart: ['PadSelect'],
    Journal: ['PadUp'],
    Build: ['PadNorth'],
    Tool1: ['PadLeft'],
    Tool2: ['PadRight'],
  },
  chart: {
    Pause: ['PadStart'],
    ToggleChart: ['PadSelect'],
    // A plots on the chart (modes/chart-travel.ts reads it raw); Sail is a HUD button.
    Cancel: ['PadEast'],
    Journal: ['PadUp'],
  },
  build: {},
};

export const DEFAULT_BINDINGS: Bindings = {
  menu: {
    Confirm: ['Enter', 'Space'],
    Cancel: ['Escape'],
  },
  // Plan 02 §2. Interact is F here and on foot (plan 08 §20.1: E is left for lean/peek).
  sailing: {
    Pause: ['Escape'],
    SteerPort: ['KeyA', 'ArrowLeft'],
    SteerStarboard: ['KeyD', 'ArrowRight'],
    RaiseSail: ['KeyW', 'ArrowUp'],
    LowerSail: ['KeyS', 'ArrowDown'],
    TrimIn: ['KeyQ'],
    TrimOut: ['KeyE'],
    Anchor: ['KeyX'],
    Sweeps: ['KeyR'],
    Lantern: ['KeyL'],
    Spyglass: ['Mouse2'],
    Interact: ['KeyF'],
    // Hail a ship in daylight for her news (plan 05 §9; Phase 4 piece D).
    Hail: ['KeyH'],
    ToggleChart: ['KeyM'],
    // Phase 4 piece B: the port screen while docked at a port, and the journal's ledger.
    Port: ['KeyP'],
    Journal: ['KeyJ'],
    // Phase 4 piece E: lie at anchor until dawn, dusk or a shift of wind.
    LieAtAnchor: ['KeyZ'],
    // Phase 4 piece G: use a patch or mend kit from the lockers at sea.
    Repair: ['KeyK'],
    // Phase 7 piece A: go ashore from a berth, or into the boat at anchor.
    GoAshore: ['KeyG'],
    // Combat (plan 07 §3; Phase 6 piece B): Tab in and out of aim mode, 1/2/3 the swivel,
    // the broadside and the rifle, C the shot, left mouse fires while aiming.
    AimMode: ['Tab'],
    Fire: ['Mouse0'],
    AimSwivel: ['Digit1'],
    AimBroadside: ['Digit2'],
    AimRifle: ['Digit3'],
    CycleAmmo: ['KeyC'],
  },
  onFoot: {
    Pause: ['Escape'],
    MoveForward: ['KeyW'],
    MoveBack: ['KeyS'],
    MoveLeft: ['KeyA'],
    MoveRight: ['KeyD'],
    // Not Ctrl: Ctrl+W (crouch while moving) closes the browser tab (spike S5).
    Crouch: ['KeyC'],
    // A hop for now; vault and climb at marked spots share Space later (plan 08 §3.1).
    Jump: ['Space'],
    Sprint: ['ShiftLeft'],
    Interact: ['KeyF'],
    // A look at the chart from on foot (plan 08 §20.4 follow-up): where you stand, and
    // the ship. No plotting or setting sail; M again, or Back, returns to the walk.
    ToggleChart: ['KeyM'],
    Journal: ['KeyJ'],
    Tool1: ['Digit1'],
    Tool2: ['Digit2'],
    Tool3: ['Digit3'],
    Tool4: ['Digit4'],
    Tool5: ['Digit5'],
    Tool6: ['Digit6'],
    Tool7: ['Digit7'],
    Tool8: ['Digit8'],
    Tool9: ['Digit9'],
    LeanLeft: ['KeyQ'],
    LeanRight: ['KeyE'],
    Build: ['KeyB'],
  },
  // Phase 3 piece D. Clicks plot on the chart canvas itself; M goes back to the helm and
  // follows the sailing binding when that is rebound. Backspace takes the last waypoint off.
  chart: {
    Pause: ['Escape'],
    ToggleChart: ['KeyM'],
    Confirm: ['Enter'],
    Cancel: ['Backspace'],
    Journal: ['KeyJ'],
  },
  // Phase 8 piece C: B on foot opens build mode at a hideout; build mode reads its own keys
  // and the mouse (gameplay/build-mode.ts), so nothing else here acts while it's open.
  build: {},
};

/**
 * Tracks held inputs and per-tick presses. Call `endTick()` after each gameplay tick
 * so `pressed()` reports each press exactly once.
 */
export class InputMapper {
  private currentContext: InputContext = 'menu';
  private readonly held = new Set<string>();
  /**
   * Actions that toggle instead of being held (plan 13 §9 "Hold vs. toggle"): each press
   * flips them on or off, and `isDown` reports that. A change of context lets them go.
   */
  private readonly toggled = new Set<Action>();
  private readonly latched = new Set<Action>();
  private readonly pressedThisTick = new Set<string>();
  /** Actions pressed by the UI this tick (a screen's "Cast off" button). */
  private readonly triggered = new Set<Action>();
  private detach: (() => void) | undefined;
  /** Pad codes down at the last poll, and their analog values (core/gamepad.ts). */
  private padDown: ReadonlySet<string> = new Set();
  private padStick: ReadonlyMap<string, number> = new Map();
  private padAxes: readonly number[] = [0, 0, 0, 0];
  /** The pad's stick dead zone, 0–1. */
  padDeadzone = 0.18;
  /** True while aiming at the helm: the pad's layer `PAD_AIM_BINDINGS` is in force. */
  padAim = false;
  /** Set when a pad button or stick moves, cleared when a key or the mouse does. */
  padActive = false;
  /** The connected pad's `Gamepad.id`, for the family of button names to show. */
  padId = '';
  /** Called when the pad connects or the last one goes. */
  onPadChange: ((connected: boolean) => void) | undefined;
  private padConnected = false;

  constructor(
    public bindings: Bindings = DEFAULT_BINDINGS,
    public padBindings: Bindings = PAD_DEFAULT_BINDINGS,
  ) {}

  /** Whether a usable controller is plugged in (and has been touched, as browsers require). */
  get padPresent(): boolean {
    return this.padConnected;
  }

  /**
   * Reads the controller once per frame: its buttons and stick directions go through the
   * same down/up path as keys, so `pressed`, `isDown` and toggles work unchanged. Pass
   * `navigator.getGamepads()`. A pad that goes away lets go of everything it held.
   */
  poll(pads: ArrayLike<PadSnapshot | null>): void {
    const pad = pickPad(pads);
    if (!pad) {
      if (this.padConnected) {
        for (const code of this.padDown) this.release(code);
        this.padDown = new Set();
        this.padStick = new Map();
        this.padAxes = [0, 0, 0, 0];
        this.padConnected = false;
        this.padActive = false;
        this.onPadChange?.(false);
      }
      return;
    }
    if (!this.padConnected) {
      this.padConnected = true;
      this.onPadChange?.(true);
    }
    this.padId = pad.id;
    const reading = readPad(pad, this.padDown, this.padDeadzone);
    for (const code of reading.down) if (!this.padDown.has(code)) this.press(code);
    for (const code of this.padDown) if (!reading.down.has(code)) this.release(code);
    if (reading.down.size > 0 || reading.axes.some((v) => v !== 0)) this.padActive = true;
    this.padDown = reading.down;
    this.padStick = reading.stick;
    this.padAxes = reading.axes;
  }

  /** Both sticks after the dead zone, each −1 to 1 (y down is positive). */
  padSticks(): { lx: number; ly: number; rx: number; ry: number } {
    const [lx = 0, ly = 0, rx = 0, ry = 0] = this.padAxes;
    return { lx, ly, rx, ry };
  }

  /** True while the pad input `code` (`PadRT`…) is held, whatever it is bound to. */
  padHeld(code: string): boolean {
    return this.padDown.has(code);
  }

  /** True if the pad input `code` went down since the last `endTick()`. */
  padPressed(code: string): boolean {
    return code.startsWith('Pad') && this.pressedThisTick.has(code);
  }

  /** The right stick after its dead zone, scaled to pixels of mouse look for `seconds`. */
  look(seconds: number, pixelsPerSecond: number, invertY = false): { dx: number; dy: number } {
    const [x, y] = [this.padAxes[2] ?? 0, this.padAxes[3] ?? 0];
    return {
      dx: x * pixelsPerSecond * seconds,
      dy: y * pixelsPerSecond * seconds * (invertY ? -1 : 1),
    };
  }

  /**
   * An action's strength, 0–1: a stick direction bound to it gives its tilt after the dead
   * zone, any other input bound to it gives 1 while held.
   */
  analog(action: Action): number {
    if (this.toggled.has(action)) return this.latched.has(action) ? 1 : 0;
    let best = 0;
    for (const code of this.codes(action)) {
      if (isStickCode(code)) best = Math.max(best, this.padStick.get(code) ?? 0);
      else if (this.held.has(code)) best = 1;
    }
    return best;
  }

  /** `positive` minus `negative`, each analog: −1 to 1, for steering and walking. */
  axis(negative: Action, positive: Action): number {
    return this.analog(positive) - this.analog(negative);
  }

  get context(): InputContext {
    return this.currentContext;
  }

  set context(next: InputContext) {
    if (next !== this.currentContext) this.latched.clear();
    this.currentContext = next;
  }

  /** Makes `action` a toggle (each press flips it) or a hold again (the default). */
  setToggle(action: Action, on: boolean): void {
    if (on) this.toggled.add(action);
    else {
      this.toggled.delete(action);
      this.latched.delete(action);
    }
  }

  attach(target: EventTarget): void {
    this.detachListeners();
    const down = (code: string): void => {
      this.padActive = false;
      this.press(code);
    };
    const up = (code: string): void => this.release(code);
    const onKeyDown = (e: Event): void => down((e as KeyboardEvent).code);
    const onKeyUp = (e: Event): void => up((e as KeyboardEvent).code);
    const onMouseDown = (e: Event): void => down(`Mouse${(e as MouseEvent).button}`);
    const onMouseUp = (e: Event): void => up(`Mouse${(e as MouseEvent).button}`);
    const onBlur = (): void => this.held.clear();
    const listeners: [string, (e: Event) => void][] = [
      ['keydown', onKeyDown],
      ['keyup', onKeyUp],
      ['mousedown', onMouseDown],
      ['mouseup', onMouseUp],
      ['blur', onBlur],
    ];
    for (const [type, fn] of listeners) target.addEventListener(type, fn);
    this.detach = () => {
      for (const [type, fn] of listeners) target.removeEventListener(type, fn);
    };
  }

  private press(code: string): void {
    if (!this.held.has(code)) {
      this.pressedThisTick.add(code);
      for (const action of this.toggled) {
        if (!this.codes(action).includes(code)) continue;
        if (this.latched.has(action)) this.latched.delete(action);
        else this.latched.add(action);
      }
    }
    this.held.add(code);
  }

  private release(code: string): void {
    this.held.delete(code);
  }

  detachListeners(): void {
    this.detach?.();
    this.detach = undefined;
    this.held.clear();
    this.pressedThisTick.clear();
    this.latched.clear();
  }

  /** True while any input bound to `action` in the current context is held. */
  isDown(action: Action): boolean {
    if (this.toggled.has(action)) return this.latched.has(action);
    return this.codes(action).some((code) => this.held.has(code));
  }

  /** True if an input bound to `action` went down since the last `endTick()`. */
  pressed(action: Action): boolean {
    return (
      this.triggered.has(action) ||
      this.codes(action).some((code) => this.pressedThisTick.has(code))
    );
  }

  /** Presses an action for the next tick, as if its key went down: for on-screen buttons. */
  trigger(action: Action): void {
    this.triggered.add(action);
  }

  /** A stick after its dead zone, [x, y] each -1..1 (y grows downward). */
  stickAxes(side: 'left' | 'right'): [number, number] {
    const i = side === 'left' ? 0 : 2;
    return [this.padAxes[i] ?? 0, this.padAxes[i + 1] ?? 0];
  }

  /** True if a pad code went down since the last `endTick()` (like `pressed`, for a raw code). */
  padPressed(code: string): boolean {
    return this.pressedThisTick.has(code);
  }

  /** Whether a pad code (a button or stick direction) is held now. */
  padHeld(code: string): boolean {
    return this.padDown.has(code);
  }

  endTick(): void {
    this.pressedThisTick.clear();
    this.triggered.clear();
  }

  /** The keys and pad inputs bound to `action` here: keyboard first, then the controller. */
  private codes(action: Action): readonly string[] {
    const keys = this.bindings[this.context][action];
    let pad = this.padBindings[this.context][action];
    if (this.padAim && this.context === 'sailing') {
      const layer = PAD_AIM_BINDINGS[action];
      if (layer) pad = layer;
      else if (pad) pad = pad.filter((c) => !PAD_AIM_CLAIMED.has(c));
    }
    if (!pad?.length) return keys ?? [];
    return keys?.length ? [...keys, ...pad] : pad;
  }
}

/**
 * The actions the settings screen lets the player rebind (plan 13 §9), per context, in
 * the order it lists them.
 */
export const REBINDABLE: Partial<Record<InputContext, readonly Action[]>> = {
  sailing: [
    'SteerPort',
    'SteerStarboard',
    'RaiseSail',
    'LowerSail',
    'TrimIn',
    'TrimOut',
    'Anchor',
    'Sweeps',
    'Lantern',
    'Spyglass',
    'Interact',
    'Hail',
    'ToggleChart',
    'Port',
    'Journal',
    'LieAtAnchor',
    'Repair',
    'AimMode',
    'Fire',
    'AimSwivel',
    'AimBroadside',
    'AimRifle',
    'CycleAmmo',
  ],
  onFoot: [
    'MoveForward',
    'MoveBack',
    'MoveLeft',
    'MoveRight',
    'Sprint',
    'Crouch',
    'Jump',
    'Interact',
    'LeanLeft',
    'LeanRight',
    'ToggleChart',
    'Journal',
    'Build',
    'Tool1',
    'Tool2',
    'Tool3',
    'Tool4',
    'Tool5',
    'Tool6',
    'Tool7',
    'Tool8',
    'Tool9',
  ],
  // M and J on the chart follow the sailing keys (main.ts applies them).
  chart: ['Confirm', 'Cancel'],
};

/** Keys a rebind may not take: Escape always opens and closes the menu. */
export const RESERVED_CODES: readonly string[] = ['Escape'];

/**
 * Bind `code` as the primary input for `action` in `context`. The action keeps its
 * other inputs (the arrow keys beside WASD), and any other action in the same context
 * that used `code` loses it, so one key never means two things. Returns new bindings.
 */
export function rebind(
  bindings: Bindings,
  context: InputContext,
  action: Action,
  code: string,
  reserved: readonly string[] = RESERVED_CODES,
): Bindings {
  if (reserved.includes(code)) return bindings;
  const next: Partial<Record<Action, readonly string[]>> = {};
  for (const [other, codes] of Object.entries(bindings[context]) as [Action, string[]][]) {
    next[other] = other === action ? codes : codes.filter((c) => c !== code);
  }
  const current = (next[action] ?? []).filter((c) => c !== code);
  next[action] = [code, ...current.slice(1)];
  return { ...bindings, [context]: next };
}

/** `rebind` for the controller: the same rules, with Menu (Start) reserved. */
export function rebindPad(
  bindings: Bindings,
  context: InputContext,
  action: Action,
  code: string,
): Bindings {
  return rebind(bindings, context, action, code, RESERVED_PAD_CODES);
}

/**
 * The per-context differences between `bindings` and `defaults`, for the settings store.
 */
export function bindingOverrides(
  bindings: Bindings,
  defaults: Bindings = DEFAULT_BINDINGS,
): Partial<Record<InputContext, Partial<Record<Action, string[]>>>> {
  const out: Partial<Record<InputContext, Partial<Record<Action, string[]>>>> = {};
  for (const context of Object.keys(bindings) as InputContext[]) {
    const actions = new Set([
      ...Object.keys(bindings[context]),
      ...Object.keys(defaults[context]),
    ] as Action[]);
    for (const action of actions) {
      const now = bindings[context][action] ?? [];
      const was = defaults[context][action] ?? [];
      if (now.length === was.length && now.every((c, i) => c === was[i])) continue;
      (out[context] ??= {})[action] = [...now];
    }
  }
  return out;
}

const MOUSE_LABELS: Record<string, string> = {
  Mouse0: 'Left mouse',
  Mouse1: 'Middle mouse',
  Mouse2: 'Right mouse',
  Mouse3: 'Mouse 4',
  Mouse4: 'Mouse 5',
};

/** A readable name for a KeyboardEvent.code or mouse button. */
export function codeLabel(code: string): string {
  const mouse = MOUSE_LABELS[code];
  if (mouse) return mouse;
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Arrow')) return `${code.slice(5)} arrow`;
  if (code.startsWith('Numpad')) return `Num ${code.slice(6)}`;
  return code.replace(/(Left|Right)$/, ' ($1)').replace(/([a-z])([A-Z])/g, '$1 $2');
}
