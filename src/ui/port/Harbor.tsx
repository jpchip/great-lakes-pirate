import { formatCents } from '../../sim/economy/knowledge';
import { WantedIcon } from '../hud/Wanted';
import type { HarborSnapshot, PosterSnapshot } from './harbor-model';
import { gradeLabel, type PortTab } from './model';
import type { PortActions } from './PortScreen';
import type { LetterView } from '../../gameplay/events';

/**
 * The harbor master's tab (plan 06 §3.3, §5.2; plan 13 §12; Phase 5 piece E): where you
 * stand in the port's region, the fine or bribe he'll take for it, and the WANTED poster
 * on his board once you're on one.
 */

/** A WANTED bill, printed on cheap paper and pinned up (plan 06 §3.2 tier 2+). */
export function Poster({ poster }: { poster: PosterSnapshot }) {
  return (
    <figure
      class={`wanted-poster tier-${poster.tier}`}
      data-testid="wanted-poster"
      aria-label={`${poster.headline}: ${poster.subject}`}
    >
      <div class="poster-headline">{poster.headline}</div>
      <div class="poster-subject">{poster.subject}</div>
      <div class="poster-detail">{poster.detail}</div>
      <div class="poster-charge">{poster.charge}</div>
      {poster.rewardText && <div class="poster-reward">{poster.rewardText}</div>}
      <figcaption class="poster-foot">
        Apply to the harbor master or any officer of the law
      </figcaption>
    </figure>
  );
}

function HeatBar({ h }: { h: HarborSnapshot }) {
  const span = h.tierTo !== undefined ? h.tierTo - h.tierFrom : 0;
  const frac = span > 0 ? Math.min(1, (h.heat - h.tierFrom) / span) : 1;
  return (
    <div
      class="harbor-heat"
      title={
        h.tierTo !== undefined
          ? `${h.heat} heat: ${h.tierTo - h.heat} more and you're a tier worse`
          : `${h.heat} heat`
      }
    >
      <div class="port-capacity-bar" aria-hidden="true">
        <div style={{ width: `${(frac * 100).toFixed(1)}%` }} />
      </div>
    </div>
  );
}

/**
 * Letters waiting at the harbor master's (plan 12 §5.1; Phase 9 piece A): the same mail at
 * every port. Opening one marks it read; one with choices is answered here.
 */
function Letters({
  letters,
  actions,
  setMessage,
}: {
  letters: readonly LetterView[];
  actions: PortActions;
  setMessage(m: string | undefined): void;
}) {
  return (
    <section class="harbor-letters" data-testid="harbor-letters">
      <h3>Letters</h3>
      {letters.map((l) => (
        <details
          key={l.key}
          class={`harbor-letter${l.read ? '' : ' unread'}`}
          data-testid="harbor-letter"
          data-key={l.key}
          onToggle={(e) => {
            if ((e.currentTarget as HTMLDetailsElement).open && !l.read)
              actions.readLetter?.(l.key);
          }}
        >
          <summary>
            {l.subject}{' '}
            <span class="port-dim">
              from {l.from}, {l.dateText}
            </span>
          </summary>
          <p class="harbor-letter-body">{l.body}</p>
          {l.result && (
            <p class="menu-note" data-testid="harbor-letter-result">
              {l.result}
            </p>
          )}
          {l.choices.length > 0 && (
            <div class="harbor-letter-choices">
              {l.choices.map((c, i) => (
                <button
                  type="button"
                  key={c.id}
                  class={`menu-button${i === 0 ? ' primary' : ''}`}
                  data-testid={`letter-choice-${c.id}`}
                  disabled={!c.affordable}
                  title={c.affordable ? undefined : c.refusal}
                  onClick={() => setMessage(actions.answerLetter?.(l.key, c.id))}
                >
                  {c.label}
                  {c.costText && <span class="choice-cost"> ({c.costText})</span>}
                  {!c.affordable && c.refusal && (
                    <span class="choice-refusal port-dim"> {c.refusal}</span>
                  )}
                </button>
              ))}
            </div>
          )}
        </details>
      ))}
    </section>
  );
}

export function Harbor({
  harbor: h,
  actions,
  setMessage,
  setTab,
}: {
  harbor: HarborSnapshot;
  actions: PortActions;
  setMessage(m: string | undefined): void;
  setTab?(tab: PortTab): void;
}) {
  const q = h.quote;
  return (
    <div class="port-harbor" data-testid="harbor">
      <div class="harbor-main">
        <div class={`harbor-standing tier-${h.tier}`} data-testid="harbor-standing">
          <WantedIcon tier={h.tier} top={h.tier >= 5} />
          <div>
            <strong>{h.tierName}</strong> <span class="port-dim">in {h.regionName}</span>
            {h.tier > 0 && <HeatBar h={h} />}
          </div>
        </div>
        {q ? (
          <div class="harbor-deal" data-testid="harbor-deal">
            <p class="menu-note">
              {q.kind === 'fine'
                ? 'He opens the book at your page. A fine, paid in cash, and the matter is closed.'
                : "He doesn't open the book. He looks at the window, and says these things can be forgotten, for a consideration."}{' '}
              {q.effect}
              {h.saloonKeeper && (
                <span class="port-dim"> You know how it's done: he asks a quarter less.</span>
              )}
            </p>
            <button
              type="button"
              class="menu-button primary"
              data-testid={`harbor-${q.kind}`}
              disabled={!q.affordable}
              onClick={() => setMessage(actions.payHarbor?.(q.kind))}
            >
              {q.label} ({formatCents(q.cents)})
            </button>
          </div>
        ) : (
          <p class="menu-note" data-testid="harbor-refusal">
            {h.refusalText}
          </p>
        )}
        {h.hiring && (
          <div class="harbor-deal" data-testid="harbor-hiring">
            <p class="menu-note">{h.hiring}</p>
            <button
              type="button"
              class="menu-button"
              data-testid="harbor-hiring-link"
              onClick={() => {
                setTab?.('warehouse');
                setMessage(undefined);
              }}
            >
              See the foreman
            </button>
          </div>
        )}
        {h.frozenUntil && (
          <div class="harbor-deal" data-testid="harbor-frozen">
            <p class="menu-note">
              The harbor's frozen in. Nothing goes in or out until the ice goes out, {h.frozenUntil}
              . He'll see her laid up at the coal dock for the winter, and the town will put you up.
            </p>
            <button
              type="button"
              class="menu-button primary"
              data-testid="harbor-lay-up"
              onClick={() => setMessage(actions.layUp?.())}
            >
              Lay up until the ice goes out
            </button>
            {h.retainer && (
              <button
                type="button"
                class="menu-button"
                data-testid="harbor-lay-up-retainer"
                title="The crew is paid off for the winter. A retainer keeps your seasoned or veteran hands for spring."
                onClick={() => setMessage(actions.layUp?.(true))}
              >
                Lay up and keep the {gradeLabel(h.retainer.grade).toLowerCase()} crew on retainer (
                {formatCents(h.retainer.costCents)})
              </button>
            )}
            {h.workWinter && (
              <>
                <button
                  type="button"
                  class="menu-button"
                  data-testid="harbor-work-winter"
                  title="The foreman keeps you on all winter at a lower wage: no bonuses, and no new knowledge."
                  onClick={() => setMessage(actions.workWinter?.())}
                >
                  {h.workWinter.label}
                </button>
                {h.workWinter.warn && <p class="menu-note">{h.workWinter.warn}</p>}
              </>
            )}
          </div>
        )}
        <ul class="harbor-notes">
          {h.iceRoad && <li data-testid="harbor-ice-road">{h.iceRoad}</li>}
          {h.reportsComing > 0 && (
            <li data-testid="harbor-reports">
              Word is on its way to him: {h.reportsComing} report
              {h.reportsComing === 1 ? '' : 's'} not yet in. Paying now won't cover it.
            </li>
          )}
          {h.holdChecked && (
            <li>His men go through the hold of every wanted ship that docks here.</li>
          )}
          {h.informRisk && (
            <li>The quiet trade is watched here: {h.informRisk} a receiver turns you in.</li>
          )}
        </ul>
        {h.letters && h.letters.length > 0 && (
          <Letters letters={h.letters} actions={actions} setMessage={setMessage} />
        )}
      </div>
      {h.poster && <Poster poster={h.poster} />}
    </div>
  );
}
