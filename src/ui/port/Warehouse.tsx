import { useEffect, useState } from 'preact/hooks';
import { Help } from './Help';
import type { PortActions } from './PortScreen';
import type { TallyLineView, WarehouseJobView, WarehouseSnapshot } from './warehouse-model';

/**
 * The foreman's tab (plan 18 §5; Phase 10 piece B): this week's bill of lading as a tally
 * sheet. Each line shows what the bill says and the goods on the floor in stacks; you add
 * the stacks up and step your count to match, then sign. Every line is a stepper (buttons,
 * arrow keys, pad or wheel) and nothing is timed.
 */

function Stacks({ line }: { line: TallyLineView }) {
  return (
    <span class="tally-floor" data-testid="tally-floor">
      {line.floor.map((n, i) => (
        <span key={i} class="tally-stack" aria-label={`a stack of ${n} crate${n === 1 ? '' : 's'}`}>
          {Array.from({ length: n }, (_, j) => (
            <span key={j} class="tally-crate" aria-hidden="true" />
          ))}
        </span>
      ))}
    </span>
  );
}

function Sheet({
  job,
  actions,
  setMessage,
}: {
  job: WarehouseJobView;
  actions: PortActions;
  setMessage(m: string | undefined): void;
}) {
  const lines = job.lines ?? [];
  // The count starts at the bill: fewer presses, and a lazy sheet is docked for it.
  const [counts, setCounts] = useState<number[]>(() => lines.map((l) => l.billed));
  const [skims, setSkims] = useState<boolean[]>(() => lines.map(() => false));
  useEffect(() => {
    setCounts(lines.map((l) => l.billed));
    setSkims(lines.map(() => false));
  }, [job.id, job.day]);
  const skimmed = skims.filter(Boolean).length;
  const set = (i: number, n: number): void =>
    setCounts((c) => c.map((v, j) => (j === i ? Math.max(0, Math.min(lines[i]?.max ?? n, n)) : v)));
  return (
    <form
      class="tally-sheet"
      data-testid="tally-sheet"
      onSubmit={(e) => {
        e.preventDefault();
        setMessage(
          actions.workShift?.(
            job.id,
            counts.map((count, i) => ({ count, ...(skims[i] ? { skim: true } : {}) })),
          ),
        );
      }}
    >
      <p class="tally-help" data-testid="tally-help">
        Count the crates on the floor (each square is one) and set each line to what you count.
        {job.skimLimit > 0 &&
          " Pocket a crate if you dare: it goes missing, and the foreman may notice. A crate the bill never counted won't be missed."}
      </p>
      <ol class="tally-lines">
        <li class="tally-line tally-head port-dim" aria-hidden="true">
          <span>Goods (the bill says)</span>
          <span>On the floor</span>
          <span>Your count</span>
        </li>
        {lines.map((l, i) => (
          <li key={i} class="tally-line" data-testid="tally-line" data-line={i}>
            <span class="tally-good">
              {l.name} <span class="port-dim">({l.billed})</span>
            </span>
            <Stacks line={l} />
            <span class="tally-stepper">
              <button
                type="button"
                class="menu-button"
                data-testid={`tally-less-${i}`}
                aria-label={`One fewer ${l.name}`}
                onClick={() => set(i, (counts[i] ?? 0) - 1)}
              >
                −
              </button>
              <output
                class="hud-num"
                data-testid={`tally-count-${i}`}
                aria-label={`Your count of ${l.name}`}
              >
                {counts[i] ?? 0}
              </output>
              <button
                type="button"
                class="menu-button"
                data-testid={`tally-more-${i}`}
                aria-label={`One more ${l.name}`}
                onClick={() => set(i, (counts[i] ?? 0) + 1)}
              >
                +
              </button>
              {job.skimLimit > 0 && (
                <button
                  type="button"
                  class="menu-button tally-skim"
                  data-testid={`tally-skim-${i}`}
                  aria-pressed={skims[i] ? 'true' : 'false'}
                  aria-label={`Pocket a crate of ${l.name}`}
                  title="Take one crate of this for yourself, unrecorded. Risky: the foreman may notice."
                  disabled={!skims[i] && (skimmed >= job.skimLimit || (counts[i] ?? 0) < 1)}
                  onClick={() => {
                    const on = !skims[i];
                    setSkims((s) => s.map((v, j) => (j === i ? on : v)));
                  }}
                >
                  {skims[i] ? 'Pocketing (undo)' : 'Pocket one'}
                </button>
              )}
            </span>
          </li>
        ))}
      </ol>
      <button type="submit" class="menu-button primary" data-testid="tally-sign">
        Sign the sheet
      </button>
    </form>
  );
}

function Job({
  job,
  actions,
  setMessage,
}: {
  job: WarehouseJobView;
  actions: PortActions;
  setMessage(m: string | undefined): void;
}) {
  const h = job.hand;
  return (
    <section class="warehouse-job" data-testid="warehouse-job" data-job={job.id}>
      <h3>
        {job.name}{' '}
        <Help text="Winter work: while the harbor is frozen the foreman pays by the week for a morning's tally, seven till noon, one shift a day. Count the crates and get every line right for a bonus. Crates you pocket go missing; he may notice, and his report reaches the police at ice-out. Let go, you are barred from this job for the run. Honest shifts teach you the watchman's rounds and where the stock is kept, which holds until the ice goes out. A frozen harbor also lets you work the winter through at a lower wage, with no bonuses and nothing learned." />
      </h3>
      <p class="port-dim">
        {job.foreman} pays {job.wageText}.
      </p>
      <p data-testid="warehouse-hand">
        {h.shifts === 0
          ? 'You have not worked here yet.'
          : `${h.shifts} shift${h.shifts === 1 ? '' : 's'} worked (${h.honest} honest), ${h.earnedText} earned. The foreman's word: ${h.word}.`}
        {h.knows.length > 0 && ` You know ${h.knows.join(' and ')}, until ${h.untilText}.`}
      </p>
      {job.report && (
        <p class="menu-note" data-testid="warehouse-report">
          {job.report}
        </p>
      )}
      {job.makeGood && (
        <button
          type="button"
          class="menu-button"
          data-testid="warehouse-make-good"
          disabled={!job.makeGood.affordable}
          onClick={() => setMessage(actions.makeGood?.(job.id))}
        >
          Make it good ({job.makeGood.costText})
        </button>
      )}
      {job.result && (
        <ul class="warehouse-result" data-testid="warehouse-result">
          {job.result.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ul>
      )}
      {job.refusal && !job.result && (
        <>
          <p class="menu-note" data-testid="warehouse-refusal">
            {job.refusal}
          </p>
          {job.canWaitForShift && (
            <button
              type="button"
              class="menu-button"
              data-testid="warehouse-wait"
              onClick={() => setMessage(actions.waitForShift?.())}
            >
              Wait for seven o'clock
            </button>
          )}
        </>
      )}
      {job.carry && (
        <>
          <p class="menu-note" data-testid="warehouse-carry">
            {job.carry.text}
          </p>
          {job.carry.skippable && (
            <button
              type="button"
              class="menu-button"
              data-testid="warehouse-skip-carry"
              title="A perfect sheet earns it: full wage, but no bonus, and nothing learned tonight."
              onClick={() => setMessage(actions.skipCarry?.(job.id))}
            >
              Skip the carrying
            </button>
          )}
        </>
      )}
      {job.lines && !job.refusal && <Sheet job={job} actions={actions} setMessage={setMessage} />}
    </section>
  );
}

export function Warehouse({
  warehouse,
  actions,
  setMessage,
}: {
  warehouse: WarehouseSnapshot;
  actions: PortActions;
  setMessage(m: string | undefined): void;
}) {
  return (
    <div class="port-warehouse" data-testid="warehouse">
      {warehouse.jobs.map((j) => (
        <Job key={j.id} job={j} actions={actions} setMessage={setMessage} />
      ))}
      {warehouse.lost.length > 0 && (
        <section class="warehouse-job" data-testid="warehouse-lost">
          <h3>What you put by</h3>
          <ul>
            {warehouse.lost.map((l) => (
              <li key={l.index} data-testid="warehouse-lost-row">
                A crate of {l.name} at {l.jobName}, to be fetched by {l.untilText}.{' '}
                <button
                  type="button"
                  class="menu-button"
                  data-testid={`warehouse-fetch-${l.index}`}
                  disabled={!l.canFetch}
                  title={l.why}
                  onClick={() => setMessage(actions.fetchLost?.(l.index))}
                >
                  Fetch what you put by
                </button>
                {l.why && <span class="port-dim"> {l.why}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
