import { signal } from '@preact/signals';
import type { WheelView } from '../../gameplay/pad-wheel';

/** The radial wheel the pad opens (gameplay/pad-wheel); main sets it every frame. */
export const wheelView = signal<WheelView | undefined>(undefined);

export function setWheelView(view: WheelView | undefined): void {
  const now = wheelView.peek();
  if (!view && !now) return;
  // A new object every frame would redraw every frame: only change what's different.
  if (view && now && now.title === view.title && sameSlices(now, view)) return;
  wheelView.value = view;
}

function sameSlices(a: WheelView, b: WheelView): boolean {
  return (
    a.slices.length === b.slices.length &&
    a.slices.every((s, i) => s.label === b.slices[i]?.label && s.selected === b.slices[i]?.selected)
  );
}

/** Choices set round a ring, the first at the top, then clockwise. */
export function Wheel({ view }: { view: WheelView | undefined }) {
  if (!view) return null;
  const n = view.slices.length;
  return (
    <div class="pad-wheel" data-testid="pad-wheel" role="menu" aria-label={view.title}>
      <div class="pad-wheel-title">{view.title}</div>
      {view.slices.map((s, i) => {
        const a = (i / n) * Math.PI * 2;
        return (
          <div
            key={i}
            role="menuitem"
            class={`pad-wheel-slice${s.selected ? ' selected' : ''}`}
            style={{ left: `${50 + Math.sin(a) * 38}%`, top: `${50 - Math.cos(a) * 38}%` }}
          >
            {s.label}
          </div>
        );
      })}
    </div>
  );
}
