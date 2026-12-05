/**
 * An on-screen keyboard for the text fields (names, the seed) when the controller opens one
 * (plan 13 §9). The keys are plain buttons in a dialog, so the menu navigation moves over
 * them and A types; X is backspace and Y a space; B (back) or Done closes it.
 */

export type KeyOp = { kind: 'char'; ch: string } | { kind: 'backspace' } | { kind: 'space' };

/** `value` after one key, kept inside `maxLength` (0 or less: no limit). */
export function typeInto(value: string, op: KeyOp, maxLength: number): string {
  const limit = maxLength > 0 ? maxLength : Infinity;
  if (op.kind === 'backspace') return value.slice(0, -1);
  const add = op.kind === 'space' ? ' ' : op.ch;
  return value.length + add.length > limit ? value : value + add;
}

export const OSK_ROWS: readonly string[] = ['1234567890', 'qwertyuiop', "asdfghjkl'", 'zxcvbnm.-,'];

export interface OskHandle {
  close(): void;
}

/** Opens the keyboard over `root`, typing into `target`; `onClose` runs once when it shuts. */
export function openOsk(
  target: HTMLInputElement,
  root: HTMLElement,
  onClose: () => void,
): OskHandle {
  let upper = false;
  const backdrop = document.createElement('div');
  backdrop.className = 'menu-backdrop osk-backdrop';
  backdrop.dataset['testid'] = 'osk';
  const dialog = document.createElement('div');
  dialog.className = 'menu osk';
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-label', 'Keyboard');
  const shown = document.createElement('div');
  shown.className = 'osk-value';
  shown.setAttribute('aria-live', 'polite');
  const grid = document.createElement('div');
  grid.className = 'osk-grid';
  const hint = document.createElement('p');
  hint.className = 'menu-note';
  hint.textContent = 'A types · X backspace · Y space · B done';

  const refresh = (): void => {
    shown.textContent = target.value === '' ? ' ' : target.value;
    for (const key of grid.querySelectorAll<HTMLButtonElement>('button[data-ch]')) {
      const ch = key.dataset['ch'] ?? '';
      key.textContent = upper ? ch.toUpperCase() : ch;
    }
  };
  const apply = (op: KeyOp): void => {
    const next = typeInto(target.value, op, target.maxLength);
    if (next === target.value) return;
    target.value = next;
    target.dispatchEvent(new Event('input', { bubbles: true }));
    refresh();
  };
  const button = (
    label: string,
    className: string,
    onPress: (e: MouseEvent) => void,
  ): HTMLButtonElement => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `menu-button osk-key ${className}`.trim();
    b.textContent = label;
    b.addEventListener('click', onPress);
    return b;
  };
  // X (shift-click) is backspace and Y (ctrl-click) a space, whichever key is focused.
  const modified = (e: MouseEvent): boolean => {
    if (e.shiftKey) apply({ kind: 'backspace' });
    else if (e.ctrlKey) apply({ kind: 'space' });
    else return false;
    return true;
  };
  for (const row of OSK_ROWS) {
    for (const ch of row) {
      const key = button(ch, '', (e) => {
        if (!modified(e)) apply({ kind: 'char', ch: upper ? ch.toUpperCase() : ch });
      });
      key.dataset['ch'] = ch;
      if (ch === 'a') key.dataset['autofocus'] = '';
      grid.appendChild(key);
    }
  }
  const controls = document.createElement('div');
  controls.className = 'osk-controls';
  const shift = button('Shift', 'osk-wide', (e) => {
    if (modified(e)) return;
    upper = !upper;
    shift.setAttribute('aria-pressed', String(upper));
    refresh();
  });
  shift.setAttribute('aria-pressed', 'false');
  const space = button('Space', 'osk-wide', (e) => {
    if (!e.shiftKey && !e.ctrlKey) apply({ kind: 'space' });
    else modified(e);
  });
  const back = button('Backspace', 'osk-wide', (e) => {
    if (!e.ctrlKey) apply({ kind: 'backspace' });
    else modified(e);
  });
  const done = button('Done', 'osk-wide primary', () => close());
  controls.append(shift, space, back, done);
  dialog.append(shown, grid, controls, hint);
  backdrop.appendChild(dialog);

  let closed = false;
  function close(): void {
    if (closed) return;
    closed = true;
    backdrop.remove();
    onClose();
  }
  refresh();
  root.appendChild(backdrop);
  return { close };
}
