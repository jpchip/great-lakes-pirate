import { useEffect, useRef, useState } from 'preact/hooks';
import { signal } from '@preact/signals';
import { allPortraits, portraitDef, type BackgroundKey } from '../../sim/character/backgrounds';
import {
  checkSetup,
  NAME_MAX,
  type NameIssue,
  type NewRunSetup,
} from '../../sim/character/new-run';
import { generateCaptainName, generateShipName } from '../../sim/character/names';
import { SettingsMenu } from '../settings/SettingsMenu';
import type { SettingsControls } from '../settings/controls';
import { backgroundCards, randomSeed, type SavedRunSummary } from './model';
import { Portrait } from './Portrait';
import { EndScreen } from '../end/EndScreen';
import type { LastRun } from '../../sim/run/run-end';
import type { HallRecord } from '../../sim/run/hall';
import type { MenuNav } from '../nav/nav';
import { LESSONS, type LessonId } from '../../sim/tutorial/lessons';

/**
 * The main menu and character creation (plan 13 §5, plan 12 §2; Phase 4 piece C). The
 * menu comes up before the game boots into a run: Continue (the one run, plan 16), New
 * run, and Settings. New run is character creation: the captain's name, a portrait,
 * a background, the schooner's name and the run seed. Starting a new run over a saved
 * one asks first, since there is only ever one run.
 */

export type MenuChoice =
  | { kind: 'continue' }
  | { kind: 'new'; setup: NewRunSetup; intro?: boolean }
  /** A tutorial lesson (plan 13 §5.1): a throwaway run of its own; the saved run is left be. */
  | { kind: 'tutorial'; lesson: LessonId };

export interface MainMenuProps {
  /** Menu navigation by keys and pad; its Back steps back like Esc. */
  nav?: MenuNav | undefined;
  saved: SavedRunSummary | undefined;
  /** Why the saved run can't be continued, if it can't. */
  savedProblem: string | undefined;
  /** The last run's end, for the front page from the Hall until a new captain starts. */
  lastRun?: LastRun | undefined;
  /** The Hall of Captains (Phase 9 piece B): past runs, latest first. */
  hall?: readonly HallRecord[] | undefined;
  settings: SettingsControls;
  choose(choice: MenuChoice): void;
  /** Character creation opened or closed (the mode machine follows). */
  onCreating?(creating: boolean): void;
  /**
   * Brings in a run from an export file (plan 16 §9), offered only when there's no run.
   * Resolves to why it was refused, or undefined once the run is in (the menu reloads).
   */
  importRun?: ((file: File) => Promise<string | undefined>) | undefined;
  /** The screen to open on: the lesson list, coming back from a lesson. */
  initialScreen?: 'title' | 'tutorial' | undefined;
}

/** Import run: a file picker behind a menu button, and what came of it. */
function ImportRun({ importRun }: { importRun(file: File): Promise<string | undefined> }) {
  const input = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState<string | undefined>(undefined);
  return (
    <>
      <button
        type="button"
        class="menu-button"
        data-testid="menu-import"
        onClick={() => input.current?.click()}
      >
        Import run
        <Hint>From a file</Hint>
      </button>
      <input
        ref={input}
        type="file"
        accept=".glprun,application/json"
        hidden
        data-testid="menu-import-file"
        onChange={(e) => {
          const el = e.currentTarget;
          const file = el.files?.[0];
          el.value = '';
          if (!file) return;
          setNote('Reading the run…');
          void importRun(file)
            .then((problem) => setNote(problem ?? 'Run imported. Making ready…'))
            .catch((err: unknown) => setNote(`The run couldn't be imported: ${String(err)}`));
        }}
      />
      {note && (
        <p class="menu-note" data-testid="menu-import-note" role="status">
          {note}
        </p>
      )}
    </>
  );
}

type Screen = 'title' | 'create' | 'settings' | 'replace' | 'lastRun' | 'hall' | 'tutorial';

/** The renderer isn't up yet, so a preset change never waits for a reload here. */
const NO_RELOAD_NOTE = signal(false);

/** The dotted leader and small-caps note after a menu entry, as on a printed bill of fare. */
function Hint({ children }: { children: string }) {
  return (
    <span class="menu-hint" aria-hidden="true">
      {children}
    </span>
  );
}

function Title({
  saved,
  savedProblem,
  go,
  resume,
  importRun,
}: {
  saved: SavedRunSummary | undefined;
  savedProblem: string | undefined;
  go(screen: Screen): void;
  resume(): void;
  importRun?: ((file: File) => Promise<string | undefined>) | undefined;
}) {
  return (
    <div class="title-card poster" data-testid="main-menu">
      <div class="title-kicker">Lake Superior, 1900</div>
      <h1 class="title-name">
        Great Lakes <span class="title-name-big">Pirate</span>
      </h1>
      <div class="rule-ornament" aria-hidden="true" />
      {saved && (
        <div class="title-saved" data-testid="saved-run">
          <Portrait portrait={portraitDef(saved.portrait)} size={52} />
          <div>
            <div class="title-saved-name">
              Captain {saved.captain} of the <i>{saved.shipName}</i>
            </div>
            <div class="title-saved-meta">
              {saved.background} · {saved.where} · {saved.when} · {saved.purse}
            </div>
          </div>
        </div>
      )}
      {savedProblem && <p class="menu-note">{savedProblem}</p>}
      <nav class="title-buttons">
        {saved && (
          <button
            type="button"
            class="menu-button primary"
            data-testid="menu-continue"
            onClick={resume}
          >
            Continue
          </button>
        )}
        <button
          type="button"
          class={`menu-button${saved ? '' : ' primary'}`}
          data-testid="menu-new-run"
          onClick={() => go(saved ? 'replace' : 'create')}
        >
          New run
        </button>
        <button
          type="button"
          class="menu-button"
          data-testid="menu-tutorial"
          onClick={() => go('tutorial')}
        >
          Tutorial
        </button>
        <button
          type="button"
          class="menu-button"
          data-testid="menu-hall"
          onClick={() => go('hall')}
        >
          Hall of Captains
        </button>
        {!saved && importRun && <ImportRun importRun={importRun} />}
        <button
          type="button"
          class="menu-button"
          data-testid="menu-settings"
          onClick={() => go('settings')}
        >
          Settings
          <Hint>Keys &amp; sound</Hint>
        </button>
      </nav>
      <p class="title-imprint" aria-hidden="true">
        Printed at the Duluth Daily Lantern Job Office · No. {__GAME_VERSION__}
      </p>
    </div>
  );
}

/**
 * The tutorial's lessons (plan 13 §5.1). Each opens on its own in the waters round Hermit
 * Island, in a run that's never saved: the captain's run, if there is one, is left as it is.
 */
function Tutorial({ start, back }: { start(lesson: LessonId): void; back(): void }) {
  return (
    <div class="menu" data-testid="tutorial-menu">
      <header class="menu-header">
        <h2>Tutorial</h2>
        <span class="menu-paused">Hermit Island</span>
      </header>
      <p class="menu-note">
        Short lessons, each set up on its own off Hermit Island in the Apostles. Nothing you do here
        is saved, and your run is left as it is.
      </p>
      <ol class="tutorial-lessons">
        {LESSONS.map((l) => (
          <li key={l.id} data-testid={`tutorial-lesson-${l.id}`}>
            <div>
              <div class="tutorial-lesson-name">{l.title}</div>
              <div class="tutorial-lesson-blurb">{l.blurb}</div>
            </div>
            <button
              type="button"
              class="menu-button primary"
              data-testid={`tutorial-start-${l.id}`}
              onClick={() => start(l.id)}
            >
              Start
            </button>
          </li>
        ))}
      </ol>
      <footer class="menu-footer">
        <button type="button" class="menu-button" onClick={back}>
          Back (Esc)
        </button>
      </footer>
    </div>
  );
}

function hallMatchesLastRun(r: HallRecord, last: LastRun): boolean {
  return (
    r.captain === last.captain && r.shipName === last.shipName && r.endedAtIso === last.endedAtIso
  );
}

/** The Hall of Captains (plan 13 §5, plan 12 §9): each past run, opened for its summary. */
function Hall({
  records,
  lastRun,
  go,
  back,
}: {
  records: readonly HallRecord[];
  lastRun: LastRun | undefined;
  go(screen: Screen): void;
  back(): void;
}) {
  const [open, setOpen] = useState<number | undefined>(undefined);
  return (
    <div class="menu hall" data-testid="hall-of-captains">
      <header class="menu-header">
        <h2>Hall of Captains</h2>
        <span class="menu-paused">
          {records.length} captain{records.length === 1 ? '' : 's'}
        </span>
      </header>
      {records.length === 0 ? (
        <p class="menu-note" data-testid="hall-empty">
          No captain's run has ended yet. When one does, the lake will remember it here.
        </p>
      ) : (
        <ol class="hall-list">
          {records.map((r, i) => (
            <li key={`${r.endedAtIso}|${r.captain}`} class="hall-entry" data-testid="hall-entry">
              <button
                type="button"
                class="hall-row"
                aria-expanded={open === i}
                onClick={() => setOpen(open === i ? undefined : i)}
              >
                <Portrait portrait={portraitDef(r.portrait)} size={44} />
                <span class="hall-names">
                  <span class="hall-name">
                    Captain {r.captain}
                    {r.nickname && (
                      <span class="hall-nick" data-testid="hall-nickname">
                        {' '}
                        &ldquo;{r.nickname}&rdquo;
                      </span>
                    )}
                  </span>
                  <span class="hall-meta">
                    of the <i>{r.shipName}</i> · {r.epitaph}
                    {r.transferred && (
                      <span class="hall-transferred" data-testid="hall-transferred">
                        {' '}
                        · Transferred
                      </span>
                    )}
                  </span>
                </span>
              </button>
              {open === i && (
                <div class="hall-detail" data-testid="hall-detail">
                  <p class="hall-headline">{r.headline}</p>
                  <dl>
                    {r.summary.map((row) => (
                      <div key={row.label}>
                        <dt>{row.label}</dt>
                        <dd>{row.value}</dd>
                      </div>
                    ))}
                  </dl>
                  {lastRun && hallMatchesLastRun(r, lastRun) && (
                    <button
                      type="button"
                      class="port-mini"
                      data-testid="hall-read-front-page"
                      onClick={() => go('lastRun')}
                    >
                      Read the front page
                    </button>
                  )}
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
      <footer class="menu-footer">
        <button type="button" class="menu-button" data-testid="hall-back" onClick={back}>
          Back (Esc)
        </button>
      </footer>
    </div>
  );
}

function Replace({ saved, go }: { saved: SavedRunSummary; go(screen: Screen): void }) {
  return (
    <div class="title-card" data-testid="menu-replace">
      <h2>Give up the {saved.shipName}?</h2>
      <p>
        There is only ever one run. A new captain ends Captain {saved.captain}'s for good: the ship,
        the purse and everything stashed go with it.
      </p>
      <nav class="title-buttons">
        <button type="button" class="menu-button" onClick={() => go('title')}>
          Keep sailing
        </button>
        <button
          type="button"
          class="menu-button danger"
          data-testid="menu-replace-confirm"
          onClick={() => go('create')}
        >
          Start a new captain
        </button>
      </nav>
    </div>
  );
}

function Create({ back, start }: { back(): void; start(setup: NewRunSetup): void }) {
  const cards = backgroundCards();
  const [name, setName] = useState('');
  const [shipName, setShipName] = useState('');
  const [background, setBackground] = useState<BackgroundKey>('deckhand');
  const [portrait, setPortrait] = useState(() => allPortraits()[0]?.id ?? '');
  const [seed, setSeed] = useState(() => randomSeed());
  const [tried, setTried] = useState(false);
  const checked = checkSetup({ name, shipName, background, portrait, seed });
  const bad = (field: string): boolean => tried && checked.problems.includes(field as never);
  const chosen = cards.find((c) => c.key === background);
  const submit = (e: Event): void => {
    e.preventDefault();
    setTried(true);
    if (checked.problems.length === 0) start(checked.setup);
  };
  const problemText = (why: NameIssue | undefined, noun: string): string =>
    why === 'long'
      ? `Too long: ${NAME_MAX} letters at most.`
      : why === 'chars'
        ? `${noun} needs a name with letters in it.`
        : `${noun} needs a name.`;
  const text = (set: (v: string) => void) => (e: Event) =>
    set((e.currentTarget as HTMLInputElement).value);

  return (
    <form class="menu create" data-testid="character-creation" onSubmit={submit}>
      <header class="menu-header">
        <h2>A new captain</h2>
        <span class="menu-paused">May 7, 1900</span>
      </header>
      <div class="create-top">
        <div class="create-portrait">
          <Portrait portrait={portraitDef(portrait)} size={112} />
        </div>
        <div class="create-names">
          <label class={`menu-row${bad('name') ? ' bad' : ''}`}>
            <span>Captain's name</span>
            <span class="create-seed">
              <input
                data-testid="create-name"
                value={name}
                placeholder="Name your captain"
                maxLength={NAME_MAX}
                onInput={text(setName)}
              />
              <button
                type="button"
                class="port-mini"
                data-testid="create-name-generate"
                title="A name to suit the likeness"
                onClick={() =>
                  setName(generateCaptainName(portraitDef(portrait).body, Math.random))
                }
              >
                Generate
              </button>
            </span>
          </label>
          {bad('name') && (
            <p class="menu-note bad" data-testid="create-name-problem">
              {problemText(checked.reasons.name, 'A captain')}
            </p>
          )}
          <label class={`menu-row${bad('shipName') ? ' bad' : ''}`}>
            <span>Your schooner</span>
            <span class="create-seed">
              <input
                data-testid="create-ship"
                value={shipName}
                placeholder="Name your schooner"
                maxLength={NAME_MAX}
                onInput={text(setShipName)}
              />
              <button
                type="button"
                class="port-mini"
                data-testid="create-ship-generate"
                title="A schooner's name"
                onClick={() => setShipName(generateShipName(Math.random))}
              >
                Generate
              </button>
            </span>
          </label>
          {bad('shipName') && (
            <p class="menu-note bad" data-testid="create-ship-problem">
              {problemText(checked.reasons.shipName, 'A schooner')}
            </p>
          )}
          <label class={`menu-row${bad('seed') ? ' bad' : ''}`}>
            <span>Run seed</span>
            <span class="create-seed">
              <input
                data-testid="create-seed"
                value={seed}
                maxLength={64}
                onInput={text(setSeed)}
              />
              <button
                type="button"
                class="port-mini"
                title="A new seed"
                onClick={() => setSeed(randomSeed())}
              >
                New
              </button>
            </span>
          </label>
          {tried && checked.problems.length > 0 && (
            <p class="menu-note bad" data-testid="create-problem">
              Every captain needs a name, a schooner with a name and a seed.
            </p>
          )}
        </div>
      </div>

      <h3 class="create-heading">Likeness</h3>
      <div class="create-portraits" role="radiogroup" aria-label="Likeness">
        {allPortraits().map((p) => (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={p.id === portrait}
            class={`create-portrait-pick${p.id === portrait ? ' chosen' : ''}`}
            data-testid={`portrait-${p.id.slice('portrait.'.length)}`}
            title={p.name}
            onClick={() => setPortrait(p.id)}
          >
            <Portrait portrait={p} size={44} />
          </button>
        ))}
      </div>

      <h3 class="create-heading">Background</h3>
      <div class="create-backgrounds" role="radiogroup" aria-label="Background">
        {cards.map((c) => (
          <button
            key={c.key}
            type="button"
            role="radio"
            aria-checked={c.key === background}
            class={`create-background${c.key === background ? ' chosen' : ''}`}
            data-testid={`background-${c.key}`}
            onClick={() => setBackground(c.key)}
          >
            <span class="create-background-name">{c.name}</span>
            <span class="create-background-port">
              {c.port}
              {c.harderStart && <span class="create-harder"> · harder start</span>}
            </span>
          </button>
        ))}
      </div>
      {chosen && (
        <div class="create-detail" data-testid="background-detail">
          <p class="create-blurb">{chosen.blurb}</p>
          <dl class="create-facts">
            <dt>Starts with</dt>
            <dd>
              {chosen.purse} and {chosen.cargo}
            </dd>
            <dt>Starting port</dt>
            <dd>
              {chosen.port}
              {chosen.harderStart && ' (busier and better policed: a harder start)'}
            </dd>
            <dt>Hideout</dt>
            <dd>
              The stash at {chosen.hideout}
              {chosen.tenure && `, ${chosen.tenure}`}
            </dd>
          </dl>
          <ul class="create-perks">
            {chosen.perks.map((p) => (
              <li key={p.name}>
                <b>{p.name}.</b> {p.text}
              </li>
            ))}
          </ul>
        </div>
      )}

      <footer class="menu-footer create-footer">
        <button type="button" class="menu-button" onClick={back}>
          Back
        </button>
        <button type="submit" class="menu-button primary" data-testid="create-start">
          Set out from {chosen?.port ?? 'port'}
        </button>
      </footer>
    </form>
  );
}

export function MainMenu({
  nav,
  saved,
  savedProblem,
  lastRun,
  hall = [],
  settings,
  choose,
  onCreating,
  importRun,
  initialScreen = 'title',
}: MainMenuProps) {
  const [screen, setScreenState] = useState<Screen>(initialScreen);
  // The screen as of the last change, read by the Esc listener, which is added once: a
  // listener re-added after each render would miss an Esc pressed before the effect ran.
  const current = useRef<Screen>(initialScreen);
  const setScreen = (next: Screen): void => {
    if ((next === 'create') !== (current.current === 'create')) onCreating?.(next === 'create');
    current.current = next;
    setScreenState(next);
  };
  // Esc steps back to the title (plan 13 §6); the front page opened from the Hall returns there.
  useEffect(() => {
    const back = (): boolean => {
      if (current.current === 'title') return false;
      setScreen(current.current === 'lastRun' ? 'hall' : 'title');
      return true;
    };
    const onKey = (e: KeyboardEvent): void => {
      if (e.code === 'Escape' && back()) e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    const unregister = nav?.setBack(back);
    return () => {
      window.removeEventListener('keydown', onKey);
      unregister?.();
    };
  }, []);
  return (
    <div class="front" data-testid="front-menu" data-screen={screen}>
      <div class="front-sky" />
      <div class="front-body">
        {screen === 'title' && (
          <Title
            saved={saved}
            savedProblem={savedProblem}
            go={setScreen}
            resume={() => choose({ kind: 'continue' })}
            importRun={importRun}
          />
        )}
        {screen === 'hall' && (
          <Hall records={hall} lastRun={lastRun} go={setScreen} back={() => setScreen('title')} />
        )}
        {screen === 'replace' && saved && <Replace saved={saved} go={setScreen} />}
        {screen === 'tutorial' && (
          <Tutorial
            start={(lesson) => choose({ kind: 'tutorial', lesson })}
            back={() => setScreen('title')}
          />
        )}
        {screen === 'lastRun' && lastRun && (
          <EndScreen run={lastRun} onMenu={() => setScreen('hall')} menuLabel="Back (Esc)" />
        )}
        {screen === 'create' && (
          <Create
            back={() => setScreen('title')}
            start={(setup) => choose({ kind: 'new', setup, intro: true })}
          />
        )}
        {screen === 'settings' && (
          <SettingsMenu
            settings={settings.current}
            bindings={settings.bindings}
            update={settings.update}
            rebind={settings.rebind}
            resetBindings={settings.resetBindings}
            padBindings={settings.padBindings}
            rebindPad={settings.rebindPad}
            resetPadBindings={settings.resetPadBindings}
            close={() => setScreen('title')}
            reloadNote={NO_RELOAD_NOTE}
            audio={settings.audio}
            fromMainMenu
          />
        )}
      </div>
    </div>
  );
}
