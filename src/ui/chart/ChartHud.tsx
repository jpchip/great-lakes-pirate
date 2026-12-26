import type { ReadonlySignal } from '@preact/signals';
import { keyName } from '../keys';
import type { EncounterChoice } from '../../modes/chart';
import type { LookoutPref } from '../../sim/chart/traffic';
import { ChartLockedBanner } from '../hud/Hud';
import { LOOKOUT_LABELS, type ChartHudSnapshot, type ChartWeatherHud } from './model';

/**
 * The chart's HUD (plan 13 §4.3, Phase 3 piece D): a logbook card top left with the date,
 * the wind, the course and its ETA and the plotting buttons; the lookout setting; the
 * encounter card low in the middle, so the contact stays in view; and the "chart locked"
 * banner. The chart itself is the canvas under it.
 */

export interface ChartHudActions {
  sail(): void;
  undo(): void;
  clear(): void;
  heaveTo(): void;
  back(): void;
  answer(choice: EncounterChoice): void;
  dismissNotice(): void;
  setLookout(pref: LookoutPref): void;
  /** Draw the weather as it stands (0) or forecast this many hours ahead. */
  setForecast(leadHours: number): void;
  /** On a look: sail on behind the chart, or hold the world (the shared setting). */
  toggleSailOn(): void;
}

export function ChartHud({
  chart,
  actions,
}: {
  chart: ReadonlySignal<ChartHudSnapshot | undefined>;
  actions: ChartHudActions;
}) {
  const c = chart.value;
  if (!c) return null;
  const enc = c.encounter;
  return (
    <div
      class="chart-hud"
      data-testid="chart-hud"
      data-trip={c.trip}
      aria-modal={c.pad === 'hud' ? 'true' : undefined}
    >
      {c.locked && <ChartLockedBanner />}
      <div class="chart-card chart-log" data-testid="chart-log">
        <div class="chart-kicker">{c.trip === 'look' ? 'The chart' : 'On the chart'}</div>
        <div class="chart-date">
          {c.dateText} · <span class="hud-num">{c.timeText}</span>
        </div>
        <div>
          {c.windText} · {c.lookoutText}
        </div>
        <div class="chart-status" data-testid="chart-status">
          {c.statusText}
        </div>
        {c.etaText && (
          <div class="chart-eta hud-num" data-testid="chart-eta">
            {c.etaText}
          </div>
        )}
        {c.law?.map((l, i) => (
          <div key={i} class={`chart-law${l.danger ? ' danger' : ''}`} data-testid="chart-law">
            {l.text}
          </div>
        ))}
        {c.problem && (
          <div class="chart-problem" data-testid="chart-problem">
            {c.problem}
          </div>
        )}
        {c.departureText && (
          <div class="chart-problem chart-departure" data-testid="chart-departure">
            <span>Can't set sail from here.</span>
            <span class="chart-help">
              <button
                type="button"
                class="chart-help-button"
                data-testid="chart-departure-help"
                aria-label="Why can't I set sail from here?"
                aria-describedby="chart-departure-why"
              >
                ?
              </button>
              <span
                id="chart-departure-why"
                role="tooltip"
                class="chart-help-tip"
                data-testid="chart-departure-why"
              >
                {c.departureText}
              </span>
            </span>
          </div>
        )}
        <div class="chart-row">
          {!c.underWay && (
            <button
              type="button"
              class="menu-button primary"
              data-testid="chart-sail"
              disabled={!c.canSail}
              title={c.canSail ? 'Enter' : undefined}
              onClick={actions.sail}
            >
              {c.sailLabel}
            </button>
          )}
          {!c.underWay && (
            <>
              <button
                type="button"
                class="menu-button"
                data-testid="chart-undo"
                disabled={!c.canEdit}
                title="Backspace"
                onClick={actions.undo}
              >
                Undo
              </button>
              <button
                type="button"
                class="menu-button"
                data-testid="chart-clear"
                disabled={!c.canEdit}
                onClick={actions.clear}
              >
                Clear
              </button>
            </>
          )}
          {c.underWay && (
            <button
              type="button"
              class="menu-button"
              data-testid="chart-heave"
              disabled={!c.canHeave}
              onClick={actions.heaveTo}
            >
              Heave to
            </button>
          )}
        </div>
        <label class="chart-row chart-lookout">
          <span>Lookouts report</span>
          <select
            data-testid="chart-lookout"
            value={c.lookout}
            onChange={(e) =>
              actions.setLookout((e.currentTarget as HTMLSelectElement).value as LookoutPref)
            }
          >
            {(Object.keys(LOOKOUT_LABELS) as LookoutPref[]).map((pref) => (
              <option key={pref} value={pref}>
                {LOOKOUT_LABELS[pref]}
              </option>
            ))}
          </select>
        </label>
        {c.sailingOn !== undefined && (
          <div class="chart-row chart-sail-on" data-testid="chart-sail-on">
            <span class={c.sailingOn ? 'sail-on-live' : 'port-dim'}>
              {c.sailingOn ? 'Sailing on at the helm' : 'The ship is held'}
            </span>
            <button
              type="button"
              class="menu-button"
              data-testid="chart-sail-on-toggle"
              aria-pressed={c.sailingOn}
              onClick={actions.toggleSailOn}
            >
              {c.sailingOn ? 'Hold the ship' : 'Sail on'}{' '}
              <span class="hud-key">{keyName('Port')}</span>
            </button>
          </div>
        )}
        {c.backLabel && (
          <div class="chart-row">
            <button
              type="button"
              class="menu-button"
              data-testid="chart-back"
              onClick={actions.back}
            >
              {c.backLabel} <span class="hud-key">{keyName('ToggleChart')}</span>
            </button>
          </div>
        )}
        {c.pad ? (
          <div class="chart-help" data-testid="chart-pad-help">
            {c.pad === 'hud'
              ? 'D-pad: choose · A: press · B or RB: back to the chart.'
              : 'Left stick: cursor · right stick: pan · LT/RT: zoom · A: plot or grab · X: delete · Y: insert · B: undo · RB: chart buttons.'}
          </div>
        ) : (
          <div class="chart-help">
            Click to add waypoints (they snap to ports), drag to move them, right-click to remove,
            Shift-click to insert. Drag the chart to pan, wheel to zoom.
          </div>
        )}
      </div>
      {c.weather && <WeatherCard weather={c.weather} setForecast={actions.setForecast} />}
      {enc && (
        <div
          class="chart-card chart-encounter"
          data-testid="chart-encounter"
          role="dialog"
          aria-modal="true"
        >
          <div class="chart-kicker">{enc.kind}</div>
          <div class="chart-encounter-name">{enc.name}</div>
          <p>{enc.text}</p>
          {enc.forcedText && <p class="chart-problem">{enc.forcedText}</p>}
          <div class="chart-row">
            <button
              type="button"
              class="menu-button primary"
              data-testid="encounter-engage"
              data-autofocus
              onClick={() => actions.answer('engage')}
            >
              {enc.engageLabel}
            </button>
            {enc.avoidLabel && (
              <button
                type="button"
                class="menu-button"
                data-testid="encounter-avoid"
                onClick={() => actions.answer('avoid')}
              >
                {enc.avoidLabel}
              </button>
            )}
            {enc.canIgnore && (
              <button
                type="button"
                class="menu-button"
                data-testid="encounter-ignore"
                onClick={() => actions.answer('ignore')}
              >
                Ignore
              </button>
            )}
          </div>
        </div>
      )}
      {c.notice && !enc && (
        <div
          class="chart-card chart-encounter"
          data-testid="chart-notice"
          role="status"
          aria-modal="true"
        >
          <div class="chart-encounter-name">{c.notice.title}</div>
          <p>{c.notice.text}</p>
          <div class="chart-row">
            <button
              type="button"
              class="menu-button primary"
              data-testid="chart-notice-ok"
              data-autofocus
              onClick={actions.dismissNotice}
            >
              Very well
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * The weather card, top right (plan 04 §5.4, §12; Phase 3 piece E): the glass and its
 * trend, the outlook, what lies on the course, and which hour the chart's weather is
 * drawn for. A forecast lead redraws the chart's systems, banks and squalls where they are
 * expected then, with the uncertainty around them.
 */
function WeatherCard({
  weather,
  setForecast,
}: {
  weather: ChartWeatherHud;
  setForecast: (leadHours: number) => void;
}) {
  return (
    <div class="chart-card chart-weather" data-testid="chart-weather">
      <div class="chart-kicker">Weather</div>
      <div
        class={weather.warning ? 'chart-glass chart-problem' : 'chart-glass'}
        data-testid="chart-glass"
      >
        {weather.barometerText}
      </div>
      {weather.hereText && <div class="chart-status">{weather.hereText}</div>}
      <div data-testid="chart-outlook">{weather.outlookText}</div>
      {weather.courseText && (
        <div class="chart-problem" data-testid="chart-course-weather">
          {weather.courseText}
        </div>
      )}
      <div class="chart-row chart-forecast" role="group" aria-label="Weather shown for">
        {weather.leads.map((lead) => (
          <button
            type="button"
            key={lead}
            class={lead === weather.lead ? 'menu-button primary' : 'menu-button'}
            aria-pressed={lead === weather.lead}
            data-testid={`chart-forecast-${lead}`}
            onClick={() => setForecast(lead)}
          >
            {lead === 0 ? 'Now' : `+${lead} h`}
          </button>
        ))}
      </div>
      {weather.leadText && (
        <div class="chart-help" data-testid="chart-forecast-note">
          {weather.leadText} Forecast from the systems' present tracks: the farther ahead, the wider
          the dashed rings of doubt. New weather can form that no forecast shows.
        </div>
      )}
    </div>
  );
}
