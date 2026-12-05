/**
 * The pure parts of menu navigation (plan 13 §9): which control lies next in a direction,
 * and how a tab bar, a select or a slider steps. No DOM here, so tests run in node.
 */

export type Dir = 'up' | 'down' | 'left' | 'right';

export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const centreX = (r: Rect): number => (r.left + r.right) / 2;
const centreY = (r: Rect): number => (r.top + r.bottom) / 2;

/**
 * The index of the candidate to move to from `from` in `dir`, or -1 if none lies that way.
 * A candidate must have its centre more than a pixel past the current one; the score is
 * the gap along the direction plus twice the gap across it, so the nearest control in line
 * wins over a nearer one off to the side.
 */
export function pickNeighbor(from: Rect, candidates: readonly Rect[], dir: Dir): number {
  let best = -1;
  let bestScore = Infinity;
  candidates.forEach((c, i) => {
    const dx = centreX(c) - centreX(from);
    const dy = centreY(c) - centreY(from);
    const past =
      dir === 'right' ? dx > 1 : dir === 'left' ? dx < -1 : dir === 'down' ? dy > 1 : dy < -1;
    if (!past) return;
    const horizontal = dir === 'left' || dir === 'right';
    const along = horizontal
      ? dir === 'right'
        ? Math.max(0, c.left - from.right)
        : Math.max(0, from.left - c.right)
      : dir === 'down'
        ? Math.max(0, c.top - from.bottom)
        : Math.max(0, from.top - c.bottom);
    const across = horizontal
      ? Math.max(0, c.top - from.bottom, from.top - c.bottom)
      : Math.max(0, c.left - from.right, from.left - c.right);
    const score = along + 2 * across;
    if (score < bestScore) {
      bestScore = score;
      best = i;
    }
  });
  return best;
}

/** The candidate whose centre is nearest `from`'s, for when the focused control vanishes. */
export function nearestIndex(from: Rect, candidates: readonly Rect[]): number {
  let best = -1;
  let bestD = Infinity;
  candidates.forEach((c, i) => {
    const d = Math.hypot(centreX(c) - centreX(from), centreY(c) - centreY(from));
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  });
  return best;
}

/**
 * `current` moved by `delta` through `length` items, wrapping and skipping any disabled
 * one. Stays put if every other item is disabled.
 */
export function cycleIndex(
  length: number,
  current: number,
  delta: number,
  disabled: (index: number) => boolean = () => false,
): number {
  if (length <= 0) return current;
  const step = delta < 0 ? -1 : 1;
  let i = current;
  for (let n = 0; n < length; n++) {
    i = (((i + step) % length) + length) % length;
    if (!disabled(i)) return i;
  }
  return current;
}

/** A slider value moved by `delta` steps, kept inside its range and on its step grid. */
export function stepValue(
  value: number,
  min: number,
  max: number,
  step: number,
  delta: number,
): number {
  const stepped = Math.round((value + delta * step - min) / step) * step + min;
  return Math.min(max, Math.max(min, Number(stepped.toFixed(6))));
}
