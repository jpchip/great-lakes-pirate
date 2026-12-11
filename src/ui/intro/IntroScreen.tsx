import { introText, type IntroView } from '../../sim/character/new-run';
import { portraitDef } from '../../sim/character/backgrounds';
import { keyName } from '../keys';
import { Portrait } from '../menu/Portrait';

/**
 * A new captain's Introduction: the portrait and a few lines built from their background,
 * hideout and starting port, with the keys for this pier. The game waits behind it.
 */
export function IntroScreen({ intro, close }: { intro: IntroView; close: () => void }) {
  const paragraphs = introText(intro, {
    undock: keyName('Interact'),
    port: keyName('Port'),
    ashore: keyName('GoAshore'),
    chart: keyName('ToggleChart'),
    journal: keyName('Journal'),
  });
  return (
    <div
      class="end-screen event-scene-screen"
      data-testid="intro"
      role="dialog"
      aria-modal="true"
      aria-labelledby="intro-title"
    >
      <article class="event-scene">
        <div class="event-scene-place">{intro.portName}</div>
        <h2 class="event-scene-title" id="intro-title">
          Introduction
        </h2>
        <Portrait portrait={portraitDef(intro.portrait)} size={96} />
        {paragraphs.map((p) => (
          <p class="event-scene-body" key={p}>
            {p}
          </p>
        ))}
        <footer class="event-scene-choices">
          <button
            type="button"
            class="menu-button primary"
            data-testid="intro-close"
            autofocus
            onClick={close}
          >
            Set sail
          </button>
        </footer>
      </article>
    </div>
  );
}
