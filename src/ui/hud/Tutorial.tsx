import type { LessonId, TutorialSnapshot } from '../../sim/tutorial/lessons';
import { keyText } from '../keys';

/**
 * The tutorial's card on the HUD (plan 13 §5.1): the lesson, the step under way with how
 * to do it and, for a buoy or a flag, how far off it lies; the steps done above it. Once
 * the lesson's done it says so and offers the next one, or the lesson list.
 */

export interface TutorialActions {
  restart(): void;
  start(lesson: LessonId): void;
  /** Back to the main menu (the lesson list). */
  leave(): void;
}

export function TutorialCard({
  tutorial,
  actions,
}: {
  tutorial: TutorialSnapshot;
  actions: TutorialActions;
}) {
  const t = tutorial;
  return (
    <aside class="tutorial-card" data-testid="tutorial-card" data-lesson={t.lesson}>
      <div class="first-week-head">
        <span class="hud-label first-week-kicker">Tutorial · {t.title}</span>
        <span class="hud-num" data-testid="tutorial-count">
          {t.complete ? `${t.total}/${t.total}` : `${t.number}/${t.total}`}
        </span>
      </div>
      {t.done.length === 0 && !t.complete && <p class="tutorial-intro">{t.intro}</p>}
      {t.done.length > 0 && (
        <ol class="tutorial-done" data-testid="tutorial-done">
          {t.done.map((text) => (
            <li key={text}>
              <span class="first-week-box" aria-hidden="true">
                ✓
              </span>
              <span>{text}</span>
            </li>
          ))}
        </ol>
      )}
      {t.step && (
        <div class="tutorial-step" data-testid="tutorial-step">
          <div class="first-week-next">
            {t.number}. {t.step.text}
          </div>
          <div class="tutorial-hint">{keyText(t.step.hint, t.step.keys)}</div>
          {t.step.mark && (
            <div class="tutorial-mark hud-num" data-testid="tutorial-mark">
              {t.step.mark}
            </div>
          )}
        </div>
      )}
      {t.complete && (
        <div class="tutorial-step" data-testid="tutorial-complete">
          <div class="first-week-next">Lesson done.</div>
          <div class="tutorial-hint">{t.outro}</div>
        </div>
      )}
      <div class="tutorial-buttons">
        {t.complete && t.next && (
          <button
            type="button"
            class="menu-button primary"
            data-testid="tutorial-next"
            onClick={() => t.next && actions.start(t.next.id)}
          >
            Next: {t.next.title}
          </button>
        )}
        <button
          type="button"
          class="menu-button"
          data-testid="tutorial-restart"
          onClick={() => actions.restart()}
        >
          {t.complete ? 'Again' : 'Restart'}
        </button>
        <button
          type="button"
          class="menu-button"
          data-testid="tutorial-leave"
          onClick={() => actions.leave()}
        >
          Lessons
        </button>
      </div>
    </aside>
  );
}
