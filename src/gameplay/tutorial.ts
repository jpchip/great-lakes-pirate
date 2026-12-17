import type { GameContext } from '../modes/context';
import type { BuildAllow } from '../sim/hideouts/build-tools';
import {
  advance,
  hearEvent,
  lessonComplete,
  lessonFailure,
  lessonDef,
  startProgress,
  tutorialSnapshot,
  type Lesson,
  type LessonId,
  type TutorialProbe,
  type TutorialProgress,
  type TutorialSnapshot,
} from '../sim/tutorial/lessons';

/**
 * The tutorial lesson under way (plan 13 §5.1): hears the game's events through the bus's
 * tap, reads the probe the game hands it on the HUD's beat, ticks the steps off and keeps
 * the HUD card up to date. The run it plays in is a throwaway; nothing here is saved.
 */
export interface GameTutorial {
  readonly lesson: Lesson;
  readonly progress: TutorialProgress;
  readonly complete: boolean;
  /** An event from off the bus (the watch's tools and locks ashore), heard as the bus's are. */
  hear(type: string, payload: unknown): void;
  /** On the HUD's beat: reads the game and moves the lesson on. */
  update(dtS: number): void;
  snapshot(): TutorialSnapshot | undefined;
  /** The build palette this step allows, or undefined for all of it (outside build steps). */
  buildAllow(): BuildAllow | undefined;
  /** The last probe read (for the dev hook and the marks' drawing). */
  probe(): TutorialProbe | undefined;
  dispose(): void;
}

export interface TutorialDeps {
  ctx: GameContext;
  lesson: LessonId;
  probe(): TutorialProbe;
  /** The card's contents changed. */
  show(snapshot: TutorialSnapshot | undefined): void;
  /** A step done, or the lesson. */
  notice(text: string): void;
  /** The lesson went wrong past mending (the ship foundered): say so, and start it over. */
  restart(text: string): void;
}

export function attachTutorial(deps: TutorialDeps): GameTutorial {
  const lesson = lessonDef(deps.lesson);
  if (!lesson) throw new Error(`No tutorial lesson ${deps.lesson}`);
  const progress = startProgress(lesson.id);
  let last: TutorialProbe | undefined;
  let shown = '';
  let failed = false;
  const untap = deps.ctx.events.tap((type, payload) => hearEvent(progress, type, payload));

  const publish = (): void => {
    const snap = tutorialSnapshot(progress, last);
    const key = JSON.stringify(snap);
    if (key === shown) return;
    shown = key;
    deps.show(snap);
    document.body.dataset['tutorialStep'] = snap?.complete
      ? 'done'
      : (lesson.steps[progress.step]?.id ?? '');
  };

  return {
    lesson,
    progress,
    get complete() {
      return lessonComplete(progress);
    },
    hear: (type, payload) => hearEvent(progress, type, payload),
    update(dtS) {
      progress.elapsedS += dtS;
      last = deps.probe();
      const failure = failed ? undefined : lessonFailure(last);
      if (failure) {
        failed = true;
        deps.restart(failure);
        return;
      }
      const was = lessonComplete(progress);
      const done = advance(progress, last);
      if (done.length > 0) {
        if (lessonComplete(progress) && !was) deps.notice(`Lesson done: ${lesson.title}`);
        else deps.notice(`Done: ${done[done.length - 1]?.text ?? ''}`);
      }
      publish();
    },
    snapshot: () => tutorialSnapshot(progress, last),
    buildAllow: () => (lessonComplete(progress) ? undefined : lesson.steps[progress.step]?.build),
    probe: () => last,
    dispose() {
      untap();
      deps.show(undefined);
    },
  };
}
