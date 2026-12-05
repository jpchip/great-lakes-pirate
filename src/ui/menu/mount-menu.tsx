import { render } from 'preact';
import { loadAudioSettings, saveAudioSettings, type AudioSettings } from '../../audio/settings';
import type { SettingsStore } from '../../core/settings';
import { settingsControls } from '../settings/controls';
import { MainMenu, type MenuChoice } from './MainMenu';
import type { SavedRunSummary } from './model';
import type { LastRun } from '../../sim/run/run-end';
import type { HallRecord } from '../../sim/run/hall';
import type { MenuNav } from '../nav/nav';

/**
 * Puts the main menu on the UI root before the game boots (Phase 4 piece C) and waits
 * for Continue or a new captain. The sound volumes are edited in storage here; the game's
 * mixer reads them when it starts. Once a choice is made the menu shows the fog card
 * while the game loads, and the game's own UI replaces it.
 */
export function showMainMenu(opts: {
  root: HTMLElement;
  /** Menu navigation by keys and pad. */
  nav?: MenuNav | undefined;
  settings: SettingsStore;
  storage: Storage | undefined;
  saved: SavedRunSummary | undefined;
  savedProblem: string | undefined;
  /** The last run's end, until a new run starts (plan 16 §2). */
  lastRun?: LastRun | undefined;
  /** The Hall of Captains' records, latest first. */
  hall?: readonly HallRecord[] | undefined;
  /** Character creation opened (true) or closed back to the title (false). */
  onCreating(creating: boolean): void;
  /** Brings in an exported run (plan 16 §9); undefined when a run is already saved. */
  importRun?: ((file: File) => Promise<string | undefined>) | undefined;
  /** The screen to open on (the lesson list, back from a lesson). */
  initialScreen?: 'title' | 'tutorial' | undefined;
  /** The fog card's words once a choice is made. */
  loading(choice: MenuChoice): { title: string; line: string };
}): Promise<MenuChoice> {
  const volumes: AudioSettings = loadAudioSettings(opts.storage);
  const controls = settingsControls(opts.settings, {
    settings: volumes,
    setVolume(id, volume) {
      volumes[id] = volume;
      saveAudioSettings(volumes, opts.storage);
    },
    setMuted(muted) {
      volumes.muted = muted;
      saveAudioSettings(volumes, opts.storage);
    },
  });
  return new Promise((resolve) => {
    const choose = (choice: MenuChoice): void => {
      const card = opts.loading(choice);
      render(
        <div class="front" data-testid="front-loading">
          <div class="loading loading-on">
            <div class="loading-card">
              <div class="loading-kicker">Making for</div>
              <div class="loading-title">{card.title}</div>
              <div class="loading-rule" />
              <div class="loading-line">{card.line}</div>
            </div>
          </div>
        </div>,
        opts.root,
      );
      // The game's own loop takes over the navigation once it runs.
      opts.nav?.stopLoop();
      resolve(choice);
    };
    render(
      <MainMenu
        saved={opts.saved}
        savedProblem={opts.savedProblem}
        lastRun={opts.lastRun}
        hall={opts.hall ?? []}
        settings={controls}
        choose={choose}
        onCreating={opts.onCreating}
        importRun={opts.importRun}
        initialScreen={opts.initialScreen}
        nav={opts.nav}
      />,
      opts.root,
    );
  });
}
