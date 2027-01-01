import type { JournalDiscovery } from './discovery';
import { buyStores } from '../sim/economy/chandlery';
import { fameTier, gameLaw } from '../sim/law/defs';
import { portInfo } from '../sim/economy/defs';
import { recordPrices } from '../sim/economy/knowledge';
import { unitPrices, type TradeSide } from '../sim/economy/market';
import type { TradeRefusal } from '../sim/economy/trade';
import { SECONDS_PER_GAME_DAY } from '../core/time';
import { pierPort } from '../sim/harbors';
import { stashedCash } from '../sim/hideouts/stash';
import type { LieUntil } from '../sim/hideouts/lie-at-anchor';
import type { StoreRefusal } from '../sim/economy/chandlery';
import type { OfferRefusal, OfferResult } from '../sim/economy/contraband';
import { formatCents } from '../sim/economy/knowledge';
import type { GameContext } from '../modes/context';
import {
  ledgerSnapshot,
  portRemarks,
  portSnapshot,
  type LedgerSnapshot,
  type PortSnapshot,
  type PortTab,
} from '../ui/port/model';
import type { PortActions } from '../ui/port/PortScreen';
import { carried, type Carrier, type GameEconomy } from './economy';
import { contractsOf, type GameContracts } from './contracts';
import { cargoName, companyName, type AcceptRefusal } from '../sim/economy/contracts';
import type { ShipHazards } from './hazards';
import type { RumorControl } from './rumors';
import type { GameShipyard } from './shipyard';
import type { PortLaw } from './port-law';
import type { GamePapers } from './papers';
import type { GameEvents } from './events';
import type { GameFeuds } from './feuds';
import { yardDiscount } from '../sim/rewards';
import {
  CREW,
  canCrew,
  crewStatus,
  handsOf,
  rationDays,
  payWages,
  wagesOwedCents,
  hireCostCents,
  aboard,
  crewGrade,
  signOn,
  levelProgress,
  type Hand,
  wagePerDayCents,
  freshTip,
} from '../sim/crew/crew';
import { openSlots, poolNames, poolOf, secondsToRefresh, takeSlot } from '../sim/crew/pool';
import { spendCash } from '../sim/cash';
import { sailShipRecord, T1_SCHOONER_ID } from '../sim/sailing/ships';
import type { BackRoom } from './back-room';
import type { GamePoker } from './poker';
import type { GameJobs } from './jobs';
import { papersSnapshot } from '../ui/port/papers-model';
import {
  gradeLabel,
  type CrewSnapshot,
  type LedgerCrew,
  type LevelLine,
  type PerkLine,
} from '../ui/port/model';

/**
 * Ports at the pier (plan 05 §7, Phase 4 piece B). Docking at a berth on one of a port's
 * piers opens its port screen; every visit to its market writes all its prices into the
 * captain's ledger (plan 05 §4.3), and so does every trade, so the ledger always holds
 * what you last saw. The screen and the journal pause the game while open; the caller
 * (main) owns the overlay stack and the input context, through `onOpen`.
 */

export interface PortControl {
  /** The port the ship lies at, docked; undefined under way. */
  readonly dockedPort: string | undefined;
  /** The port whose screen is open. */
  readonly openPort: string | undefined;
  readonly journalOpen: boolean;
  /** Opens the screen of the port the ship is docked at; false if there's none. */
  openDocked(): boolean;
  /**
   * The next docking of the player's ship opens no port screen; `onDocked` is told the port
   * instead (a new captain's Introduction). Once only.
   */
  quietNextDock(onDocked: (port: string) => void): void;
  /**
   * Alongside this berth without the arrival (Phase 7 piece A): a run reloaded ashore
   * comes back to a ship still tied up, and P opens the port as if she'd just docked.
   */
  markDocked(berthId: string): void;
  /** Opens a port's screen directly (the dev hook). */
  open(port: string): void;
  /**
   * Walked up to a counter ashore (Phase 7 piece F): the screen with that one tab, under
   * the shop's name, and no ship's business on it. The refusal if the tab isn't there now.
   */
  openShop(
    port: string,
    tab: PortTab,
    title: string,
    also?: readonly PortTab[],
    /** A winter job's counter (plan 18): the Warehouse tab shows that job alone. */
    job?: string,
  ): string | undefined;
  /** The shop whose counter the screen is open at, if it was walked into. */
  readonly openShopTab: PortTab | undefined;
  close(): void;
  openJournal(): void;
  closeJournal(): void;
  actions: PortActions;
  dispose(): void;
}

export interface PortControlOptions {
  ctx: GameContext;
  /** The hired crew's upkeep (plan 05 §28): wages are paid on docking. */
  crew?: { dock(port: string): string[]; dockNotes(): string[]; sync(): void } | undefined;
  economy: GameEconomy;
  /** The freight agent (piece F); without it the screen has no freight tab. */
  contracts?: GameContracts | undefined;
  hazards: ShipHazards;
  /** The saloons' talk (piece K); without it no port shows a saloon. */
  rumors?: RumorControl | undefined;
  /** The shipyard, chandlery fittings and repairs (piece G); without it those don't show. */
  shipyard?: GameShipyard | undefined;
  /**
   * Port law (Phase 5 piece E): the harbor master's tab, the search on docking at tier 2+,
   * the poster, and Fame and Wanted in the ledger. Without it none of them show.
   */
  law?: PortLaw | undefined;
  /**
   * The papers (Phase 5 piece F): the newsstand tab, the storm signal in the header and the
   * paper boy's shout on arriving. Without it none of them show.
   */
  papers?: GamePapers | undefined;
  /** Sandbox events (Phase 9 piece A): letters on the harbor master's tab, a scene on docking. */
  events?: GameEvents | undefined;
  /** The journal's Leads, Legends, Discoveries and Curios pages (Phase 9 piece O). */
  journal?: (() => JournalDiscovery) | undefined;
  /** Feuds (Phase 9 piece D): a company's buyers undercutting your goods or turning them away. */
  feuds?: Pick<GameFeuds, 'sellTerms'> | undefined;
  /**
   * The back room after dark (Phase 6 piece E): the fence and the shady shipwright, on a
   * tab of their own, and a hint in the saloon by day. Without it neither shows.
   */
  backRoom?: BackRoom | undefined;
  /**
   * The port's back room is walked into (its docks district is built; Phase 7 piece F), so
   * the port screen keeps no tab for it: the saloon says where it is.
   */
  walkInBackRoom?(port: string): boolean;
  /**
   * The card table after supper (Phase 9 piece C): a tab where the port has a saloon, or
   * walked up to in the saloon where the district is built (`walkInBackRoom`).
   */
  poker?: GamePoker | undefined;
  /** Winter warehouse jobs (plan 18; piece B): a Warehouse tab while work is open. */
  jobs?:
    | Pick<
        GameJobs,
        | 'snapshot'
        | 'hiring'
        | 'work'
        | 'waitForShift'
        | 'ledger'
        | 'makeGood'
        | 'fetchLost'
        | 'skipCarry'
        | 'winterQuote'
        | 'workWinter'
      >
    | undefined;
  /** The pier a berth belongs to, from the zone's berths. */
  berthPier(berthId: string): string | undefined;
  /** When "Go ashore" should show on the port screen (built landing only). */
  ashore?: { offered(): boolean } | undefined;
  /** Show or hide the screens. */
  showPort(snapshot: PortSnapshot | undefined): void;
  showJournal(snapshot: LedgerSnapshot | undefined): void;
  /** A screen opened (true) or the last one closed (false): pause and take the keys. */
  onOpen(open: boolean): void;
  /**
   * The winter (Phase 9 piece K): when the port's harbor is frozen in, "about April 21" for
   * its ice-out, and laying her up there until then (the refusal, or undefined).
   */
  winter?:
    | {
        frozenUntil(port: string): string | undefined;
        layUp(port: string, retainer?: boolean): string | undefined;
        /** What keeping the hired crew on a winter retainer would cost, if it can be kept. */
        retainerQuote?(port: string): { grade: string; costCents: number } | undefined;
        /** The ice road's word at its two ports in winter (piece M). */
        iceRoad?(port: string): string | undefined;
        /**
         * At an ice road port on foot (piece M): the hand sled, when it lies at that end of
         * the road (`carrier`), or none. Undefined at any other port.
         */
        sledAt?(port: string): { carrier: Carrier | undefined } | undefined;
      }
    | undefined;
  /** "Cast off" on the port screen: press F at the helm for the next tick. */
  castOff(): void;
  /**
   * Waiting alongside (the lie-at-anchor clock, `gameplay/stash`): why it's refused now,
   * running it (the refusal, or undefined), and the line the last wait came to. Without
   * it the screen offers no wait.
   */
  wait?:
    | {
        refusal(): string | undefined;
        lie(until: LieUntil): string | undefined;
        lastText(): string | undefined;
      }
    | undefined;
}

const TRADE_REFUSALS: Record<TradeRefusal, string> = {
  badQty: 'Choose how many CU.',
  notTraded: "They don't deal in that here.",
  noStock: "They haven't that much to sell.",
  noMoney: "You haven't the money.",
  noRoom: 'There is no room in the hold.',
  noCargo: "You haven't that much to sell.",
};

const OFFER_REFUSALS: Record<OfferRefusal, string> = {
  badLot: 'Nobody needs persuading to buy that.',
  notTraded: "They don't deal in that here, honest or otherwise.",
  tradeOnly: 'They trade fair here and that is all.',
  turnedAway: "They've turned you away once this week. Nobody here will look at it now.",
  tooHot:
    "Your receiver won't touch goods that fresh and that well marked. Let them cool, or take them to the smuggler.",
};

/** What came of offering a lot, in a line for the screen. */
export function offerMessage(r: OfferResult, portName: string): string {
  if (!r.ok) return OFFER_REFUSALS[r.reason];
  const what = `${r.qty} CU of ${r.good === 'good.untaxed_whiskey' ? 'untaxed whiskey' : 'it'}`;
  if (r.outcome === 'sold') {
    if (r.receiver === 'known') {
      return `Your receiver takes it for ${formatCents(r.totalCents)}, no questions asked.`;
    }
    const sold =
      r.kind === 'hot'
        ? `No questions asked: sold for ${formatCents(r.totalCents)}.`
        : `Sold on the quiet for ${formatCents(r.totalCents)}.`;
    return `${sold} The merchant says to bring more: you have a receiver in ${portName}.`;
  }
  if (r.outcome === 'refused') {
    return r.kind === 'hot'
      ? `The merchant knows those marks and won't touch them. Word will be round ${portName} by nightfall.`
      : `The merchant won't have ${what} in the store. Word will be round ${portName} by nightfall.`;
  }
  return r.kind === 'hot'
    ? `The merchant knows those marks and sends for the constable's man: ${r.qty} CU taken off you.`
    : `The merchant sends for the revenue man: ${what} taken off you.`;
}

const ACCEPT_REFUSALS: Record<AcceptRefusal, string> = {
  unknown: 'That offer is gone from the board.',
  locked: "They don't know you well enough for that one yet.",
  noRoom: 'There is no room in the hold for it.',
  noMoney: "You haven't the deposit.",
};

const STEAL_REFUSALS = {
  unknown: 'That contract is not yours.',
  notTraded: 'No one here buys that.',
  noCargo: 'None of that cargo is aboard.',
} as const;

const STORE_REFUSALS: Record<StoreRefusal, string> = {
  badQty: 'Choose how many.',
  unknown: "The chandler doesn't stock that.",
  full: 'The lockers are full.',
  noMoney: "You haven't the money.",
  notKnown: "Halvorsen doesn't know your name well enough to sell you that.",
};

export function attachPorts(opts: PortControlOptions): PortControl {
  const { ctx, economy, hazards } = opts;
  const now = (): number => ctx.state.environment.clock.gameSeconds;
  let dockedPort: string | undefined;
  let quietDock: ((port: string) => void) | undefined;
  let openPort: string | undefined;
  let journalOpen = false;
  /** Walked into a shop ashore: the one tab the screen shows, and the name over the door. */
  let shop:
    | {
        tab: PortTab;
        title: string;
        also?: readonly PortTab[] | undefined;
        job?: string | undefined;
      }
    | undefined;
  /** What happened on arriving at the open port, shown until the screen closes. */
  let notices: string[] = [];
  const contractSources = () => {
    if (!opts.contracts) return undefined;
    const { contracts, captain } = contractsOf(ctx.state);
    return { defs: opts.contracts.defs, state: contracts, standing: captain.standing };
  };

  /**
   * Walked over the ice to a road port she isn't at (piece M): the market trades in and out
   * of the hand sled lying at the road's end, or nothing, not the hold far off across the
   * ice. Undefined anywhere else.
   */
  const overTheIce = (port: string): { carrier: Carrier | undefined } | undefined =>
    shop && port !== dockedPort ? opts.winter?.sledAt?.(port) : undefined;

  const snapshot = (port: string): PortSnapshot => {
    const player = ctx.state.player;
    const away = overTheIce(port);
    const sled = away?.carrier;
    const awayNote = away
      ? sled
        ? `Trading from the hand sled at the road's end: ${sled.cargo.reduce((n, l) => n + l.qty, 0)} of ${sled.capacity} CU loaded.`
        : "She's not here: bring the hand sled across the ice to carry what you buy."
      : undefined;
    const snap = portSnapshot({
      defs: economy.defs,
      markets: ctx.state.markets,
      knowledge: ctx.state.knowledge.prices,
      trader: away
        ? Object.assign(carried(player, sled ?? { cargo: [], capacity: 0 }), {
            stores: player.stores,
          })
        : player,
      fameTier: fameTier(gameLaw(), ctx.state.fame.value),
      yardDiscount: yardDiscount(ctx.state, port),
      capacity: away ? (sled?.capacity ?? 0) : economy.capacity,
      load01: hazards.state.cargo01,
      cargoSpeedLoss: hazards.cls.rules.cargoSpeedLoss,
      port,
      gameSeconds: now(),
      rumors: ctx.state.knowledge.rumors,
      saloon:
        opts.rumors && portInfo(port)?.services.includes('tavern')
          ? opts.rumors.terms(port)
          : undefined,
      refusals: ctx.state.contraband?.refusals,
      receivers: ctx.state.contraband?.receivers,
      contracts: (() => {
        const c = contractSources();
        return c && { ...c, board: opts.contracts?.board(port) ?? [] };
      })(),
      notices: [...(awayNote ? [awayNote] : []), ...notices, ...(opts.crew?.dockNotes() ?? [])],
      ship: opts.shipyard && {
        state: (opts.shipyard.sync(), opts.shipyard.ship),
        name: player.captain.shipName,
      },
    });
    snap.stashedCents = stashedCash(ctx.state.hideouts);
    snap.crew = crewDesk(port);
    const crewBlock = crewLedger();
    if (crewBlock) snap.ledger.crew = crewBlock;
    const ship = opts.shipyard?.ship;
    snap.remarks = portRemarks(
      portInfo(port)?.remarks,
      {
        threeMaster: ship?.classId === 'ship.t3_schooner',
        divingSuit: !!ship?.upgrades.includes('upgrade.diving_suit'),
        knownFame:
          (opts.backRoom?.fameTier() ?? 0) >=
          (opts.backRoom?.fenceAt('port.duluth')?.fameTier ?? 2),
      },
      Math.floor(now() / SECONDS_PER_GAME_DAY),
    );
    if (opts.law) {
      snap.harbor = opts.law.harbor(port);
      if (snap.harbor) snap.tabs.splice(snap.tabs.indexOf('ledger'), 0, 'harbor');
      if (snap.harbor && opts.winter && !shop) {
        snap.harbor.frozenUntil = opts.winter.frozenUntil(port);
        const keep = snap.harbor.frozenUntil ? opts.winter.retainerQuote?.(port) : undefined;
        if (keep) snap.harbor.retainer = keep;
        const q = snap.harbor.frozenUntil ? opts.jobs?.winterQuote(port) : undefined;
        if (q) {
          snap.harbor.workWinter = {
            label: `Work the winter through (${q.weeks} weeks, about ${formatCents(q.cents)})`,
            ...(q.lostHidden ? { warn: 'The spring count will find any crate you put by.' } : {}),
          };
        }
      }
      if (snap.harbor && opts.winter?.iceRoad) snap.harbor.iceRoad = opts.winter.iceRoad(port);
      if (snap.harbor && opts.events && !shop) {
        snap.harbor.letters = opts.events.letters();
        snap.harbor.unreadLetters = opts.events.unread();
      }
      snap.ledger.law = opts.law.ledger();
      if (opts.journal) snap.ledger.journal = opts.journal();
      const region = opts.law.regionOf(port);
      const risk = region ? opts.law.informRisk(region) : undefined;
      for (const h of snap.hold) if (h.offer?.receiver) h.offer.informRisk = risk;
      for (const r of snap.market) {
        r.restricted = opts.law.restricted(port, r.good);
        if (r.restricted) r.maxBuy = 0;
      }
    }
    if (opts.feuds) {
      // A feud's buyers pay you their share of the price, or turn you away (piece D).
      for (const r of snap.market) {
        const terms = opts.feuds.sellTerms(port, r.good);
        if (!terms) continue;
        r.sellCents = Math.floor(r.sellCents * terms.factor);
        r.feud = { note: terms.note, refused: terms.refused };
      }
      for (const h of snap.hold) {
        const terms = h.sellCents !== undefined ? opts.feuds.sellTerms(port, h.good) : undefined;
        if (terms && h.sellCents !== undefined)
          h.sellCents = Math.floor(h.sellCents * terms.factor);
      }
    }
    if (opts.papers) {
      const stand = opts.papers.stand(port);
      if (stand.papers.length > 0) {
        snap.papers = papersSnapshot(
          opts.papers.defs,
          stand,
          player.purse,
          Math.floor(now() / SECONDS_PER_GAME_DAY),
        );
        const before = snap.tabs.indexOf(snap.harbor ? 'harbor' : 'ledger');
        snap.tabs.splice(before, 0, 'papers');
      }
      snap.stormSignal = opts.papers.signal(port);
    }
    if (opts.backRoom) {
      // Where the district is built the room is walked into: no tab from the ship.
      const walkIn = (opts.walkInBackRoom?.(port) ?? false) && shop?.tab !== 'backRoom';
      snap.backRoom = walkIn ? undefined : opts.backRoom.snapshot(port);
      if (snap.backRoom) {
        const saloon = snap.tabs.indexOf('saloon');
        const at = saloon >= 0 ? saloon + 1 : snap.tabs.indexOf('ledger');
        snap.tabs.splice(at, 0, 'backRoom');
      } else if (walkIn) {
        const shut = opts.backRoom.hint(port);
        snap.backRoomHint = opts.backRoom.isOpen(port)
          ? 'The back room is open tonight. Go ashore and walk through the saloon to it.'
          : shut && `${shut} You walk in to it: go ashore.`;
      } else {
        snap.backRoomHint = opts.backRoom.hint(port);
      }
    }
    if (opts.poker) {
      const walkIn = (opts.walkInBackRoom?.(port) ?? false) && shop?.tab !== 'cards';
      snap.cards = walkIn ? undefined : opts.poker.snapshot(port);
      if (snap.cards) {
        const after = Math.max(snap.tabs.indexOf('backRoom'), snap.tabs.indexOf('saloon'));
        snap.tabs.splice(after >= 0 ? after + 1 : snap.tabs.indexOf('ledger'), 0, 'cards');
      }
      const hint = opts.poker.hint(port);
      snap.cardsHint =
        walkIn && hint && opts.poker.isOpen(port)
          ? `${hint} ${shop ? 'They play at the table by the stove.' : "The table's at the back of the saloon: go ashore."}`
          : hint;
    }
    if (opts.jobs && (!shop || shop.tab === 'warehouse')) {
      snap.warehouse = opts.jobs.snapshot(port, shop?.job);
      if (snap.warehouse) {
        const at = ['papers', 'harbor', 'ledger']
          .map((t) => snap.tabs.indexOf(t as PortTab))
          .filter((i) => i >= 0);
        snap.tabs.splice(at.length ? Math.min(...at) : snap.tabs.length, 0, 'warehouse');
        if (snap.harbor && !shop) snap.harbor.hiring = opts.jobs.hiring(port);
      }
      if (!shop) snap.ledger.winterWork = opts.jobs.ledger();
    }
    if (shop) {
      // At a counter ashore: that tab alone (or a village's few, from its dock), and nothing
      // of the ship's.
      snap.tabs = snap.tabs.filter((t) => t === shop?.tab || !!shop?.also?.includes(t));
      snap.shop = { title: shop.title };
      return snap;
    }
    if (opts.wait) {
      snap.canWait = true;
      snap.waitRefusal = opts.wait.refusal();
    }
    if (opts.ashore) snap.canGoAshore = opts.ashore.offered();
    return snap;
  };
  /** Writes down this port's prices as they stand now (plan 05 §4.3). */
  const note = (port: string): void => {
    recordPrices(ctx.state.knowledge.prices, economy.defs, ctx.state.markets, port, now());
  };
  const hullTier = (): number =>
    sailShipRecord(ctx.state.player.ship?.classId ?? T1_SCHOONER_ID).tier ?? 1;

  /** The run's seed for saloon pools: stable across reloads (plan 05 §28.5). */
  const crewSeed = (): string => `run-${ctx.state.environment.weather.noiseSeed}`;

  /** The saloon's crew desk: who is aboard, or who is for hire here (plan 05 §28). */
  const crewDesk = (port: string): CrewSnapshot | undefined => {
    if (!portInfo(port)?.services.includes('tavern')) return undefined;
    const p = ctx.state.player;
    const tier = hullTier();
    const hands = handsOf(tier);
    const badName = (p.saloonRep?.[port] ?? 0) > now();
    const desk: CrewSnapshot = { hands, roster: [], pool: [], refreshInDays: 0, badName, open: 0 };
    if (!canCrew(tier)) return desk;
    const mine = aboard(p.crew, tier);
    desk.open = hands - mine.length;
    const perkLines = (ids: readonly string[] | undefined): PerkLine[] =>
      (ids ?? []).flatMap((id) => {
        const perk = CREW.perks[id];
        return perk ? [{ name: perk.name, line: perk.line }] : [];
      });
    const levelOf = (h: Hand): { level: LevelLine } | Record<string, never> => {
      const lv = levelProgress(h);
      return lv
        ? {
            level: {
              nextName: gradeLabel(CREW.grades[lv.next].name),
              days: lv.days,
              share: lv.share,
            },
          }
        : {};
    };
    desk.roster = mine.map((h) => {
      return {
        id: h.id,
        name: h.name,
        grade: h.grade,
        gradeName: CREW.grades[h.grade].name,
        perks: perkLines(h.perks),
        ...levelOf(h),
      };
    });
    if (p.crew && mine.length > 0) {
      const g = crewGrade(p.crew, tier);
      desk.hired = {
        grade: g,
        name: CREW.grades[g].name,
        wageCents: wagePerDayCents(p.crew, tier),
        count: mine.length,
      };
    }
    const pool = poolOf(crewSeed(), port, now());
    desk.refreshInDays = secondsToRefresh(port, now()) / SECONDS_PER_GAME_DAY;
    // Listed even with every berth filled, so you can weigh a swap before paying a hand off.
    const open = openSlots(pool, port, p.crewPool);
    const names = poolNames(
      pool,
      open,
      mine.map((h) => h.name),
    );
    for (const slot of open) {
      const h = pool.hands[slot] as Hand;
      desk.pool.push({
        slot,
        name: names.get(slot) ?? h.name,
        grade: h.grade,
        gradeName: CREW.grades[h.grade].name,
        background: pool.backgrounds[slot] ?? '',
        perks: perkLines(h.perks),
        ...levelOf(h),
        feeCents: hireCostCents(h.grade, port, p.saloonRep, now()),
        wageCents: CREW.grades[h.grade].wagePerHandCents,
      });
    }
    return desk;
  };

  /** The ledger's crew block: absent on a hull that takes no crew (plan 05 §28). */
  const crewLedger = (): LedgerCrew | undefined => {
    const p = ctx.state.player;
    const tier = hullTier();
    if (!canCrew(tier)) return undefined;
    const hands = handsOf(tier);
    if (!p.crew) return { hands, hired: false };
    const t = now();
    const status = crewStatus(p.crew, t);
    return {
      hands,
      hired: true,
      count: aboard(p.crew, tier).length,
      tips: aboard(p.crew, tier).flatMap((h) => {
        if (!h.tip) return [];
        const price = unitPrices(economy.defs, ctx.state.markets, h.tip.port, h.tip.good, t);
        const good = economy.defs.goods.get(h.tip.good)?.name;
        const where = portInfo(h.tip.port)?.name;
        if (!price || !good || !where) return [];
        return [`${h.name}: ${good} sells for ${formatCents(price.sellCents)} at ${where}.`];
      }),
      gradeName: CREW.grades[crewGrade(p.crew, tier)].name,
      wagePerDayCents: wagePerDayCents(p.crew, tier),
      owedCents: wagesOwedCents(p.crew, tier, t),
      provisionDays: Math.floor(rationDays(p.crew, p.stores, tier)),
      status:
        status.state === 'ok'
          ? { tone: 'ok', text: 'Content.' }
          : status.state === 'warn'
            ? {
                tone: 'warn',
                text: `${status.why === 'wages' ? 'Grumbling about wages' : 'Going hungry'}: they walk in ${Math.max(1, Math.ceil(status.leavesInDays))} day${Math.ceil(status.leavesInDays) <= 1 ? '' : 's'}.`,
              }
            : { tone: 'bad', text: 'About to walk off.' },
    };
  };

  const refresh = (): void => {
    if (openPort) opts.showPort(snapshot(openPort));
  };

  const open = (port: string): void => {
    if (!portInfo(port)) return;
    shop = undefined;
    // The journal gives way to the port screen: closed properly, since it may have let the
    // ship sail on (docking can finish behind it), where the port screen holds the world.
    if (journalOpen && !openPort) {
      journalOpen = false;
      opts.showJournal(undefined);
      opts.onOpen(false);
    }
    const wasOpen = !!openPort;
    if (openPort !== port) notices = [];
    openPort = port;
    if (economy.defs.markets.has(port)) note(port);
    if (opts.contracts) notices = [...notices, ...arrivalNotices(port)];
    if (!wasOpen && opts.crew) notices = [...notices, ...opts.crew.dock(port)];
    ctx.events.emit('PortVisited', { port });
    // The paper boy on the pier cries the edition you haven't read (piece H's shout).
    if (!wasOpen) opts.papers?.cry(port);
    refresh();
    if (!wasOpen) opts.onOpen(true);
  };
  /** The screen at a counter ashore: no arrival, no paper boy, only the one tab. */
  const openShop = (
    port: string,
    tab: PortTab,
    title: string,
    also?: readonly PortTab[],
    job?: string,
  ): string | undefined => {
    if (!portInfo(port) || openPort || journalOpen) return 'Not now';
    shop = { tab, title, also, job };
    const snap = snapshot(port);
    if (snap.tabs.length === 0) {
      shop = undefined;
      return 'Nobody here to deal with now';
    }
    notices = [];
    openPort = port;
    if (tab === 'market' && economy.defs.markets.has(port)) note(port);
    opts.showPort(snap);
    opts.onOpen(true);
    return undefined;
  };
  const close = (): void => {
    if (!openPort) return;
    openPort = undefined;
    shop = undefined;
    notices = [];
    opts.showPort(undefined);
    opts.onOpen(false);
  };

  const offDocked = ctx.events.on('ShipDocked', ({ shipId, berthId }) => {
    if (shipId !== 'ship.player') return;
    const pier = opts.berthPier(berthId);
    dockedPort = pier ? pierPort(pier) : undefined;
    if (!dockedPort) return;
    if (quietDock) {
      const told = quietDock;
      quietDock = undefined;
      told(dockedPort);
      return;
    }
    // The harbor master's men meet a wanted ship at the pier (piece E).
    const searched = opts.law?.dockCheck(dockedPort) ?? [];
    open(dockedPort);
    if (searched.length) {
      notices = [...searched, ...notices];
      refresh();
    }
    // A short scene on the pier may play (a sandbox event, Phase 9 piece A).
    opts.events?.docked(dockedPort);
  });
  const offCastOff = ctx.events.on('ShipCastOff', ({ shipId }) => {
    if (shipId === 'ship.player') dockedPort = undefined;
  });
  // A zone change takes the ship off the pier without a cast-off.
  const offZone = ctx.events.on('ZoneExited', () => (dockedPort = undefined));
  // A feud moved on (Hollister turns your fish away): the market's prices change under you.
  const offFeud = ctx.events.on('FeudChanged', () => refresh());

  /** Deliveries and handed-back cargo on arriving, in a line each. */
  const arrivalNotices = (port: string): string[] => {
    const c = opts.contracts;
    if (!c) return [];
    const a = c.arrive(port);
    const name = (good: string): string => cargoName(economy.defs, c.defs, good).toLowerCase();
    return [
      ...a.delivered.map(
        (d) =>
          `Delivered ${d.contract.qty} CU of ${name(d.contract.good)} for ${companyName(c.defs, d.contract.company)}: paid ${formatCents(d.payCents)}${d.depositCents ? ` and the ${formatCents(d.depositCents)} deposit back` : ''}${d.late ? ' (late: half pay)' : ''}.`,
      ),
      ...a.returned.map(
        (r) =>
          `Handed back ${name(r.good)} for ${companyName(c.defs, r.company)}: the contract failed.`,
      ),
    ];
  };

  const trade = (side: TradeSide, good: string, qty: number): string | undefined => {
    const port = openPort;
    if (!port) return 'The market is closed.';
    const restricted =
      side === 'buy'
        ? opts.law?.restricted(port, good)
        : opts.feuds?.sellTerms(port, good)?.refused;
    if (restricted) return restricted;
    const away = overTheIce(port);
    if (away && !away.carrier) {
      return side === 'buy'
        ? 'Nothing to carry it in: bring the hand sled across the ice.'
        : "Your cargo's aboard her, not here.";
    }
    const carrier = away?.carrier;
    const r =
      side === 'buy'
        ? economy.buy(port, good, qty, carrier)
        : economy.sell(port, good, qty, carrier);
    if (!r.ok) {
      if (carrier && r.reason === 'noRoom') return 'There is no room on the sled.';
      if (carrier && r.reason === 'noCargo') return "You haven't that much on the sled.";
      return TRADE_REFUSALS[r.reason];
    }
    note(port);
    refresh();
    return undefined;
  };

  /** Shipyard and chandlery work at the open port; the screen refreshes after it. */
  const yardWork = (
    work: (y: GameShipyard, port: string) => string | undefined,
  ): string | undefined => {
    const port = openPort;
    if (!port || !opts.shipyard) return 'The yard is closed.';
    const refused = work(opts.shipyard, port);
    if (!refused && economy.defs.markets.has(port)) note(port);
    refresh();
    return refused;
  };

  return {
    quietNextDock(onDocked) {
      quietDock = onDocked;
    },
    get dockedPort() {
      return dockedPort;
    },
    get openPort() {
      return openPort;
    },
    get journalOpen() {
      return journalOpen;
    },
    markDocked(berthId) {
      const pier = opts.berthPier(berthId);
      dockedPort = pier ? pierPort(pier) : undefined;
    },
    openDocked() {
      if (!dockedPort || hazards.state.mooring !== 'docked') return false;
      open(dockedPort);
      return true;
    },
    open,
    openShop,
    get openShopTab() {
      return shop?.tab;
    },
    close,
    openJournal() {
      if (journalOpen || openPort) return;
      journalOpen = true;
      const ledger = ledgerSnapshot(
        economy.defs,
        ctx.state.knowledge.prices,
        now(),
        contractSources(),
        ctx.state.contraband?.receivers,
        ctx.state.knowledge.rumors,
        { cargo: ctx.state.player.cargo, capacity: economy.capacity },
      );
      if (opts.law) ledger.law = opts.law.ledger();
      if (opts.jobs) ledger.winterWork = opts.jobs.ledger();
      if (opts.journal) ledger.journal = opts.journal();
      ledger.purseCents = ctx.state.player.purse;
      const crewBlock = crewLedger();
      if (crewBlock) ledger.crew = crewBlock;
      const stashed = stashedCash(ctx.state.hideouts);
      if (stashed) ledger.stashedCents = stashed;
      opts.showJournal(ledger);
      opts.onOpen(true);
    },
    closeJournal() {
      if (!journalOpen) return;
      journalOpen = false;
      opts.showJournal(undefined);
      opts.onOpen(false);
    },
    actions: {
      buy: (good, qty) => trade('buy', good, qty),
      sell: (good, qty) => trade('sell', good, qty),
      quote: (good, qty, side) =>
        openPort ? economy.quote(openPort, good, qty, side).totalCents : 0,
      offer(index) {
        const port = openPort;
        if (!port) return 'The market is closed.';
        // The hold's lots are aboard her, not at this end of the ice road.
        if (overTheIce(port)) return "Your cargo's aboard her, not here.";
        const r = economy.offer(port, index);
        if (r.ok && r.outcome === 'sold') note(port);
        refresh();
        return offerMessage(r, portInfo(port)?.name ?? port);
      },
      buyStores(item, qty) {
        const port = openPort;
        if (!port) return 'The chandlery is closed.';
        const r = buyStores(
          economy.defs,
          ctx.state.player,
          port,
          item,
          qty,
          fameTier(gameLaw(), ctx.state.fame.value),
        );
        if (!r.ok) return STORE_REFUSALS[r.reason];
        ctx.events.emit('StoresBought', {
          port,
          item: r.item,
          qty: r.qty,
          totalCents: r.totalCents,
        });
        refresh();
        return undefined;
      },
      buyRound() {
        const port = openPort;
        if (!port || !opts.rumors) return 'The saloon is closed.';
        const r = opts.rumors.buyRound(port);
        refresh();
        return r.ok ? undefined : r.reason;
      },
      hireHand(slot: number) {
        const port = openPort;
        const p = ctx.state.player;
        if (!port || !portInfo(port)?.services.includes('tavern')) return 'The saloon is closed.';
        const tier = hullTier();
        if (!canCrew(tier)) return 'Your hull sails without a crew.';
        const open = handsOf(tier) - aboard(p.crew, tier).length;
        if (open <= 0) return 'Every berth is filled. Pay a hand off first.';
        const pool = poolOf(crewSeed(), port, now());
        const hand = pool.hands[slot];
        if (!hand || !openSlots(pool, port, p.crewPool).includes(slot))
          return 'That hand has signed with someone else.';
        // Wages run from one date for the whole roster: settle them before a new hand joins.
        if (p.crew && wagesOwedCents(p.crew, tier, now()) > 0) {
          payWages(p.crew, tier, now(), p, ctx.state.hideouts);
          if (wagesOwedCents(p.crew, tier, now()) > 0)
            return 'Pay the wages you owe before signing more hands.';
        }
        const fee = hireCostCents(hand.grade, port, p.saloonRep, now());
        if (!spendCash(p, ctx.state.hideouts, fee)) return "You can't cover the signing fee.";
        // Hire under the name the desk showed.
        const shown = poolNames(
          pool,
          [slot],
          aboard(p.crew, tier).map((h) => h.name),
        ).get(slot);
        // A second dock rat tells of something new, not what a hand aboard already does.
        const tip = hand.tip
          ? freshTip(
              hand.tip,
              aboard(p.crew, tier).map((h) => h.tip),
              hand.id,
            )
          : undefined;
        p.crew = signOn(
          p.crew,
          [{ ...hand, name: shown ?? hand.name, ...(tip ? { tip } : {}) }],
          tier,
          now(),
          port,
        );
        p.crewPool ??= {};
        takeSlot(p.crewPool, port, pool.epoch, slot);
        opts.crew?.sync();
        refresh();
        return undefined;
      },
      payOffHand(id: string) {
        const p = ctx.state.player;
        if (!openPort) return 'The saloon is closed.';
        const crew = p.crew;
        if (!crew || !crew.hands.some((h) => h.id === id)) return 'No such hand aboard.';
        // Settle what they are owed first, so the rest of the roster isn't paid for their days.
        payWages(crew, hullTier(), now(), p, ctx.state.hideouts);
        crew.hands = crew.hands.filter((h) => h.id !== id);
        if (crew.hands.length === 0) p.crew = null;
        opts.crew?.sync();
        refresh();
        return undefined;
      },
      dismissCrew() {
        const p = ctx.state.player;
        if (!openPort) return 'The saloon is closed.';
        if (!p.crew) return 'You have no crew to pay off.';
        p.crew = null;
        opts.crew?.sync();
        refresh();
        return undefined;
      },
      acceptContract(offerId) {
        const port = openPort;
        if (!port || !opts.contracts) return 'The freight agent is closed.';
        const r = opts.contracts.accept(port, offerId);
        if (!r.ok) return ACCEPT_REFUSALS[r.reason];
        refresh();
        // The offer moves to In hand on the screen; that says it went through.
        return undefined;
      },
      abandonContract(contractId) {
        const port = openPort;
        if (!port || !opts.contracts) return 'The freight agent is closed.';
        const why = opts.contracts.abandon(contractId, port);
        if (why) return why === 'noAgent' ? 'There is no freight agent here.' : 'No such contract.';
        refresh();
        return 'Handed back. The deposit is theirs.';
      },
      stealContract(contractId) {
        const port = openPort;
        if (!port || !opts.contracts) return 'The market is closed.';
        const why = opts.contracts.steal(contractId, port);
        if (why) return STEAL_REFUSALS[why];
        note(port);
        refresh();
        return undefined;
      },
      buyHull(classId, name) {
        return yardWork((y, port) => y.buyHull(port, classId, name));
      },
      paint(option) {
        return yardWork((y, port) => y.paint(port, option));
      },
      rename(name) {
        return yardWork((y, port) => y.rename(port, name));
      },
      fit(upgrade, place) {
        if (place === 'backRoom' && !(openPort && opts.backRoom?.isOpen(openPort)))
          return 'The back room is shut.';
        return yardWork((y, port) => y.install(port, upgrade, place));
      },
      unfit(upgrade, place) {
        if (place === 'backRoom' && !(openPort && opts.backRoom?.isOpen(openPort)))
          return 'The back room is shut.';
        return yardWork((y, port) => y.remove(port, upgrade, place));
      },
      buyGun(gunId) {
        const port = openPort;
        if (!port || !opts.backRoom) return 'There is no shipwright here.';
        const r = opts.backRoom.buyGun(port, gunId);
        refresh();
        return r;
      },
      fence(index, qty) {
        const port = openPort;
        if (!port || !opts.backRoom) return 'There is no back room here.';
        const r = opts.backRoom.sell(port, index, qty);
        refresh();
        return r;
      },
      repair(place) {
        return yardWork((y, port) => y.repair(port, place));
      },
      pokerDeal(stake) {
        const port = openPort;
        if (!port || !opts.poker) return 'Nobody is playing.';
        const r = opts.poker.deal(port, stake);
        refresh();
        return r;
      },
      pokerBet(action) {
        const port = openPort;
        if (!port || !opts.poker) return 'Nobody is playing.';
        const r = opts.poker.bet(port, action);
        refresh();
        return r;
      },
      pokerDraw(discards, palm) {
        const port = openPort;
        if (!port || !opts.poker) return 'Nobody is playing.';
        const r = opts.poker.draw(port, discards, palm);
        refresh();
        return r;
      },
      pokerCaught(how) {
        const port = openPort;
        if (!port || !opts.poker) return 'Nobody is playing.';
        const r = opts.poker.caught(port, how);
        economy.syncLoad();
        refresh();
        return r;
      },
      payHarbor(kind) {
        const port = openPort;
        if (!port || !opts.law) return 'The harbor master is out.';
        const r = opts.law.pay(port, kind);
        refresh();
        return r;
      },
      layUp(retainer?: boolean) {
        const port = openPort;
        if (!port || !opts.winter) return 'The harbor master is out.';
        const r = opts.winter.layUp(port, retainer);
        refresh();
        return r;
      },
      workWinter() {
        const port = openPort;
        if (!port || !opts.winter || !opts.jobs) return 'The harbor master is out.';
        const worked = opts.jobs.workWinter(port);
        const r = opts.winter.layUp(port);
        refresh();
        return [worked, r].filter(Boolean).join(' ');
      },
      readLetter(key) {
        opts.events?.readLetter(key);
        refresh();
      },
      answerLetter(key, choice) {
        if (!opts.events) return 'The harbor master is out.';
        const r = opts.events.answer(key, choice);
        refresh();
        return r;
      },
      buyPaper(paper) {
        const port = openPort;
        if (!port || !opts.papers) return 'The paper boy has gone.';
        const r = opts.papers.buy(port, paper);
        refresh();
        return r;
      },
      close,
      castOff() {
        // At a counter ashore F only leaves it: the ship isn't under your feet.
        const walkedIn = !!shop;
        close();
        if (walkedIn) return;
        opts.castOff();
      },
      workShift(job, entries) {
        const port = openPort;
        if (!port || !opts.jobs) return 'The warehouse is shut.';
        const r = opts.jobs.work(port, job, entries, { counter: !!shop });
        // The day went by behind the screen: arrival notices belong to the arrival.
        notices = [];
        if (economy.defs.markets.has(port)) note(port);
        refresh();
        return r;
      },
      makeGood(job) {
        const port = openPort;
        if (!port || !opts.jobs) return 'The warehouse is shut.';
        const r = opts.jobs.makeGood(port, job);
        refresh();
        return r;
      },
      fetchLost(index) {
        const port = openPort;
        if (!port || !opts.jobs) return 'The warehouse is shut.';
        const r = opts.jobs.fetchLost(port, index);
        refresh();
        return r;
      },
      skipCarry(job) {
        const port = openPort;
        if (!port || !opts.jobs) return 'The warehouse is shut.';
        const r = opts.jobs.skipCarry(job);
        notices = [];
        if (economy.defs.markets.has(port)) note(port);
        refresh();
        return r;
      },
      waitForShift() {
        const port = openPort;
        if (!port || !opts.jobs) return 'The warehouse is shut.';
        const r = opts.jobs.waitForShift(port);
        notices = [];
        if (economy.defs.markets.has(port)) note(port);
        refresh();
        return r;
      },
      wait(until) {
        const port = openPort;
        if (!port || !opts.wait) return "You can't wait here.";
        const refused = opts.wait.lie(until);
        if (refused) return refused;
        // The clock ran on behind the screen: the market has moved and the board changed.
        // Arrival notices belong to the arrival, so they go.
        notices = [];
        if (economy.defs.markets.has(port)) note(port);
        refresh();
        return opts.wait.lastText();
      },
    },
    dispose() {
      offDocked();
      offCastOff();
      offZone();
      offFeud();
    },
  };
}
