import { render } from 'preact';
import { computed, effect, signal } from '@preact/signals';
import type { Action } from '../core/input';
import type { SettingsStore } from '../core/settings';
import { Hud } from './hud/Hud';
import { IntroScreen } from './intro/IntroScreen';
import type { IntroView } from '../sim/character/new-run';
import { FootHud, type FootHudView } from './hud/FootHud';
import { StealthHud } from './hud/StealthHud';
import { TutorialPointer } from './hud/TutorialPointer';
import type { TutorialPointerView } from './hud/tutorial-pointer';
import type { StealthHudSnapshot } from './hud/stealth-model';
import type { HudSnapshot } from './hud/model';
import type { CaptionView } from '../audio/captions';
import { Captions } from './hud/Captions';
import { SettingsMenu } from './settings/SettingsMenu';
import { settingsControls, type AudioVolumes } from './settings/controls';
import { LoadingScreen } from './loading/LoadingScreen';
import { ShipCardView } from './hud/ShipCardView';
import { HailForecastView } from './hud/HailForecastView';
import type { HailForecast } from './hud/hail-forecast';
import { AimHud, TargetCardView } from './hud/AimHud';
import { Wheel, wheelView } from './hud/Wheel';
import type { AimHudSnapshot, TargetCardSnapshot } from '../gameplay/aim';
import type { ShipCard } from './hud/ship-card';
import { ChartHud, type ChartHudActions } from './chart/ChartHud';
import type { ChartHudSnapshot } from './chart/model';
import type { LoadingScreen as LoadingModel } from './loading/model';
import { PortScreen, type PortActions } from './port/PortScreen';
import { Journal } from './port/Ledger';
import type { LedgerSnapshot, PortSnapshot, PortTab } from './port/model';
import { SmugglerScreen, type SmugglerActions } from './port/SmugglerScreen';
import type { SmugglerSnapshot } from './port/smuggler-model';
import { BoardingScreen } from './boarding/BoardingScreen';
import type { BoardingActions, BoardingSnapshot } from './boarding/model';
import { LieDialog, StashScreen } from './stash/StashScreen';
import { SleepDialog } from './hideout/SleepDialog';
import { SledDialog } from './hud/SledDialog';
import type { SledActions, SledView } from '../gameplay/sled-picker';
import type { SleepActions, SleepView } from '../gameplay/hideout-life';
import type { StashSnapshot } from './stash/model';
import type { StashActions } from '../gameplay/stash';
import { FirstWeekPage, FirstWeekTracker } from './hud/FirstWeek';
import { TutorialCard, type TutorialActions } from './hud/Tutorial';
import type { TutorialSnapshot } from '../sim/tutorial/lessons';
import type { FirstWeekSnapshot } from '../gameplay/captain';
import { AmbitionsContext, AmbitionsTracker, type AmbitionActions } from './hud/Ambitions';
import type { AmbitionsSnapshot } from '../gameplay/ambitions';
import { NoticeLogContext } from './hud/NoticeLog';
import type { NoticeLogEntry } from './hud/notices';
import { JailScreen } from './jail/JailScreen';
import type { JailActions, JailSnapshot } from './jail/model';
import { EndScreen } from './end/EndScreen';
import type { LastRun } from '../sim/run/run-end';
import { MostWantedPage } from './news/MostWantedPage';
import type { MostWantedPage as FrontPageModel } from '../sim/news/papers';
import type { EventSceneView } from '../gameplay/events';
import { EventScene, type EventSceneActions } from './events/EventScene';
import type { MenuNav } from './nav/nav';
import './theme.css';

/**
 * The Preact DOM overlay above the canvas (plan 01 §2.2, plan 13 §3): the sailing HUD
 * and the settings screen. It reads the sim through HUD snapshots and the settings
 * store; the game reacts to settings through the store, never through the UI.
 */

export interface GameUiOptions {
  root: HTMLElement;
  /** Menu navigation by keys and pad; Back goes to the same close as Esc. */
  nav?: MenuNav | undefined;
  settings: SettingsStore;
  /** The menu opened or closed: pause or resume the game. */
  onMenu(open: boolean): void;
  /** The chart HUD's buttons (Phase 3 piece D). */
  chart?: Omit<ChartHudActions, 'toggleSailOn'> | undefined;
  /** "Take to the chart" at the soft edge. */
  onTakeToChart?: (() => void) | undefined;
  /** The HUD's "Wait" while anchored or alongside: opens the lie-at-anchor choice. */
  onWait?: (() => void) | undefined;
  /** The HUD's and port screen's "Go ashore" (Phase 7 piece A). */
  onGoAshore?: (() => void) | undefined;
  /** The on-foot HUD's prompt button: does what F would. */
  onFootPrompt?: (() => void) | undefined;
  /** Put the First Week tracker away or bring it back (Phase 4 piece C). */
  setFirstWeekHidden?: ((hidden: boolean) => void) | undefined;
  /** Clear the finished First Week mark from the journal. */
  clearFirstWeek?: (() => void) | undefined;
  /** Pinning Ambitions, clearing their marks and folding the HUD's list (Phase 8 piece H). */
  ambitions?: AmbitionActions | undefined;
  /** The port screen's buttons and the journal's (Phase 4 piece B). */
  port?: (PortActions & { closeJournal(): void; openDocked(): void }) | undefined;
  /** Alongside the island smuggler (Phase 4 piece H). */
  smuggler?: SmugglerActions | undefined;
  /** Boarding a prize (Phase 6 piece D). */
  boarding?: BoardingActions | undefined;
  /** The stash screen's buttons and the lie-at-anchor choice (Phase 4 piece E). */
  stash?: StashActions | undefined;
  /** The game's sound volumes, when it has Web Audio. */
  audio?: AudioVolumes | undefined;
  /** The port screen's tab as shown, or undefined when it's closed (piece J's sounds). */
  onPortTab?: ((tab: PortTab | undefined) => void) | undefined;
  /** The jail screens' buttons (Phase 5 piece D). */
  jail?: JailActions | undefined;
  /** "Abandon run" on the pause menu, confirmed (plan 16 §3). */
  onAbandon?: (() => void) | undefined;
  /** "Export run" on the pause menu (plan 16 §9). */
  onExport?: (() => Promise<string>) | undefined;
  /** From the end screen to the main menu. */
  onEndMenu?: (() => void) | undefined;
  /**
   * In a tutorial lesson (plan 13 §5.1): its card's buttons, and the pause menu's, which
   * offer these instead of Export and Abandon (there's no run to export or end).
   */
  tutorial?: TutorialActions | undefined;
  /** The tier-5 front page was put down (piece F). */
  onFrontPageClosed?: (() => void) | undefined;
  /** The new captain's Introduction was dismissed. */
  onIntroClosed?: (() => void) | undefined;
  /** A sandbox event's scene (Phase 9 piece A): a choice, or putting it away. */
  eventScene?: EventSceneActions | undefined;
}

export interface GameUi {
  setHud(snapshot: HudSnapshot | undefined): void;
  /** The on-foot HUD (Phase 7 piece A); undefined hides it. */
  setFootHud(snapshot: FootHudView | undefined): void;
  /** The stealth HUD in a district at night (Phase 7 piece D); undefined hides it. */
  setStealthHud(snapshot: StealthHudSnapshot | undefined): void;
  /** The chart HUD; undefined hides it. */
  setChart(snapshot: ChartHudSnapshot | undefined): void;
  setSpyglass(on: boolean): void;
  /** Aim mode's HUD and the target card (Phase 6 piece B); undefined hides them. */
  setAim(hud: AimHudSnapshot | undefined, card: TargetCardSnapshot | undefined): void;
  /** Captions for directional sounds (plan 15 §5), newest first. */
  setCaptions(captions: readonly CaptionView[]): void;
  /** The "look her over" / hail card (Phase 4 piece D); undefined hides it. */
  setShipCard(card: ShipCard | undefined): void;
  /** A law ship's hail and what heaving to or running comes to; undefined hides it. */
  setHailForecast(card: HailForecast | undefined): void;
  /** Show the "antialiasing needs a reload" note under the preset picker. */
  setReloadNote(on: boolean): void;
  /** The fade to fog while a zone loads; undefined lifts it. */
  setLoading(screen: LoadingModel | undefined): void;
  /** The port screen; undefined closes it. */
  setPort(snapshot: PortSnapshot | undefined): void;
  /** The journal's ledger at the helm; undefined closes it. */
  setJournal(snapshot: LedgerSnapshot | undefined): void;
  /**
   * Whether the ship sails on behind the open journal (true) or is held (false);
   * undefined where the choice isn't offered, as in an arena.
   */
  setJournalSailing(on: boolean | undefined): void;
  /** The island smuggler's screen; undefined closes it. */
  setSmuggler(snapshot: SmugglerSnapshot | undefined): void;
  /** The boarding panel, the looting screen and the aftermath; undefined closes them. */
  setBoarding(snapshot: BoardingSnapshot | undefined): void;
  /** The stash screen; undefined closes it (Phase 4 piece E). */
  setStash(snapshot: StashSnapshot | undefined): void;
  /** The lie-at-anchor choice: true opens it, false closes it; `docked` titles it alongside. */
  setLie(open: boolean, docked?: boolean): void;
  /** The bunk's sleep choice (Phase 8 piece F); undefined closes it. */
  setSleep(view: SleepView | undefined): void;
  /** The sleep choice's buttons, once hideout life is attached. */
  attachSleep(actions: SleepActions): void;
  /** The hand sled's picker (piece M); undefined closes it. */
  setSled(view: SledView | undefined): void;
  attachSled(actions: SledActions | undefined): void;
  /** The First Week checklist (Phase 4 piece C); undefined for a run without one. */
  setFirstWeek(snapshot: FirstWeekSnapshot | undefined): void;
  /** The tutorial lesson's card (plan 13 §5.1); undefined hides it. */
  setTutorial(snapshot: TutorialSnapshot | undefined): void;
  /** The tutorial's "this way" pointer toward the current mark; undefined hides it. */
  setTutorialPointer(view: TutorialPointerView | undefined): void;
  /** Ambitions (Phase 8 piece H): the HUD's pinned list and the ledger's page. */
  setAmbitions(snapshot: AmbitionsSnapshot | undefined): void;
  /** The notices that went by on the HUD, newest first: the journal's Messages page. */
  setNoticeLog(log: readonly NoticeLogEntry[]): void;
  /** The jail, bail and release screens (piece D); undefined closes them. */
  setJail(snapshot: JailSnapshot | undefined): void;
  /** The run is over: the front page and summary over everything. */
  setEnd(run: LastRun | undefined): void;
  /** The tier-5 full-screen front page (Phase 5 piece F); undefined puts it away. */
  setFrontPage(page: FrontPageModel | undefined): void;
  /** A new captain's Introduction; undefined puts it away. */
  setIntro(intro: IntroView | undefined): void;
  /** A sandbox event's scene on paper (Phase 9 piece A); undefined puts it away. */
  setEventScene(scene: EventSceneView | undefined): void;
  /** Show a port screen tab (J in port turns to the ledger). */
  setPortTab(tab: PortTab): void;
  readonly menuOpen: boolean;
  openMenu(): void;
  closeMenu(): void;
}

export function mountGameUi({
  root,
  nav,
  settings,
  onMenu,
  audio,
  chart: chartActions,
  onTakeToChart,
  onWait,
  onGoAshore,
  onFootPrompt,
  port: portActions,
  smuggler: smugglerActions,
  boarding: boardingActions,
  stash: stashActions,
  setFirstWeekHidden = () => undefined,
  clearFirstWeek = () => undefined,
  ambitions: ambitionActions,
  jail: jailActions,
  onAbandon,
  onExport,
  onEndMenu = () => window.location.assign(window.location.pathname),
  onFrontPageClosed = () => undefined,
  onIntroClosed = () => undefined,
  eventScene: sceneActions,
  tutorial: tutorialActions,
  onPortTab,
}: GameUiOptions): GameUi {
  const frontPage = signal<FrontPageModel | undefined>(undefined);
  const eventScene = signal<EventSceneView | undefined>(undefined);
  const closeFrontPage = (): void => {
    if (!frontPage.value) return;
    frontPage.value = undefined;
    onFrontPageClosed();
  };
  const intro = signal<IntroView | undefined>(undefined);
  const closeIntro = (): void => {
    if (!intro.value) return;
    intro.value = undefined;
    onIntroClosed();
  };
  const jail = signal<JailSnapshot | undefined>(undefined);
  const ended = signal<LastRun | undefined>(undefined);
  const smuggler = signal<SmugglerSnapshot | undefined>(undefined);
  const boarding = signal<BoardingSnapshot | undefined>(undefined);
  const stash = signal<StashSnapshot | undefined>(undefined);
  const lie = signal(false);
  const sleep = signal<SleepView | undefined>(undefined);
  let sleepActions: SleepActions | undefined;
  const sledView = signal<SledView | undefined>(undefined);
  let sledActions: SledActions | undefined;
  const lieDocked = signal(false);
  const firstWeek = signal<FirstWeekSnapshot | undefined>(undefined);
  const tutorial = signal<TutorialSnapshot | undefined>(undefined);
  const tutorialPointer = signal<TutorialPointerView | undefined>(undefined);
  const ambitions = signal<AmbitionsSnapshot | undefined>(undefined);
  const noticeLog = signal<readonly NoticeLogEntry[]>([]);
  const ambitionsContext = computed(() =>
    ambitions.value && ambitionActions
      ? { ambitions: ambitions.value, actions: ambitionActions }
      : undefined,
  );
  const port = signal<PortSnapshot | undefined>(undefined);
  const portTab = signal<PortTab>('market');
  // The tab the port screen shows (as PortScreen picks it), for the sounds.
  if (onPortTab) {
    const onTab = onPortTab;
    effect(() => {
      const p = port.value;
      onTab(p ? (p.tabs.includes(portTab.value) ? portTab.value : p.tabs[0]) : undefined);
    });
  }
  const journal = signal<LedgerSnapshot | undefined>(undefined);
  const journalSailing = signal<boolean | undefined>(undefined);
  const hud = signal<HudSnapshot | undefined>(undefined);
  const footHud = signal<FootHudView | undefined>(undefined);
  const stealthHud = signal<StealthHudSnapshot | undefined>(undefined);
  const chart = signal<ChartHudSnapshot | undefined>(undefined);
  const spyglass = signal(false);
  const aimHud = signal<AimHudSnapshot | undefined>(undefined);
  const targetCard = signal<TargetCardSnapshot | undefined>(undefined);
  const captions = signal<readonly CaptionView[]>([]);
  const shipCard = signal<ShipCard | undefined>(undefined);
  const hailCard = signal<HailForecast | undefined>(undefined);
  const menuOpen = signal(false);
  const reloadNote = signal(false);
  const loading = signal<LoadingModel | undefined>(undefined);
  const controls = settingsControls(settings, audio);
  const { current, bindings } = controls;
  const density = computed(() => current.value.ui.hudDensity);

  const setMenu = (open: boolean): void => {
    if (menuOpen.value === open) return;
    menuOpen.value = open;
    onMenu(open);
  };

  // P over the journal or a look at the chart: sail on behind it, or hold the ship. One
  // setting covers both, so the choice sticks between passages.
  const toggleSailOn = (): void =>
    settings.update((s) => (s.sailing.sailOnWhileReading = !s.sailing.sailOnWhileReading));
  const sailOnOffered = (): boolean =>
    (!!journal.value && journalSailing.value !== undefined) ||
    (!journal.value && !port.value && chart.value?.sailingOn !== undefined);

  // Esc closes the menu (plan 13 §6); opening is the sailing Pause action, in main.
  /** Backs out of the topmost screen; false when there's nothing to close. */
  const back = (): boolean => {
    // No backing out of the lockup or the end of the run.
    if (jail.value || ended.value) return true;
    if (intro.value) closeIntro();
    else if (frontPage.value) closeFrontPage();
    else if (eventScene.value && !menuOpen.value) sceneActions?.close();
    else if (menuOpen.value) setMenu(false);
    else if (boarding.value) boardingActions?.close();
    else if (smuggler.value) smugglerActions?.close();
    else if (stash.value || lie.value) stashActions?.close();
    else if (sleep.value) sleepActions?.close();
    else if (sledView.value) sledActions?.close();
    else if (port.value) portActions?.close();
    else if (journal.value) portActions?.closeJournal();
    else return false;
    return true;
  };
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape' && back()) e.preventDefault();
  });
  // The pad's B and Start, and the nav layer's Back, close the same things Esc does.
  nav?.setBack(back);
  // In port, F casts off and J turns to the ledger; J closes the journal (plan 13 §6).
  window.addEventListener('keydown', (e) => {
    if (menuOpen.value || intro.value || frontPage.value || eventScene.value || e.repeat) return;
    const keys = bindings.value.sailing;
    const is = (action: Action): boolean => (keys[action] ?? []).includes(e.code);
    if (smuggler.value && is('Interact')) {
      e.preventDefault();
      smugglerActions?.close();
    } else if (stash.value && is('Interact')) {
      e.preventDefault();
      // On foot F opened the stores, so it shuts them again; aboard it casts off.
      if (stash.value.onFoot) stashActions?.close();
      else stashActions?.castOff();
    } else if (stash.value?.canGoAshore && is('GoAshore')) {
      e.preventDefault();
      stashActions?.goAshore();
    } else if (port.value && is('Interact')) {
      e.preventDefault();
      portActions?.castOff();
    } else if (port.value && is('GoAshore') && portActions?.goAshore && port.value.canGoAshore) {
      e.preventDefault();
      portActions.goAshore();
    } else if (port.value && is('Journal')) {
      e.preventDefault();
      portTab.value = 'ledger';
    } else if (journal.value && is('Journal')) {
      e.preventDefault();
      portActions?.closeJournal();
    } else if (is('Port') && sailOnOffered()) {
      e.preventDefault();
      toggleSailOn();
    }
  });

  function App() {
    // The trackers on the left (the First Week, then the pinned Ambitions) show at the helm
    // and on foot, never over a screen.
    const trackersShown =
      !menuOpen.value &&
      !port.value &&
      !journal.value &&
      !smuggler.value &&
      !boarding.value &&
      !stash.value &&
      !lie.value &&
      !sleep.value &&
      !sledView.value &&
      !chart.value;
    const weekShown = !!firstWeek.value && !firstWeek.value.complete && !firstWeek.value.hidden;
    return (
      <AmbitionsContext.Provider value={ambitionsContext.value}>
        <NoticeLogContext.Provider value={noticeLog.value}>
          <Hud
            hud={hud}
            density={density}
            spyglass={spyglass}
            onTakeToChart={onTakeToChart}
            onOpenPort={portActions?.openDocked}
            onWait={onWait}
            onGoAshore={onGoAshore}
          />
          {!menuOpen.value && <FootHud hud={footHud} density={density} onPrompt={onFootPrompt} />}
          {!menuOpen.value && stealthHud.value && <StealthHud hud={stealthHud.value} />}
          {!menuOpen.value && trackersShown && tutorialPointer.value && (
            <TutorialPointer view={tutorialPointer.value} />
          )}
          {!menuOpen.value && !port.value && !journal.value && <Captions captions={captions} />}
          {!menuOpen.value && <ShipCardView card={shipCard} />}
          {!menuOpen.value && !port.value && <HailForecastView card={hailCard} />}
          {!menuOpen.value && <AimHud aim={aimHud} />}
          {!menuOpen.value && <Wheel view={wheelView.value} />}
          {!menuOpen.value && <TargetCardView card={targetCard} />}
          {chartActions && <ChartHud chart={chart} actions={{ ...chartActions, toggleSailOn }} />}
          {port.value && portActions && !menuOpen.value && (
            <PortScreen
              port={port.value}
              actions={portActions}
              tab={portTab.value}
              setTab={(t) => (portTab.value = t)}
            />
          )}
          {boarding.value && boardingActions && !menuOpen.value && (
            <BoardingScreen boarding={boarding.value} actions={boardingActions} />
          )}
          {smuggler.value && smugglerActions && !menuOpen.value && (
            <SmugglerScreen smuggler={smuggler.value} actions={smugglerActions} />
          )}
          {stash.value && stashActions && !menuOpen.value && (
            <StashScreen stash={stash.value} actions={stashActions} />
          )}
          {sleep.value && sleepActions && !menuOpen.value && (
            <SleepDialog view={sleep.value} actions={sleepActions} />
          )}
          {sledView.value && sledActions && !menuOpen.value && (
            <SledDialog view={sledView.value} actions={sledActions} />
          )}
          {lie.value && stashActions && !menuOpen.value && (
            <LieDialog actions={stashActions} docked={lieDocked.value} />
          )}
          {journal.value && portActions && !menuOpen.value && (
            <Journal
              ledger={journal.value}
              close={portActions.closeJournal}
              sailingOn={journalSailing.value}
              toggleSailOn={toggleSailOn}
              extra={
                firstWeek.value && (
                  <FirstWeekPage
                    week={firstWeek.value}
                    setHidden={setFirstWeekHidden}
                    clearFromLedger={clearFirstWeek}
                  />
                )
              }
            />
          )}
          {trackersShown && (weekShown || ambitions.value || tutorial.value) && (
            <div class="hud-trackers">
              {tutorial.value && tutorialActions && (
                <TutorialCard tutorial={tutorial.value} actions={tutorialActions} />
              )}
              {weekShown && firstWeek.value && (
                <FirstWeekTracker week={firstWeek.value} setHidden={setFirstWeekHidden} />
              )}
              {ambitions.value && ambitionActions && (
                <AmbitionsTracker
                  ambitions={ambitions.value}
                  setFolded={ambitionActions.setFolded}
                />
              )}
            </div>
          )}
          {!menuOpen.value &&
            !port.value &&
            !journal.value &&
            !smuggler.value &&
            !boarding.value &&
            !stash.value &&
            !jail.value &&
            !ended.value &&
            !lie.value &&
            !sleep.value && (
              <button
                type="button"
                class="hud-menu-button"
                data-testid="open-settings"
                title="Settings (Esc)"
                onClick={() => setMenu(true)}
              >
                Settings
              </button>
            )}
          {menuOpen.value && (
            <SettingsMenu
              settings={current}
              bindings={bindings}
              update={controls.update}
              rebind={controls.rebind}
              resetBindings={controls.resetBindings}
              padBindings={controls.padBindings}
              rebindPad={controls.rebindPad}
              resetPadBindings={controls.resetPadBindings}
              close={() => setMenu(false)}
              reloadNote={reloadNote}
              audio={controls.audio}
              onExport={tutorialActions ? undefined : onExport}
              tutorial={
                tutorialActions && {
                  restart: () => {
                    setMenu(false);
                    tutorialActions.restart();
                  },
                  leave: () => {
                    setMenu(false);
                    tutorialActions.leave();
                  },
                }
              }
              onAbandon={
                tutorialActions || !onAbandon
                  ? undefined
                  : () => {
                      setMenu(false);
                      onAbandon();
                    }
              }
            />
          )}
          {jail.value && jailActions && !menuOpen.value && (
            <JailScreen jail={jail.value} actions={jailActions} />
          )}
          {intro.value && !ended.value && <IntroScreen intro={intro.value} close={closeIntro} />}
          {frontPage.value && !ended.value && (
            <MostWantedPage page={frontPage.value} close={closeFrontPage} />
          )}
          {eventScene.value && sceneActions && !frontPage.value && !ended.value && (
            <EventScene scene={eventScene.value} actions={sceneActions} />
          )}
          <LoadingScreen screen={loading} />
          {ended.value && <EndScreen run={ended.value} onMenu={onEndMenu} />}
        </NoticeLogContext.Provider>
      </AmbitionsContext.Provider>
    );
  }

  render(<App />, root);

  return {
    setHud(snapshot) {
      hud.value = snapshot;
    },
    setFootHud(snapshot) {
      footHud.value = snapshot;
    },
    setStealthHud(snapshot) {
      stealthHud.value = snapshot;
    },
    setChart(snapshot) {
      chart.value = snapshot;
    },
    setAim(hud, card) {
      aimHud.value = hud;
      targetCard.value = card;
    },
    setSpyglass(on) {
      spyglass.value = on;
    },
    setCaptions(next) {
      // Most HUD samples change nothing; skip the re-render then.
      const same =
        next.length === captions.value.length &&
        next.every((c, i) => {
          const o = captions.value[i];
          return (
            o &&
            o.key === c.key &&
            o.text === c.text &&
            o.arrow === c.arrow &&
            o.distance === c.distance
          );
        });
      if (!same) captions.value = next;
    },
    setShipCard(card) {
      shipCard.value = card;
    },
    setHailForecast(card) {
      hailCard.value = card;
    },
    setReloadNote(on) {
      reloadNote.value = on;
    },
    setLoading(screen) {
      loading.value = screen;
    },
    setPort(snapshot) {
      // A fresh visit starts on the market; a refresh after a trade stays on its tab.
      if (snapshot && port.value?.port !== snapshot.port) portTab.value = 'market';
      port.value = snapshot;
    },
    setStash(snapshot) {
      stash.value = snapshot;
    },
    setSleep(view) {
      sleep.value = view;
    },
    attachSleep(actions) {
      sleepActions = actions;
    },
    setSled(view) {
      sledView.value = view;
    },
    attachSled(actions) {
      sledActions = actions;
    },
    setLie(open, docked) {
      lie.value = open;
      lieDocked.value = !!docked;
    },
    setJournal(snapshot) {
      journal.value = snapshot;
    },
    setJournalSailing(on) {
      journalSailing.value = on;
    },
    setSmuggler(snapshot) {
      smuggler.value = snapshot;
    },
    setBoarding(snapshot) {
      boarding.value = snapshot;
    },
    setFirstWeek(snapshot) {
      firstWeek.value = snapshot;
    },
    setTutorialPointer(view) {
      tutorialPointer.value = view;
    },
    setTutorial(snapshot) {
      tutorial.value = snapshot;
    },
    setAmbitions(snapshot) {
      ambitions.value = snapshot;
    },
    setNoticeLog(log) {
      noticeLog.value = [...log];
    },
    setPortTab(tab) {
      portTab.value = tab;
    },
    setIntro(view) {
      intro.value = view;
    },
    setFrontPage(page) {
      frontPage.value = page;
    },
    setEventScene(scene) {
      eventScene.value = scene;
    },
    setJail(snapshot) {
      jail.value = snapshot;
    },
    setEnd(run) {
      ended.value = run;
      if (run) setMenu(false);
    },
    get menuOpen() {
      return menuOpen.value;
    },
    openMenu: () => setMenu(true),
    closeMenu: () => setMenu(false),
  };
}
