import { useEffect, useRef, useState } from 'preact/hooks';
import { keyName } from '../keys';
import { formatCents } from '../../sim/economy/knowledge';
import { Money } from './Money';
import type { TradeSide } from '../../sim/economy/market';
import type { LieUntil } from '../../sim/hideouts/lie-at-anchor';
import type { FitSource } from '../../sim/shipyard/shipyard';
import type { BetAction } from '../../sim/poker/table';
import { LieButtons } from '../stash/StashScreen';
import { BackRoom } from './BackRoom';
import { CardTable } from './CardTable';
import { Harbor } from './Harbor';
import { Help } from './Help';
import { Ledger, RumorItem } from './Ledger';
import { Papers } from './Papers';
import { Warehouse } from './Warehouse';
import type { TallyEntry } from '../../sim/jobs/manifest';
import { Fittings, Shipyard, ShipPanel } from './Shipyard';
import { gradeLabel, type LevelLine, type PerkLine } from './model';
import {
  CATEGORY_LABELS,
  type CrewSnapshot,
  type ElsewhereSnapshot,
  type HoldRow,
  type MarketRow,
  type OfferRow,
  type PortSnapshot,
  type PortTab,
} from './model';

/**
 * The port screen (plan 05 §7, §12; plan 13 §5; Phase 4 piece B): it opens when the ship
 * docks at one of the port's piers and pauses the game. A tab per service the port has
 * (the market and the chandlery now), and the ledger. The market is the trade screen:
 * the port's goods with both prices and its stock, what you last saw them fetch
 * elsewhere, your hold with hot goods marked, the capacity bar, and a quantity slider.
 *
 * Plan 13 §6: the wheel moves the slider, shift-click on a row's Buy or Sell trades all
 * it can, ctrl-click trades one.
 */

export interface PortActions {
  /** Each returns why it was refused, in a few words, or undefined when it went through. */
  buy(good: string, qty: number): string | undefined;
  sell(good: string, qty: number): string | undefined;
  /** What `qty` CU would cost or fetch now, cents. */
  quote(good: string, qty: number, side: TradeSide): number;
  buyStores(item: string, qty: number): string | undefined;
  /** Buys a round in the saloon for a rumor (piece K); the refusal, or undefined. */
  buyRound(): string | undefined;
  /** Signs a crew at the saloon, or pays it off (plan 05 §28); the refusal, or undefined. */
  hireHand?(slot: number): string | undefined;
  payOffHand?(id: string): string | undefined;
  dismissCrew?(): string | undefined;
  /**
   * Offers a whole hot or contraband lot (a stack of the hold, by its index) to the port's
   * merchants (piece H). Always returns what came of it, in a line.
   */
  offer(index: number): string | undefined;
  /** The freight agent (piece F): take an offer, hand a contract back, sell its cargo. */
  acceptContract(offerId: string): string | undefined;
  abandonContract(contractId: string): string | undefined;
  stealContract(contractId: string): string | undefined;
  /** The shipyard and the chandlery's fittings (piece G). */
  /** `name`: what you call her; absent, she keeps her name. */
  buyHull(classId: string, name?: string): string | undefined;
  /** Paint, canvas or a pennant at the yard (plan 10 §7), and a new name on her transom. */
  paint(option: string): string | undefined;
  rename(name: string): string | undefined;
  fit(upgrade: string, place: FitSource): string | undefined;
  unfit(upgrade: string, place: FitSource): string | undefined;
  repair(place: 'shipyard' | 'chandlery'): string | undefined;
  /**
   * Sells `qty` CU of a lot (by its index in the hold) to the fence in the back room
   * (Phase 6 piece E): the refusal, or what came of it, in a line.
   */
  fence?(index: number, qty: number): string | undefined;
  /** Mounts a gun from the shady shipwright's back room (Phase 6 piece E). */
  buyGun?(gunId: string): string | undefined;
  /**
   * The card table (Phase 9 piece C): deal me in (with a side stake's key, or none), bet,
   * draw (with a palmed card or not), and settle being caught. Each returns the refusal or
   * what came of it, in a line.
   */
  pokerDeal?(stake?: string): string | undefined;
  pokerBet?(action: BetAction): string | undefined;
  pokerDraw?(discards: readonly number[], palm: boolean): string | undefined;
  pokerCaught?(how: 'licking' | 'swing'): string | undefined;
  /** The harbor master (Phase 5 piece E): pay the fine or bribe on offer; what came of it. */
  payHarbor?(kind: 'fine' | 'bribe'): string | undefined;
  /** Frozen in (piece K): lay her up and let the winter pass until the ice goes out. */
  layUp?(retainer?: boolean): string | undefined;
  workWinter?(): string | undefined;
  /** Letters at the harbor master's (Phase 9 piece A): one opened, and one answered. */
  readLetter?(key: string): void;
  answerLetter?(key: string, choice: string): string | undefined;
  /** The newsstand (Phase 5 piece F): buy a paper's latest edition; the refusal. */
  buyPaper?(paper: string): string | undefined;
  /** Close the screen and stay alongside. */
  close(): void;
  /** Close the screen and cast off (F). */
  castOff(): void;
  /** Close the screen and go ashore down the gangway (G; Phase 7 piece A). */
  goAshore?(): void;
  /**
   * Waits alongside (the lie-at-anchor clock): the refusal, or what the wait came to, in a
   * line. Optional so the screen still works without it.
   */
  wait?(until: LieUntil): string | undefined;
  /** Winter work (plan 18): sign a tally sheet for a job's week, or run the clock on to seven. */
  workShift?(job: string, entries: readonly TallyEntry[]): string | undefined;
  waitForShift?(): string | undefined;
  skipCarry?(job: string): string | undefined;
  makeGood?(job: string): string | undefined;
  fetchLost?(index: number): string | undefined;
}

const TAB_LABELS: Record<PortTab, string> = {
  market: 'Market',
  chandlery: 'Chandlery',
  saloon: 'Saloon',
  backRoom: 'Back room',
  cards: 'Card table',
  warehouse: 'Warehouse',
  papers: 'Papers',
  freight: 'Freight agent',
  shipyard: 'Shipyard',
  harbor: 'Harbor master',
  ledger: 'Ledger',
};

/** The ember mark for hot goods: a shape as well as a color (plan 13 §2.2). */

/** The names of the goods this port makes (`export`) or wants (`import`), for the hint line. */
function goodsWith(port: PortSnapshot, role: 'export' | 'import'): string {
  return port.market
    .filter((r) => r.role === role)
    .map((r) => r.name.toLowerCase())
    .join(', ');
}

function Ember() {
  return (
    <span class="ember" title="Hot: taken by crime" aria-label="hot">
      ◆
    </span>
  );
}

function Elsewhere({ seen, label }: { seen: ElsewhereSnapshot | undefined; label: string }) {
  if (!seen) return <span class="port-dim">—</span>;
  return (
    <span
      class={`port-elsewhere${seen.stale ? ' stale' : ''}`}
      title={`${label} at ${seen.portName}, ${seen.age}`}
    >
      <Money cents={seen.cents} /> <small>{seen.portName}</small>
    </span>
  );
}

function CapacityBar({ port }: { port: PortSnapshot }) {
  const frac = port.capacity > 0 ? Math.min(1, port.usedCu / port.capacity) : 0;
  return (
    <div class="port-capacity" data-testid="port-capacity">
      <span>
        Hold{' '}
        <span class="hud-num">
          {port.usedCu} / {port.capacity} CU
        </span>
      </span>
      <div class="port-capacity-bar" aria-hidden="true">
        <div style={{ width: `${(frac * 100).toFixed(1)}%` }} />
      </div>
      <span class="port-dim">
        {port.speedLoss >= 0.005 ? `−${Math.round(port.speedLoss * 100)}% speed` : ''}
      </span>
    </div>
  );
}

interface Selection {
  good: string;
  side: TradeSide;
}

function TradePanel({
  row,
  side,
  actions,
  onTrade,
  onClose,
}: {
  row: MarketRow;
  side: TradeSide;
  actions: PortActions;
  onTrade(qty: number): void;
  onClose(): void;
}) {
  const max = side === 'buy' ? row.maxBuy : row.held;
  // A sale starts at everything aboard (the confirm button says how much); a purchase at one.
  const [qty, setQty] = useState(side === 'sell' ? Math.max(1, max) : 1);
  const slider = useRef<HTMLInputElement>(null);
  useEffect(() => slider.current?.focus(), []);
  useEffect(() => setQty((q) => Math.max(1, Math.min(q, max))), [max, row.good, side]);
  if (max <= 0) {
    return (
      <div class="port-trade" data-testid="trade-panel">
        <p class="port-dim">
          {side === 'buy'
            ? row.stock < 1
              ? `No ${row.name.toLowerCase()} to be had here.`
              : 'No room in the hold, or not enough in the purse.'
            : `You have no clean ${row.name.toLowerCase()} to sell.`}
        </p>
      </div>
    );
  }
  const n = Math.max(1, Math.min(qty, max));
  const total = actions.quote(row.good, n, side);
  const go = (): void => onTrade(n);
  // What a CU aboard cost you against what this whole sale pays a CU: the price falls as
  // each CU lands in their stock, so the average sits below the first CU's price.
  const paid = row.heldPaidCents;
  const avg = side === 'sell' ? Math.round(total / n) : 0;
  const diff = paid === undefined ? undefined : avg - Math.round(paid);
  return (
    <div
      class="port-trade"
      data-testid="trade-panel"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          onClose();
        }
      }}
      onWheel={(e) => {
        e.preventDefault();
        setQty(Math.max(1, Math.min(max, n + (e.deltaY < 0 ? 1 : -1))));
      }}
    >
      <div class="port-trade-line">
        <strong>
          {side === 'buy' ? 'Buy' : 'Sell'} {row.name}
        </strong>
        <input
          type="range"
          ref={slider}
          min={1}
          max={max}
          step={1}
          value={n}
          data-testid="trade-qty"
          aria-label="Quantity"
          onInput={(e) => setQty(Number((e.currentTarget as HTMLInputElement).value))}
        />
        <span class="hud-num" data-testid="trade-qty-text">
          {n} CU
        </span>
      </div>
      <div class="port-trade-line">
        <span>
          {side === 'buy' ? 'Cost' : 'Fetches'}{' '}
          <strong class="hud-num" data-testid="trade-total">
            {formatCents(total)}
          </strong>{' '}
          <span class="port-dim">({formatCents(total / n)} a CU)</span>
        </span>
        <span>
          <button type="button" class="menu-button" onClick={() => setQty(max)}>
            All ({max})
          </button>{' '}
          <button
            type="button"
            class="menu-button primary"
            data-testid="trade-confirm"
            onClick={go}
          >
            {side === 'buy' ? 'Buy' : `Sell ${n} CU for ${formatCents(total)}`}
          </button>{' '}
          <button type="button" class="menu-button" data-testid="trade-cancel" onClick={onClose}>
            Cancel
          </button>
        </span>
      </div>
      {side === 'sell' && paid !== undefined && diff !== undefined && (
        <p class="port-dim port-trade-note" data-testid="trade-basis">
          Bought at {formatCents(paid)} · this sale pays {formatCents(avg)} a CU (
          {diff < 0 ? '−' : '+'}
          {formatCents(Math.abs(diff))}).
          {n > 1 && avg < row.sellCents && ' Each CU sold pushes their price down.'}
          {row.sellCents < row.buyCents && ' The port keeps a cut: it pays less than it asks.'}
        </p>
      )}
    </div>
  );
}

/**
 * The market's made/wanted marks: a slatted crate for what the port makes,
 * a struck coin for what it wants. Different shapes, so they read apart
 * without the colour.
 */
function RoleGlyph({ role }: { role: 'export' | 'import' }) {
  return role === 'export' ? (
    <svg class="port-role-glyph" viewBox="0 0 12 12" aria-hidden="true">
      <rect
        x="1.5"
        y="2.5"
        width="9"
        height="8"
        fill="none"
        stroke="currentColor"
        stroke-width="1.3"
      />
      <path
        d="M1.5 5.2h9M1.5 7.8h9M3 10.5 9 2.5"
        fill="none"
        stroke="currentColor"
        stroke-width="1"
      />
    </svg>
  ) : (
    <svg class="port-role-glyph" viewBox="0 0 12 12" aria-hidden="true">
      <circle cx="6" cy="6" r="4.9" fill="none" stroke="currentColor" stroke-width="1.3" />
      <path
        d="M7.6 4.3C7.2 3.6 4.4 3.4 4.4 4.8S7.6 6 7.6 7.3 4.8 8.6 4.3 7.7M6 2.6v6.8"
        fill="none"
        stroke="currentColor"
        stroke-width="1"
        stroke-linecap="round"
      />
    </svg>
  );
}

function Market({
  port,
  actions,
  setMessage,
}: {
  port: PortSnapshot;
  actions: PortActions;
  setMessage(m: string | undefined, tone?: 'ok'): void;
}) {
  const [sel, setSel] = useState<Selection | undefined>(undefined);
  /** Does the trade, says what happened (a refusal in red, a sale or purchase plainly), and closes the panel. */
  const trade = (r: MarketRow, side: TradeSide, qty: number): void => {
    const total = actions.quote(r.good, qty, side);
    const refused = side === 'buy' ? actions.buy(r.good, qty) : actions.sell(r.good, qty);
    setMessage(
      refused ??
        `${side === 'buy' ? 'Bought' : 'Sold'} ${qty} CU of ${r.name.toLowerCase()} for ${formatCents(total)}.`,
      refused ? undefined : 'ok',
    );
    setSel(undefined);
  };
  const quick = (r: MarketRow, side: TradeSide, e: MouseEvent): void => {
    // Shift-click trades all it can, ctrl-click one (plan 13 §6); a plain click opens the
    // trade panel under the row, and the same button again closes it.
    if (e.shiftKey || e.ctrlKey) {
      const max = side === 'buy' ? r.maxBuy : r.held;
      const qty = e.ctrlKey ? Math.min(1, max) : max;
      if (qty > 0) trade(r, side, qty);
      else setSel(undefined);
      return;
    }
    setSel(sel?.good === r.good && sel.side === side ? undefined : { good: r.good, side });
  };
  let category = '';
  return (
    <div class="port-market">
      <p class="port-trade-hints" data-testid="market-hints">
        <span class="port-role made">
          <RoleGlyph role="export" /> Made here
        </span>{' '}
        {goodsWith(port, 'export') || 'little of note'}
        <span class="port-role wanted">
          <RoleGlyph role="import" /> Wanted here
        </span>{' '}
        {goodsWith(port, 'import') || 'nothing in particular'}
      </p>
      <table class="port-table" data-testid="market-table">
        <thead>
          <tr>
            <th>Good</th>
            <th class="num" title="What they ask: your price to buy a CU">
              Buy
            </th>
            <th class="num" title="What they pay: your price to sell a CU">
              Sell
            </th>
            <th class="num" title="CU in the port's stores">
              Stock
            </th>
            <th class="num">Aboard</th>
            <th title="The best price you know of to sell it elsewhere">Best sale elsewhere</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {port.market.map((r) => {
            const header =
              r.category !== category ? (
                <tr class="port-category" key={`cat-${r.category}`}>
                  <td colSpan={7}>{CATEGORY_LABELS[r.category]}</td>
                </tr>
              ) : null;
            category = r.category;
            const selected = sel?.good === r.good;
            return [
              header,
              <tr
                key={r.good}
                class={`port-row${selected ? ' selected' : ''}`}
                data-testid={`market-row-${r.good}`}
                data-good={r.good}
              >
                <td>
                  {r.name}
                  {r.role !== 'neutral' && (
                    <span
                      class={`port-role port-role-icon ${r.role === 'export' ? 'made' : 'wanted'}`}
                      data-testid={`role-${r.role}`}
                      aria-label={r.role === 'export' ? 'made here' : 'wanted here'}
                      title={
                        r.role === 'export'
                          ? 'Made here: cheap to buy, a poor place to sell'
                          : "Wanted here: dear, and they'll pay well for it"
                      }
                    >
                      <RoleGlyph role={r.role} />
                    </span>
                  )}
                </td>
                <td class="num hud-num">
                  <Money cents={r.buyCents} />
                </td>
                <td class="num hud-num">
                  {r.feud?.refused ? '—' : <Money cents={r.sellCents} />}
                  {r.feud && (
                    <small
                      class={`port-feud${r.feud.refused ? ' refused' : ''}`}
                      data-testid={`feud-${r.good}`}
                      title={r.feud.refused ?? r.feud.note}
                    >
                      {r.feud.note}
                    </small>
                  )}
                </td>
                <td class="num hud-num">{r.stock}</td>
                <td class="num hud-num">
                  {r.held || ''}
                  {r.held > 0 && r.heldPaidCents !== undefined && (
                    <small class="port-dim port-paid" title="What a CU of it aboard cost you">
                      {' '}
                      @ <Money cents={r.heldPaidCents} />
                    </small>
                  )}
                </td>
                <td>
                  <Elsewhere seen={r.bestSale} label="Paid" />
                </td>
                <td class="port-actions">
                  <button
                    type="button"
                    class="port-mini"
                    data-testid={`buy-${r.good}`}
                    disabled={r.maxBuy <= 0}
                    title={r.restricted ?? 'Buy (shift-click: all you can, ctrl-click: one)'}
                    onClick={(e) => quick(r, 'buy', e)}
                  >
                    Buy
                  </button>
                  <button
                    type="button"
                    class="port-mini"
                    data-testid={`sell-${r.good}`}
                    disabled={r.held <= 0 || !!r.feud?.refused}
                    title={r.feud?.refused ?? 'Sell (shift-click: all, ctrl-click: one)'}
                    onClick={(e) => quick(r, 'sell', e)}
                  >
                    Sell
                  </button>
                </td>
              </tr>,
              selected && sel && (
                <tr class="port-trade-row" key={`trade-${r.good}`}>
                  <td colSpan={7}>
                    <TradePanel
                      key={`${sel.good}-${sel.side}`}
                      row={r}
                      side={sel.side}
                      actions={actions}
                      onTrade={(qty) => trade(r, sel.side, qty)}
                      onClose={() => setSel(undefined)}
                    />
                  </td>
                </tr>
              ),
            ];
          })}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Contract cargo on a market that buys it can be sold: the theft of plan 05 §5.2. The
 * first click asks; the second sells, and burns the shipper for good.
 */
function StealButton({
  row,
  actions,
  setMessage,
}: {
  row: HoldRow;
  actions: PortActions;
  setMessage(m: string | undefined): void;
}) {
  const [asking, setAsking] = useState(false);
  if (row.stealCents === undefined || !row.contractId) return null;
  const id = row.contractId;
  return (
    <button
      type="button"
      class={`port-mini${asking ? ' danger' : ''}`}
      data-testid={`steal-${id}`}
      title="Sell the shipper's cargo as your own. They will know who carried it."
      onClick={() => {
        if (!asking) {
          setAsking(true);
          setMessage(
            `Sell it for ${formatCents(row.stealCents ?? 0)}? The shipper will never deal with you again.`,
          );
          return;
        }
        setAsking(false);
        setMessage(actions.stealContract(id) ?? 'Sold. Word will get around.');
      }}
    >
      {asking ? 'Sell it' : 'Sell…'}
    </button>
  );
}

function Hold({
  port,
  actions,
  setMessage,
}: {
  port: PortSnapshot;
  actions?: PortActions | undefined;
  setMessage?: ((m: string | undefined) => void) | undefined;
}) {
  return (
    <aside class="port-hold" data-testid="port-hold">
      <h3>Your hold</h3>
      <CapacityBar port={port} />
      {port.hold.length === 0 ? (
        <p class="port-dim">Empty.</p>
      ) : (
        <ul>
          {port.hold.map((h, i) => (
            <li key={`${h.good}-${i}`} class={h.hot ? 'hot' : ''} data-testid="hold-row">
              <span
                title={
                  h.hot
                    ? 'No honest merchant will take it'
                    : h.contract
                      ? `Carried for a contract${h.contractTo ? ` to ${h.contractTo}` : ''}`
                      : h.sellCents === undefined
                        ? 'Not traded here'
                        : undefined
                }
              >
                {h.hot && <Ember />} {h.name}
                {h.contract && <small class="port-dim"> (contract)</small>}
              </span>
              <span class="hud-num">{h.qty} CU</span>
              {h.paidCents !== undefined && !h.hot && (
                <small class="port-dim" data-testid="hold-paid" title="What a CU cost you">
                  paid {formatCents(h.paidCents)}
                </small>
              )}
              {h.offer ? (
                <small class="port-dim">
                  {h.offer.tooHot
                    ? 'Too hot for your receiver here'
                    : h.offer.receiver
                      ? h.offer.informRisk
                        ? `Your receiver here takes it, but the law's asking: ${h.offer.informRisk} he talks`
                        : 'Your receiver here takes it'
                      : h.offer.turnedAway
                        ? 'Turned away here this week'
                        : `Offer it on the quiet: ${h.offer.risk}`}
                </small>
              ) : (
                h.sellCents !== undefined && (
                  <small class="port-dim">{formatCents(h.sellCents)} here</small>
                )
              )}
              {h.offer && actions && setMessage && (
                <button
                  type="button"
                  class="port-mini"
                  data-testid={`offer-${h.good}`}
                  disabled={h.offer.turnedAway || h.offer.tooHot}
                  title={
                    h.offer.kind === 'hot'
                      ? 'Offer the whole lot to a merchant. If they know the goods, they refuse or call the law.'
                      : 'Offer the whole lot to a merchant on the quiet. If they won’t have it, they refuse or call the revenue man.'
                  }
                  onClick={() => setMessage(actions.offer(h.index))}
                >
                  Offer
                </button>
              )}
              {actions && setMessage && (
                <StealButton row={h} actions={actions} setMessage={setMessage} />
              )}
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}

const KIND_LABEL: Record<OfferRow['kind'], string | undefined> = {
  freight: undefined,
  rush: 'Rush',
  mail: 'Mail',
  fragile: 'Fragile',
};

const KIND_HINT: Record<OfferRow['kind'], string> = {
  freight: '',
  rush: 'A tight deadline, and half again the pay',
  mail: 'Good pay, and double the Standing either way',
  fragile: 'Every hard knock on the way costs a quarter of the pay',
};

/**
 * The freight agent (plan 05 §5.2; plan 13 §5 contracts board). Each offer is one line:
 * where it goes and what, the pay, and Take. The shipper, deposit and time allowed sit
 * small beneath; the exact due date and the shipper's note are in the tooltip.
 */
function Freight({
  port,
  actions,
  setMessage,
}: {
  port: PortSnapshot;
  actions: PortActions;
  setMessage(m: string | undefined): void;
}) {
  const f = port.freight;
  if (!f) return <p class="port-dim">No freight agent here.</p>;
  return (
    <div class="port-freight" data-testid="freight">
      {port.remarks?.freight && (
        <p class="menu-note" data-testid="remark-freight">
          {port.remarks.freight}
        </p>
      )}
      <div class="freight-head">
        <h3>This week's board</h3>
        <span
          class="freight-standing"
          title={f.perks.length ? f.perks.join(' · ') : 'Deliver on time to raise it'}
        >
          Standing <strong class="hud-num">{f.portStanding}</strong>
        </span>
      </div>
      {f.offers.length === 0 ? (
        <p class="port-dim">Nothing on the board this week.</p>
      ) : (
        <ul class="freight-list" data-testid="offers-table">
          {f.offers.map((o) => (
            <li
              key={o.id}
              class={`freight-card${o.locked ? ' locked' : ''}`}
              data-testid={`offer-${o.id}`}
              title={`${o.note}. Due ${o.dueText}.${KIND_HINT[o.kind] ? ` ${KIND_HINT[o.kind]}.` : ''}`}
            >
              <div class="freight-main">
                <span class="freight-route">
                  {KIND_LABEL[o.kind] && <span class="port-kind">{KIND_LABEL[o.kind]} </span>}
                  {o.qty} CU {o.cargo.toLowerCase()} <span class="port-dim">to</span> {o.toName}
                  {o.premium && <span class="port-kind"> · pays well</span>}
                </span>
                <small class="port-dim">
                  {o.company}
                  {o.companyTier ? ' (company)' : ''} · {o.dueShort}
                  {o.depositCents ? ` · deposit ${formatCents(o.depositCents)}` : ''}
                </small>
                {o.roundTrip && (
                  <small class="port-dim freight-hint" data-testid={`roundtrip-${o.id}`}>
                    {o.roundTrip}
                  </small>
                )}
              </div>
              <strong class="freight-pay hud-num">{formatCents(o.payCents)}</strong>
              {o.blocked ? (
                <small class="freight-blocked" data-testid={`blocked-${o.id}`}>
                  {o.blocked}
                </small>
              ) : (
                <button
                  type="button"
                  class="port-mini"
                  data-testid={`accept-${o.id}`}
                  onClick={() => setMessage(actions.acceptContract(o.id))}
                >
                  Take
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {f.held.length > 0 && (
        <>
          <h3>In hand</h3>
          <ul class="freight-list" data-testid="held-contracts">
            {f.held.map((h) => (
              <li
                key={h.id}
                data-testid={`held-${h.id}`}
                class={`freight-card ${h.status}`}
                title={h.status === 'failed' ? undefined : `Due ${h.dueText}`}
              >
                {h.status !== 'onTime' && (
                  <span class="stamp small freight-stamp" aria-hidden="true">
                    {h.status === 'late' ? 'Late' : 'Void'}
                  </span>
                )}
                <div class="freight-main">
                  <span class="freight-route">
                    {h.aboard} CU {h.cargo.toLowerCase()} <span class="port-dim">to</span>{' '}
                    {h.toName}
                  </span>
                  <small class="port-dim">
                    {h.status === 'failed'
                      ? 'Failed: the agent takes the cargo back'
                      : `${h.dueShort}${h.status === 'late' ? ', late: half pay' : ''}${h.hits ? ` · knocked ${h.hits}×` : ''}`}
                  </small>
                </div>
                <strong class="freight-pay hud-num">
                  {h.status === 'failed' ? '—' : formatCents(h.payCents)}
                </strong>
                {h.status !== 'failed' ? (
                  <button
                    type="button"
                    class="port-mini"
                    data-testid={`abandon-${h.id}`}
                    title="Hand it back here: the cargo goes ashore and the deposit is lost"
                    onClick={() => setMessage(actions.abandonContract(h.id))}
                  >
                    Hand back
                  </button>
                ) : (
                  <span />
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

/** What the chandler sells by the keg into the hold: ammunition (Phase 6 piece E). */
const CHANDLERY_CARGO = ['good.powder_shot'];

/**
 * Powder and shot at the chandlery (plan 05 §7; Phase 6 piece E): the same lot the market
 * sells, at its price, bought here by the keg (a CU) into the hold. Guns use it per shot.
 */
function ChandleryCargo({
  port,
  actions,
  setMessage,
}: {
  port: PortSnapshot;
  actions: PortActions;
  setMessage(m: string | undefined): void;
}) {
  const rows = port.market.filter((r) => CHANDLERY_CARGO.includes(r.good));
  if (rows.length === 0) return null;
  return (
    <table class="port-table" data-testid="chandlery-cargo">
      <thead>
        <tr>
          <th>
            Ammunition
            <Help text="Powder and shot go in the hold, a keg to the CU, and the guns use them a shot at a time. Nobody sells powder to a captain with a WANTED poster up." />
          </th>
          <th class="num">A CU</th>
          <th class="num">Aboard</th>
          <th />
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.good} class="port-row" title={r.restricted}>
            <td>{r.name}</td>
            <td class="num hud-num">{formatCents(r.buyCents)}</td>
            <td class="num hud-num">{r.held}</td>
            <td class="port-actions">
              <button
                type="button"
                class="port-mini"
                data-testid={`chandlery-buy-${r.good}`}
                disabled={r.maxBuy <= 0}
                title={r.restricted ?? 'Buy a keg (shift-click: all you can)'}
                onClick={(e) =>
                  setMessage(
                    actions.buy(r.good, e.shiftKey ? r.maxBuy : 1) ??
                      `${e.shiftKey ? r.maxBuy : 1} CU of ${r.name.toLowerCase()} stowed.`,
                  )
                }
              >
                Buy
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Chandlery({
  port,
  actions,
  setMessage,
}: {
  port: PortSnapshot;
  actions: PortActions;
  setMessage(m: string | undefined): void;
}) {
  return (
    <div class="port-chandlery">
      {port.remarks?.chandlery && (
        <p class="menu-note" data-testid="remark-chandlery">
          {port.remarks.chandlery}
        </p>
      )}
      <table class="port-table" data-testid="chandlery-table">
        <thead>
          <tr>
            <th>
              Stores
              <Help text="Ship's stores go in the lockers, not the hold. The chandler doesn't buy them back." />
            </th>
            <th class="num">Price</th>
            <th class="num">Aboard</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {port.stores.map((s) => (
            <tr key={s.id} class="port-row">
              <td>
                {s.name}
                <Help text={s.blurb} />
              </td>
              <td class="num hud-num">{formatCents(s.priceCents)}</td>
              <td class="num hud-num">
                {s.have} / {s.max}
              </td>
              <td class="port-actions">
                <button
                  type="button"
                  class="port-mini"
                  data-testid={`store-${s.id}`}
                  disabled={s.maxBuy <= 0}
                  title="Buy one (shift-click: fill the locker)"
                  onClick={(e) => setMessage(actions.buyStores(s.id, e.shiftKey ? s.maxBuy : 1))}
                >
                  Buy
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A hand's perks by name; what each does is in the key under the desk. */
function PerkList({ perks }: { perks: PerkLine[] }) {
  if (perks.length === 0) return <span class="port-dim">No perks</span>;
  return (
    <>
      {perks.map((k, i) => (
        <span key={k.name} class="crew-perk" title={k.line}>
          {i > 0 ? ', ' : ''}
          {k.name}
        </span>
      ))}
    </>
  );
}

/** What each perk on the desk does, once, so the rows can stay short. */
function PerkKey({ perks }: { perks: PerkLine[] }) {
  if (perks.length === 0) return null;
  return (
    <dl class="crew-perk-key menu-note" data-testid="crew-perk-key">
      {perks.map((k) => (
        <div key={k.name}>
          <dt>{k.name}</dt>
          <dd>{k.line}</dd>
        </div>
      ))}
    </dl>
  );
}

/** How close a hand is to the next grade: a bar and the days left. */
function LevelCell({ level, testId }: { level: LevelLine | undefined; testId: string }) {
  if (!level) return null;
  const days = Math.max(1, Math.ceil(level.days));
  return (
    <span class="crew-level" data-testid={testId}>
      <span
        class="crew-level-bar"
        role="meter"
        aria-label={`Progress to ${level.nextName}`}
        aria-valuenow={Math.round(level.share * 100)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <span class="crew-level-fill" style={{ width: `${Math.round(level.share * 100)}%` }} />
      </span>
      About {days} day{days === 1 ? '' : 's'} to {level.nextName}
    </span>
  );
}

/** The hiring desk at the saloon (plan 05 §28): its own section, apart from the bar. */
function CrewDesk({
  crew,
  purse,
  actions,
  setMessage,
}: {
  crew: CrewSnapshot;
  purse: number;
  actions: PortActions;
  setMessage(m: string | undefined): void;
}) {
  const keyPerks = [
    ...new Map(
      [...crew.roster, ...crew.pool].flatMap((h) => h.perks).map((k) => [k.name, k]),
    ).values(),
  ];
  return (
    <section class="saloon-section port-crew" data-testid="crew-desk">
      <h3>Hiring desk</h3>
      {crew.roster.length > 0 && (
        <>
          <p data-testid="crew-hired">
            Crew aboard: {crew.roster.length} of {crew.hands} hands at{' '}
            {formatCents(crew.hired?.wageCents ?? 0)} a day.
          </p>
          <table class="port-table crew-roster" data-testid="crew-roster">
            <thead>
              <tr>
                <th>Hand</th>
                <th>Grade</th>
                <th>Perks</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {crew.roster.map((h) => (
                <tr key={h.id}>
                  <td>{h.name}</td>
                  <td>
                    {gradeLabel(h.gradeName)}
                    <LevelCell level={h.level} testId={`crew-level-${h.id}`} />
                  </td>
                  <td>
                    <PerkList perks={h.perks} />
                  </td>
                  <td class="num">
                    <button
                      type="button"
                      class="menu-button"
                      data-testid={`crew-payoff-${h.id}`}
                      onClick={() =>
                        setMessage(actions.payOffHand?.(h.id) ?? `${h.name} collects his kit.`)
                      }
                    >
                      Pay off
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <button
            type="button"
            class="menu-button"
            data-testid="crew-dismiss"
            onClick={() => setMessage(actions.dismissCrew?.() ?? 'They collect their kit and go.')}
          >
            Pay them all off
          </button>
        </>
      )}
      {crew.hands > 0 && (
        <>
          <p class="menu-note" data-testid={crew.open <= 0 ? 'crew-full' : undefined}>
            {crew.open <= 0
              ? 'Every berth is filled. Pay a hand off first to sign one of these.'
              : crew.roster.length > 0
                ? `${crew.open} berth${crew.open === 1 ? ' is' : 's are'} empty.`
                : `Your ${crew.hands} hands are sailing short.`}{' '}
            Each eats a ration a day, from the chandlery, and is paid when you dock. Hands with the
            same perk add up, to a limit.
            {crew.badName ? ' A crew walked off from here, and the price shows it.' : ''}
          </p>
          {crew.pool.length === 0 ? (
            <p class="menu-note" data-testid="crew-pool-empty">
              Nobody here is looking for a berth. New faces in about{' '}
              {Math.max(1, Math.ceil(crew.refreshInDays))} day
              {Math.ceil(crew.refreshInDays) <= 1 ? '' : 's'}.
            </p>
          ) : (
            <table class="port-table crew-offers" data-testid="crew-pool">
              <thead>
                <tr>
                  <th>Hand</th>
                  <th>Grade</th>
                  <th>Perks</th>
                  <th class="num">Signing fee</th>
                  <th class="num">Wages a day</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {crew.pool.map((h) => (
                  <tr key={h.slot}>
                    <td>{h.name}</td>
                    <td>{gradeLabel(h.gradeName)}</td>
                    <td>
                      <PerkList perks={h.perks} />
                    </td>
                    <td class="num hud-num">{formatCents(h.feeCents)}</td>
                    <td class="num hud-num">{formatCents(h.wageCents)}</td>
                    <td class="num">
                      <button
                        type="button"
                        class="menu-button"
                        data-testid={`crew-hire-${h.slot}`}
                        disabled={crew.open <= 0 || purse < h.feeCents}
                        onClick={() =>
                          setMessage(actions.hireHand?.(h.slot) ?? `${h.name} signed on.`)
                        }
                      >
                        Hire
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
      <PerkKey perks={keyPerks} />
    </section>
  );
}

function Saloon({
  port,
  actions,
  setMessage,
}: {
  port: PortSnapshot;
  actions: PortActions;
  setMessage(m: string | undefined): void;
}) {
  const s = port.saloon;
  if (!s) return null;
  // The keeper sells a bottle over the bar: the chandler's quart, at his price.
  const bottle = port.stores.find((r) => r.id === 'store.whiskey');
  const price = s.free ? 'on the house' : formatCents(s.roundCents);
  return (
    <div class="port-saloon" data-testid="saloon">
      <section class="saloon-section" data-testid="saloon-bar">
        <h3>The bar</h3>
        <p class="menu-note">
          Stand a round and the talk comes easier. Some of it is true. A round here is{' '}
          {formatCents(s.listCents)}
          {s.free ? '; the keeper knows a fellow saloon man, and the first is on the house' : ''}.
        </p>
        <p>
          <button
            type="button"
            class="menu-button primary"
            data-testid="saloon-round"
            disabled={s.roundsLeft <= 0 || port.purseCents < s.roundCents}
            onClick={() => setMessage(actions.buyRound())}
          >
            Buy a round ({price})
          </button>{' '}
          <span class="port-dim" data-testid="saloon-left">
            {s.roundsLeft > 0
              ? `Talk enough for ${s.roundsLeft} more round${s.roundsLeft === 1 ? '' : 's'} today.`
              : "The bar's talked out for today."}
          </span>
        </p>
        {bottle && (
          <p>
            <button
              type="button"
              class="menu-button"
              data-testid="saloon-bottle"
              disabled={bottle.maxBuy <= 0}
              title={bottle.blurb}
              onClick={() =>
                setMessage(
                  actions.buyStores(bottle.id, 1) ?? 'A bottle across the bar, and into your coat.',
                )
              }
            >
              Buy a bottle of whiskey ({formatCents(bottle.priceCents)})
            </button>{' '}
            <span class="port-dim" data-testid="saloon-bottles">
              {bottle.have} of {bottle.max} aboard.
            </span>
          </p>
        )}
        {port.remarks?.saloon && (
          <p class="menu-note" data-testid="remark-saloon">
            {port.remarks.saloon}
          </p>
        )}
        {port.backRoomHint && (
          <p class="menu-note" data-testid="back-room-hint">
            {port.backRoomHint}
          </p>
        )}
        {port.cardsHint && (
          <p class="menu-note" data-testid="cards-hint">
            {port.cardsHint}
          </p>
        )}
      </section>
      {port.crew && port.crew.hands > 0 && (
        <CrewDesk
          crew={port.crew}
          purse={port.purseCents + (port.stashedCents ?? 0)}
          actions={actions}
          setMessage={setMessage}
        />
      )}
      <section class="saloon-section">
        <h3>Talk heard</h3>
        {s.heard.length === 0 ? (
          <p class="port-dim">Nobody's said anything worth writing down yet.</p>
        ) : (
          <ul class="ledger-list rumors">
            {s.heard.map((r) => (
              <RumorItem key={r.id} r={r} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export function PortScreen({
  port,
  actions,
  tab,
  setTab,
}: {
  port: PortSnapshot;
  actions: PortActions;
  tab: PortTab;
  setTab(tab: PortTab): void;
}) {
  const [note, setNote] = useState<{ text: string; tone?: 'ok' } | undefined>(undefined);
  const message = note?.text;
  const setMessage = (text: string | undefined, tone?: 'ok'): void =>
    setNote(text ? (tone ? { text, tone } : { text }) : undefined);
  const shown = port.tabs.includes(tab) ? tab : (port.tabs[0] ?? 'ledger');
  return (
    <div class="menu-backdrop" data-testid="port-screen" data-port={port.port}>
      <div
        class="menu port"
        role="dialog"
        aria-modal="true"
        aria-label={port.shop?.title ?? port.portName}
        data-shop={port.shop ? shown : undefined}
      >
        <header class="menu-header">
          <h2 data-testid="port-title">{port.shop?.title ?? port.portName}</h2>
          <span class="port-purse">
            {port.dateText} · Purse{' '}
            <strong class="hud-num port-purse-value" key={port.purseCents} data-testid="port-purse">
              {formatCents(port.purseCents)}
            </strong>
            {port.stashedCents ? (
              <span class="port-dim" data-testid="port-stashed">
                {' '}
                · Stashed {formatCents(port.stashedCents)}
              </span>
            ) : null}
          </span>
          {port.stormSignal && (
            <span
              class="port-storm-signal"
              data-testid="port-storm-signal"
              title="A big low is coming: the barometer is falling fast here"
            >
              <span class={`storm-signal-mark ${port.stormSignal}`} aria-hidden="true" />
              {port.stormSignal === 'flag' ? 'Storm flag flying' : 'Storm light shown'}
            </span>
          )}
          {port.harbor?.poster && shown !== 'harbor' && (
            <button
              type="button"
              class="port-poster-badge"
              data-testid="port-poster-badge"
              title="A WANTED poster is up on the harbor master's board"
              onClick={() => {
                setTab('harbor');
                setMessage(undefined);
              }}
            >
              {port.harbor.poster.headline}
            </button>
          )}
        </header>
        <nav class="menu-tabs">
          {port.tabs.map((id) => (
            <button
              type="button"
              key={id}
              class={`menu-tab${shown === id ? ' active' : ''}`}
              data-testid={`port-tab-${id}`}
              onClick={() => {
                setTab(id);
                setMessage(undefined);
              }}
            >
              {TAB_LABELS[id]}
              {id === 'harbor' && (port.harbor?.unreadLetters ?? 0) > 0 && (
                <span
                  class="letter-badge"
                  data-testid="letter-badge"
                  title="Letters waiting for you"
                >
                  {port.harbor?.unreadLetters}
                </span>
              )}
            </button>
          ))}
        </nav>
        {port.notices.length > 0 && (
          <ul class="port-notices" role="status" data-testid="port-notices">
            {port.notices.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
        )}
        {message && (
          <p
            class={`port-message${note?.tone === 'ok' ? ' ok' : ''}`}
            role="status"
            data-testid="port-message"
          >
            {message}
          </p>
        )}
        <div class="port-body">
          {shown === 'market' && (
            <>
              <Market port={port} actions={actions} setMessage={setMessage} />
              <Hold port={port} actions={actions} setMessage={setMessage} />
            </>
          )}
          {shown === 'chandlery' && (
            <>
              <div class="port-chandlery-col">
                <Chandlery port={port} actions={actions} setMessage={setMessage} />
                <ChandleryCargo port={port} actions={actions} setMessage={setMessage} />
                {port.fittings && (
                  <Fittings yard={port.fittings} actions={actions} setMessage={setMessage} />
                )}
              </div>
              <Hold port={port} />
            </>
          )}
          {shown === 'saloon' && <Saloon port={port} actions={actions} setMessage={setMessage} />}
          {shown === 'backRoom' && port.backRoom && (
            <BackRoom room={port.backRoom} actions={actions} setMessage={setMessage} />
          )}
          {shown === 'cards' && port.cards && (
            <CardTable table={port.cards} actions={actions} setMessage={setMessage} />
          )}
          {shown === 'warehouse' && port.warehouse && (
            <Warehouse warehouse={port.warehouse} actions={actions} setMessage={setMessage} />
          )}
          {shown === 'freight' && (
            <>
              <Freight port={port} actions={actions} setMessage={setMessage} />
              <Hold port={port} />
            </>
          )}
          {shown === 'shipyard' && port.shipyard && (
            <>
              <Shipyard yard={port.shipyard} actions={actions} setMessage={setMessage} />
              <ShipPanel yard={port.shipyard} />
            </>
          )}
          {shown === 'papers' && port.papers && (
            <Papers papers={port.papers} actions={actions} setMessage={setMessage} />
          )}
          {shown === 'harbor' && port.harbor && (
            <Harbor
              harbor={port.harbor}
              actions={actions}
              setMessage={setMessage}
              setTab={setTab}
            />
          )}
          {shown === 'ledger' && <Ledger ledger={port.ledger} here={port.port} />}
        </div>
        <footer class="menu-footer port-footer">
          {!port.shop && port.canWait && actions.wait && (
            <LieButtons
              label="Wait"
              refusal={port.waitRefusal}
              lie={actions.wait}
              setMessage={setMessage}
            />
          )}
          {!port.shop && actions.goAshore && port.canGoAshore && (
            <button
              type="button"
              class="menu-button"
              data-testid="port-go-ashore"
              onClick={actions.goAshore}
            >
              Go ashore ({keyName('GoAshore')})
            </button>
          )}
          {!port.shop && (
            <button
              type="button"
              class="menu-button"
              data-testid="port-cast-off"
              onClick={actions.castOff}
            >
              Cast off ({keyName('Interact')})
            </button>
          )}
          <button
            type="button"
            class="menu-button primary"
            data-testid="port-close"
            onClick={actions.close}
          >
            {port.shop ? 'Leave (Esc)' : 'Back aboard (Esc)'}
          </button>
        </footer>
      </div>
    </div>
  );
}
