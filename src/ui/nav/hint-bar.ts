import { activeDevice } from '../keys';

/** The text a focused control offers on hover: its `title`, from itself or a parent. */
export function hintFor(el: Element | null): string {
  const holder = el?.closest('[title]');
  return holder?.getAttribute('title')?.trim() ?? '';
}

/**
 * Hover-only help (the "?" tooltips) can't be reached with a pad, so while the pad is the
 * active device the focused control's title is shown in a bar along the bottom.
 */
export function installHintBar(root: HTMLElement): void {
  const bar = document.createElement('div');
  bar.className = 'pad-hint-bar';
  bar.setAttribute('role', 'status');
  bar.hidden = true;
  root.appendChild(bar);
  const refresh = (): void => {
    const text = activeDevice.value === 'pad' ? hintFor(document.activeElement) : '';
    bar.textContent = text;
    bar.hidden = text === '';
  };
  document.addEventListener('focusin', refresh);
  document.addEventListener('focusout', () => queueMicrotask(refresh));
  activeDevice.subscribe(refresh);
}
