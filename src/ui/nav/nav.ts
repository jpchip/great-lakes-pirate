import type { PadSnapshot } from '../../core/gamepad';
import { PadNav, type NavCommand } from './pad-nav';
import { openOsk } from './osk';
import { cycleIndex, nearestIndex, pickNeighbor, type Dir } from './spatial';

/**
 * Menu navigation without a mouse (plan 13 §9): arrow keys and the controller move focus
 * between the controls of the topmost screen, A clicks, B goes back, X and Y click with
 * ctrl and shift held (the "one" and "all" amounts), the bumpers change tabs, and left and
 * right adjust a slider or a select.
 *
 * Enter and Space are left to the browser, so a key press and a pad press can never both
 * fire. The screens are plain DOM, found by `aria-modal`, `.front` and `.end-screen`.
 */

const SCOPE_SELECTOR = '[aria-modal="true"], .front, .end-screen';
const FOCUSABLE = 'button, select, input, textarea, [tabindex]:not([tabindex="-1"])';

export interface MenuNavOptions {
  /** Whether the navigation may act now (a menu or screen is the input context). */
  isActive: () => boolean;
}

export interface MenuNav {
  /** Call once a frame with `navigator.getGamepads()`. */
  frame(pads: ArrayLike<PadSnapshot | null>, nowMs: number): void;
  /** Where B and Esc-from-the-pad go: the top handler wins; call the result to remove it. */
  setBack(handler: () => boolean): () => void;
  /** Runs its own frame loop (before the game's loop exists); `stopLoop` hands over. */
  startLoop(): void;
  stopLoop(): void;
  /** Runs after a command acts, e.g. to drop a pad press that has been used. */
  afterCommand: (() => void) | undefined;
  dispose(): void;
}

function visible(el: Element): boolean {
  return el.getClientRects().length > 0;
}

function disabled(el: HTMLElement): boolean {
  return (el as HTMLButtonElement).disabled === true || el.getAttribute('aria-disabled') === 'true';
}

export function activeScope(doc: Document = document): HTMLElement | undefined {
  const found = Array.from(doc.querySelectorAll<HTMLElement>(SCOPE_SELECTOR)).filter(visible);
  return found[found.length - 1];
}

export function focusables(scope: HTMLElement): HTMLElement[] {
  return Array.from(scope.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => {
    if (disabled(el) || !visible(el)) return false;
    return !(el instanceof HTMLInputElement && (el.type === 'file' || el.type === 'hidden'));
  });
}

function pickFirst(scope: HTMLElement, list: HTMLElement[]): HTMLElement | undefined {
  return (
    scope.querySelector<HTMLElement>('[data-autofocus]:not(:disabled)') ??
    scope.querySelector<HTMLElement>(
      '.menu-tabs .active:not(:disabled), .ledger-tabs .active:not(:disabled)',
    ) ??
    scope.querySelector<HTMLElement>('.primary:not(:disabled)') ??
    list[0]
  );
}

function cycleSelect(select: HTMLSelectElement, delta: number): void {
  const options = Array.from(select.options);
  const next = cycleIndex(
    options.length,
    select.selectedIndex,
    delta,
    (i) => !!options[i]?.disabled,
  );
  if (next === select.selectedIndex) return;
  select.selectedIndex = next;
  select.dispatchEvent(new Event('input', { bubbles: true }));
  select.dispatchEvent(new Event('change', { bubbles: true }));
}

function adjustRange(input: HTMLInputElement, delta: number): void {
  if (delta > 0) input.stepUp();
  else input.stepDown();
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

const isTextual = (el: Element): boolean =>
  el instanceof HTMLTextAreaElement ||
  (el instanceof HTMLInputElement &&
    !['checkbox', 'radio', 'button', 'submit', 'range', 'file'].includes(el.type));

/** A one-line text field the on-screen keyboard can type into. */
const isTextInput = (el: HTMLInputElement): boolean =>
  ['text', 'search', ''].includes(el.type) && !el.readOnly && !el.disabled;

export function createMenuNav(options: MenuNavOptions): MenuNav {
  const pads = new PadNav();
  const backs: (() => boolean)[] = [];
  let lastScope: HTMLElement | undefined;
  let lastRect: DOMRect | undefined;
  let raf = 0;

  const setNavMode = (on: boolean): void => {
    if (on) document.body.dataset.nav = 'on';
    else delete document.body.dataset.nav;
  };

  const focusEl = (el: HTMLElement): void => {
    el.focus({ preventScroll: true });
    el.scrollIntoView?.({ block: 'nearest' });
    lastRect = el.getBoundingClientRect();
  };

  /** Puts focus inside the top screen: on open, and when the focused control goes away. */
  const ensureFocus = (): void => {
    const scope = activeScope();
    if (!scope) {
      lastScope = undefined;
      return;
    }
    const current = document.activeElement as HTMLElement | null;
    const inside =
      !!current &&
      current !== scope &&
      scope.contains(current) &&
      !disabled(current) &&
      visible(current);
    if (scope === lastScope && inside) {
      lastRect = current.getBoundingClientRect();
      return;
    }
    const list = focusables(scope);
    let target: HTMLElement | undefined;
    if (scope === lastScope && lastRect) {
      const marked = scope.querySelector<HTMLElement>('[data-autofocus]:not(:disabled)');
      const i = marked
        ? list.indexOf(marked)
        : nearestIndex(
            lastRect,
            list.map((el) => el.getBoundingClientRect()),
          );
      target = list[i];
    } else {
      target = pickFirst(scope, list);
    }
    lastScope = scope;
    if (target) focusEl(target);
  };

  const move = (dir: Dir): void => {
    const scope = activeScope();
    if (!scope) return;
    const list = focusables(scope);
    const from = document.activeElement as HTMLElement | null;
    if (!from || !list.includes(from)) return ensureFocus();
    const i = pickNeighbor(
      from.getBoundingClientRect(),
      list.map((el) => el.getBoundingClientRect()),
      dir,
    );
    const next = list[i];
    if (next) focusEl(next);
  };

  const horizontal = (dir: 'left' | 'right'): void => {
    const el = document.activeElement;
    const delta = dir === 'right' ? 1 : -1;
    if (el instanceof HTMLSelectElement) cycleSelect(el, delta);
    else if (el instanceof HTMLInputElement && el.type === 'range') adjustRange(el, delta);
    else move(dir);
  };

  const cycleTabs = (bar: HTMLElement | null, delta: number): void => {
    if (!bar) return;
    const tabs = Array.from(bar.querySelectorAll<HTMLButtonElement>('button'));
    const at = tabs.findIndex((t) => t.classList.contains('active'));
    const next = cycleIndex(tabs.length, at, delta, (i) => !!tabs[i]?.disabled);
    const tab = tabs[next];
    if (!tab || next === at) return;
    tab.click();
    requestAnimationFrame(() => {
      const active = bar.querySelector<HTMLElement>('.active');
      if (active) focusEl(active);
    });
  };

  const modifiedClick = (init: MouseEventInit): void => {
    const el = document.activeElement;
    if (!(el instanceof HTMLElement) || disabled(el)) return;
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...init }));
  };

  let keyboardOpen = false;
  /** The pad's A on a text field opens the on-screen keyboard over its screen. */
  const openKeyboard = (target: HTMLInputElement): void => {
    if (keyboardOpen) return;
    keyboardOpen = true;
    const root =
      target.closest<HTMLElement>('#ui') ?? document.getElementById('ui') ?? document.body;
    let unregister = (): void => {};
    const handle = openOsk(target, root, () => {
      keyboardOpen = false;
      unregister();
      lastScope = activeScope();
      focusEl(target);
    });
    unregister = nav.setBack(() => {
      handle.close();
      return true;
    });
  };

  const back = (): void => {
    for (let i = backs.length - 1; i >= 0; i--) {
      if (backs[i]?.()) return;
    }
  };

  const run = (command: NavCommand): void => {
    const scope = activeScope();
    if (!scope) return;
    setNavMode(true);
    const menuTabs = scope.querySelector<HTMLElement>('.menu-tabs');
    const ledgerTabs = scope.querySelector<HTMLElement>('.ledger-tabs');
    switch (command) {
      case 'up':
      case 'down':
        move(command);
        break;
      case 'left':
      case 'right':
        horizontal(command);
        break;
      case 'confirm': {
        const el = document.activeElement;
        if (el instanceof HTMLSelectElement) cycleSelect(el, 1);
        else if (el instanceof HTMLInputElement && isTextInput(el)) openKeyboard(el);
        else if (el instanceof HTMLElement && !isTextual(el) && !disabled(el)) el.click();
        break;
      }
      case 'shift':
        modifiedClick({ shiftKey: true });
        break;
      case 'ctrl':
        modifiedClick({ ctrlKey: true });
        break;
      case 'back':
      case 'start':
        back();
        break;
      case 'tabPrev':
      case 'tabNext':
        cycleTabs(menuTabs ?? ledgerTabs, command === 'tabNext' ? 1 : -1);
        break;
      case 'subPrev':
      case 'subNext':
        if (menuTabs) cycleTabs(ledgerTabs, command === 'subNext' ? 1 : -1);
        break;
    }
    nav.afterCommand?.();
    ensureFocus();
  };

  const onKeyDown = (e: KeyboardEvent): void => {
    if (!options.isActive() || e.defaultPrevented) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const scope = activeScope();
    if (!scope) return;
    const el = document.activeElement;
    if (e.code === 'Tab') {
      const list = focusables(scope);
      const i = el instanceof HTMLElement ? list.indexOf(el) : -1;
      const last = list.length - 1;
      const first = list[0];
      const end = list[last];
      if (e.shiftKey && i <= 0 && end) {
        e.preventDefault();
        focusEl(end);
      } else if (!e.shiftKey && i === last && first) {
        e.preventDefault();
        focusEl(first);
      }
      setNavMode(true);
      return;
    }
    const dir: Dir | undefined =
      e.code === 'ArrowUp'
        ? 'up'
        : e.code === 'ArrowDown'
          ? 'down'
          : e.code === 'ArrowLeft'
            ? 'left'
            : e.code === 'ArrowRight'
              ? 'right'
              : undefined;
    if (!dir) return;
    if (el instanceof HTMLTextAreaElement) return;
    const sideways = dir === 'left' || dir === 'right';
    // A slider and a text field keep Left and Right; every other control gives them to us.
    if (sideways && el instanceof HTMLInputElement && (el.type === 'range' || isTextual(el)))
      return;
    e.preventDefault();
    setNavMode(true);
    if (sideways) horizontal(dir);
    else move(dir);
  };

  const onPointer = (): void => setNavMode(false);

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('mousedown', onPointer);
  window.addEventListener('pointermove', onPointer);

  const frame = (padList: ArrayLike<PadSnapshot | null>, nowMs: number): void => {
    // Always read the pad, so a button that opened a screen is not a new press inside it.
    const commands = pads.update(padList, nowMs);
    if (!options.isActive()) return;
    for (const command of commands) run(command);
    ensureFocus();
  };

  const nav: MenuNav = {
    frame,
    afterCommand: undefined,
    setBack(handler) {
      backs.push(handler);
      return () => {
        const i = backs.indexOf(handler);
        if (i >= 0) backs.splice(i, 1);
      };
    },
    startLoop() {
      if (raf) return;
      const tick = (now: number): void => {
        raf = requestAnimationFrame(tick);
        if (typeof navigator !== 'undefined' && navigator.getGamepads && !document.hidden) {
          frame(navigator.getGamepads() as ArrayLike<PadSnapshot | null>, now);
        } else {
          frame([], now);
        }
      };
      raf = requestAnimationFrame(tick);
    },
    stopLoop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    },
    dispose() {
      nav.stopLoop();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onPointer);
      window.removeEventListener('pointermove', onPointer);
    },
  };
  return nav;
}
