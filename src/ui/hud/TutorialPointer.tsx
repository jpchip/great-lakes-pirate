import type { TutorialPointerView } from './tutorial-pointer';

/** The tutorial's "this way" pointer: an edge arrow, or a label over the mark in view. */
export function TutorialPointer({ view }: { view: TutorialPointerView }) {
  return (
    <div class="tutorial-pointer-layer" aria-hidden="false">
      <div
        class={`tutorial-pointer ${view.onScreen ? 'over' : 'edge'}`}
        style={{ left: `${view.x}px`, top: `${view.y}px` }}
        data-testid="tutorial-pointer"
        data-onscreen={String(view.onScreen)}
        data-distance={Math.round(view.distanceM)}
        role="img"
        aria-label={`This way: ${view.label}`}
      >
        {!view.onScreen && (
          <svg
            class="tutorial-pointer-arrow"
            viewBox="0 0 12 12"
            aria-hidden="true"
            data-testid="tutorial-pointer-arrow"
            style={{ transform: `rotate(${view.angle}rad)` }}
          >
            <path d="M6 0L11 9L6 7L1 9Z" />
          </svg>
        )}
        {!view.onScreen && <span class="tutorial-pointer-word">This way</span>}
        <span class="tutorial-pointer-label">{view.label}</span>
        {view.onScreen && (
          <svg class="tutorial-pointer-caret" viewBox="0 0 12 8" aria-hidden="true">
            <path d="M0 0H12L6 8Z" />
          </svg>
        )}
      </div>
    </div>
  );
}
