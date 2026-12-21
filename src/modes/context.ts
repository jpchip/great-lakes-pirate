import type { EventBus } from '../core/events';
import type { InputMapper } from '../core/input';
import type { Rng } from '../core/rng';
import type { ContactKind } from '../sim/chart/traffic';
import type { PriceShockEvent } from '../sim/economy/market';
import type { CargoDelivered } from '../sim/traffic/cargo';
import type { HailNews } from '../sim/traffic/news';
import type { TradeCompletedEvent } from '../sim/economy/trade';
import type { HotGoodsDetectedEvent } from '../sim/economy/contraband';
import type {
  ContractAcceptedEvent,
  ContractCompletedEvent,
  ContractFailedEvent,
  ContractStolenEvent,
} from '../sim/economy/contracts';
import type { LieUntil } from '../sim/hideouts/lie-at-anchor';
import type { SmugglerDealtEvent } from '../sim/economy/smuggler';
import type { FenceDealtEvent } from '../sim/economy/fence';
import type { GunBoughtEvent } from '../sim/shipyard/guns';
import type { LawEventOf } from '../sim/law/law';
import type { CosmeticEvent } from '../sim/shipyard/cosmetics';
import type { ShipPurchasedEvent, ShipRepairedEvent, UpgradeEvent } from '../sim/shipyard/shipyard';
import type { GameWorld } from '../gameplay/ecs';
import type { LocalWeather } from '../sim/weather/local-weather';
import type { ZoneTerrain } from '../sim/terrain/zone-terrain';
import type { Sea } from '../sim/weather/waves';
import type { Rumor, WorldState } from '../sim/world-state';
import type { Witness } from '../sim/law/witness';
import type { Chart } from '../core/coords';
import type { DamagePool } from '../../data/schemas/combat';
import type { HitLocation } from '../sim/combat/hull';
import type { RunEndCause } from '../sim/run/run-end';
import type { PokerBeat } from '../sim/poker/table';
import type { SuspicionWord } from '../../data/schemas/jobs';

/** Events shared across layers. Each system plan adds its own (plan 01 §3.5). */
export interface GameEvents {
  /** A strategic world tick ran (every 10 game minutes). */
  WorldTick: { gameSeconds: number };
  DayChanged: { day: number };
  /** A hideout site claimed by building on it or by its lease (Phase 9 piece W). */
  SiteClaimed: { site: string; hideout: string; how: 'built' | 'leased' | 'squatted' };
  /** A squat on an owned site noticed (piece W): its region heated. */
  SquatNoticed: { site: string; region: string };
  /** Chart travel (plan 03 §9). */
  VoyageStarted: { legs: number; lengthM: number; destinationZoneId: string | undefined };
  VoyageArrived: { zoneId: string | undefined };
  /** `kind` and `hostile` from the contact, for the encounter stingers (plan 15 §6.1). */
  EncounterSpotted: { contactId: string; forced: boolean; kind: ContactKind; hostile: boolean };
  EncounterEngaged: { contactId: string; forced: boolean };
  EncounterAvoided: { contactId: string; escaped: boolean };
  /** Open-water arenas (plan 03 §6.3, Phase 3 piece G). */
  ArenaEntered: { contactId: string; kind: string; ships: number };
  ArenaExited: { contactId: string; result: 'left' | 'resolved' | 'caught'; elapsedS: number };
  /** Zones (plan 03 §9): the player left one or arrived in one (Phase 3 piece A). */
  ZoneExited: { zoneId: string };
  ZoneEntered: { zoneId: string; from: 'saved' | 'spawn' | 'entry' | 'dev' };
  /** Sailing (plan 02 §4): the bow or the stern crossed the wind. */
  ShipTacked: { shipId: string | undefined };
  ShipJibed: { shipId: string | undefined; uncontrolled: boolean };
  /** Hazards (plan 02 §6): touching bottom, hitting rock or a pier, knockdown, sinking. */
  ShipGrounded: { shipId: string | undefined; speedKn: number; damage: number; hard: boolean };
  ShipRefloated: { shipId: string | undefined };
  /**
   * A passing ship put on a wrecking mark's shoal by a false or doused light (Phase 9 piece
   * I; raised for piece J's sounds): where she struck in the Apostles zone's meters, and
   * whether she broke up.
   */
  ShipStranded: {
    shipId: string;
    name: string;
    mark: string;
    zoneId: string;
    x: number;
    z: number;
    broken: boolean;
  };
  ShipStruck: {
    shipId: string | undefined;
    what: 'rock' | 'pier';
    speedKn: number;
    damage: number;
  };
  ShipKnockedDown: { shipId: string | undefined; riggingDamage: number; hullDamage: number };
  ShipFoundering: { shipId: string | undefined };
  /** Mooring (plan 02 §7). */
  AnchorDropped: { shipId: string | undefined };
  AnchorWeighed: { shipId: string | undefined };
  AnchorDragging: { shipId: string | undefined; dragging: boolean };
  AnchorRefused: { shipId: string | undefined; reason: 'tooDeep' | 'moored' };
  ShipDocked: { shipId: string | undefined; berthId: string };
  ShipCastOff: { shipId: string | undefined; berthId: string };
  DockRefused: {
    shipId: string | undefined;
    reason: 'noBerth' | 'tooFast' | 'anchored' | 'aground';
  };
  /** The economy (plan 05 §11): a trade at a port's market, and a market event. */
  TradeCompleted: TradeCompletedEvent;
  PriceShock: PriceShockEvent;
  /**
   * The traffic (plan 05 §8.1, Phase 4 piece D): a ship's arrival or departure moved a
   * port's stock; the player looked a ship over; a hail brought news (prices and a rumor
   * for the ledger, pieces B and K).
   */
  CargoDelivered: CargoDelivered;
  ShipLookedOver: { shipId: string };
  ShipHailed: { shipId: string; news: HailNews };
  /** Ports (plan 05 §7, Phase 4 piece B): the port screen opened, and the chandlery. */
  PortVisited: { port: string };
  StoresBought: { port: string; item: string; qty: number; totalCents: number };
  /**
   * Rumors (plan 05 §9, Phase 4 piece K): a round bought in a saloon brought talk, or a
   * hailed ship's tip went in the ledger. `costCents` is what the round cost (0 on the
   * house or at sea).
   */
  RumorHeard: { rumor: Rumor; costCents: number };
  /**
   * Contraband (plan 05 §6, Phase 4 piece H): a merchant found out a hot or contraband lot
   * and refused or confiscated it (Phase 5 turns it into Wanted); a contraband lot sold on
   * the quiet; a deal with the island smuggler; where she lies became known.
   */
  HotGoodsDetected: HotGoodsDetectedEvent;
  ContrabandSold: { port: string; good: string; qty: number; totalCents: number };
  SmugglerDealt: SmugglerDealtEvent;
  SmugglerLearned: { anchorage: string; source: string };
  /** A lot sold to a port fence in his back room (Phase 6 piece E). */
  FenceDealt: FenceDealtEvent;
  /**
   * Hunting and trapping (plan 11 §14; Phase 9 piece V): an animal killed on an island (no
   * crime), a trap set at a trapline spot, and one emptied (`pelts` taken, 0 or 1).
   */
  AnimalKilled: { species: string; island: string };
  /**
   * An animal's call or move you can hear (piece Y): a warning (`wary`, `threaten`, `attack`,
   * `flee`) or a deer bolting. `at` is where it is, zone meters.
   */
  AnimalCue: {
    species: string;
    island: string;
    state: 'wary' | 'threaten' | 'attack' | 'flee' | 'bolt';
    at: { x: number; z: number };
  };
  /**
   * Old Grigg's cue (the full-moon cove): the hum under the boat, his surfacing, what the
   * answers sound like, and his going (`sink`, `sigh`) once the dialog is closed. `at` is the cove's middle, zone meters.
   */
  GriggCue: {
    cue: 'hum' | 'surface' | 'nip' | 'kiss' | 'sigh' | 'sink';
    at: { x: number; z: number };
  };
  TrapPlaced: { spot: string; island: string };
  TrapCollected: { spot: string; island: string; pelts: number };
  /** A gun mounted by the shady shipwright (Phase 6 piece E). */
  GunBought: GunBoughtEvent;
  /**
   * Poker night (plan 12 §5.3; Phase 9 piece C): a hand played out at a saloon's card table,
   * your net cash on it, and a side stake's winner (`you`, `him`, `split`) with its marker's
   * kind and what changed hands; and a palmed card seen, settled by a licking or a swing.
   */
  PokerPlayed: {
    port: string;
    netCents: number;
    side: 'you' | 'him' | 'split' | undefined;
    marker: 'cargo' | 'contract' | 'map' | 'cash' | undefined;
    stake: string | undefined;
    wonCargo: boolean;
    cheated: boolean;
  };
  PokerCheatCaught: { port: string; how: 'licking' | 'swing' };
  /**
   * Winter warehouse jobs (plan 18 §11; piece B): a shift worked (pay in cents, whether it
   * was honest, a perfect sheet, the teamster's errors caught, crates carried), and what
   * the work taught you of the job.
   */
  ShiftWorked: {
    job: string;
    port: string;
    day: number;
    payCents: number;
    honest: boolean;
    perfect: boolean;
    caught: number;
    carried: number;
    /** Worked the winter through in one go (plan 18 section 4): `weeks` of it. */
    batch?: boolean;
    weeks?: number;
    /** The foreman set the carry stage on foot, so the day runs on (the shift just began). */
    carry?: boolean;
  };
  /** The carry stage ended (plan 18 §5.2): the crates stacked and how it ended. */
  ShiftCarryEnded: {
    job: string;
    port: string;
    crates: number;
    payCents: number;
    outcome: 'stacked' | 'slipped' | 'seen' | 'abandoned';
  };
  JobLearned: { job: string; port: string; what: 'rounds' | 'stock' };
  /** The foreman's word changed (plan 18 §7.1): the suspicion words it moved between. */
  ForemanSuspicion: {
    job: string;
    port: string;
    from: number;
    to: number;
    was: SuspicionWord;
    word: SuspicionWord;
    cause: 'shift' | 'crime' | 'springCount' | 'madeGood';
  };
  /** Let go from a job (plan 18 §7.4): barred for the run. */
  HandLetGo: { job: string; port: string; company?: string | undefined; caught: boolean };
  /** A crate you put by, fetched from the warehouse (plan 18 §7.3). */
  LostCrateFetched: {
    job: string;
    port: string;
    good: string;
    qty: number;
    owner?: string | undefined;
  };
  /** What was done at the table since your last move, in order (piece J's sounds). */
  PokerBeats: { port: string; beats: readonly PokerBeat[] };
  /**
   * Freight contracts (plan 05 §5.2, §11; Phase 4 piece F): taken at a freight agent,
   * delivered at the destination, failed (expired or handed back), or stolen by selling
   * the cargo, which Phase 5 turns into Wanted.
   */
  ContractAccepted: ContractAcceptedEvent;
  ContractCompleted: ContractCompletedEvent;
  ContractFailed: ContractFailedEvent;
  ContractStolen: ContractStolenEvent;
  /**
   * Hideouts (plan 09 §12, Phase 4 piece E): goods or cash moved between the ship and a
   * hideout's storage. `in` is from the ship into the stash; a cargo move sets `good` and
   * `qty`, a cash move `cents`.
   */
  StorageChanged: {
    hideout: string;
    direction: 'in' | 'out';
    good?: string;
    qty?: number;
    cents?: number;
  };
  /**
   * Something made at a hideout's station (plan 09 §12 `ItemCrafted`; Phase 8 piece E):
   * an active station's batches, or a still loaded (its goods come with
   * `ProductionCompleted`).
   */
  ItemCrafted: {
    hideout: string;
    recipe: string;
    /** The station it was made at, and the game seconds the work took (0: the still loaded). */
    station?: string;
    seconds?: number;
    batches: number;
    goods: Record<string, number>;
    things: Record<string, number>;
  };
  /** A passive station's batch ran off into the hideout's storage (plan 09 §7.3). */
  ProductionCompleted: {
    hideout: string;
    station: string;
    recipe: string;
    goods: Record<string, number>;
  };
  /** The captain let the clock run on at anchor or alongside (piece E). */
  LayAtAnchor: { until: LieUntil; seconds: number };
  /**
   * Hideout life (plan 09 §3, §8, §12; Phase 8 piece F): the captain slept in a bunk at a
   * hideout, laying low in its region; a hideout was seen by a passing ship or a pursuer
   * who watched you reach it; a load of salvage was carried into a hideout's stores or the
   * hold; a pursuit ended at a hideout's anchorage.
   */
  SleptAtHideout: { hideout: string; region: string; seconds: number };
  HideoutSpotted: { hideout: string; by: string };
  SalvageTaken: { hideout: string; good: string; qty: number; to: 'stores' | 'hold' };
  PursuitEndedAtHideout: { hideout: string; by: string };
  /**
   * The shipyard (plan 10 §11, Phase 4 piece G): a new hull bought with the old one traded
   * in, an upgrade fitted or taken out, and repairs at a yard, a chandlery or with a kit.
   */
  ShipPurchased: ShipPurchasedEvent;
  UpgradeInstalled: UpgradeEvent;
  UpgradeRemoved: UpgradeEvent;
  ShipRepaired: ShipRepairedEvent;
  /** Paint, canvas, a pennant or a new name (plan 10 §7; Phase 10): cosmetic only. */
  CosmeticChanged: CosmeticEvent;
  /**
   * The law (plan 06 §2.1, §10; Phase 5 piece A): a crime committed (witnessed or not), a
   * witness setting off with a report, the report landing (heat or alertness) or stopped
   * on the way, a region's tier changing, the news of a crime spreading heat to the
   * neighbors, Fame moving, and a new hull shedding the old ship's record.
   */
  CrimeCommitted: Omit<LawEventOf<'CrimeCommitted'>, 'type'>;
  Witnessed: Omit<LawEventOf<'Witnessed'>, 'type'>;
  ReportFiled: Omit<LawEventOf<'ReportFiled'>, 'type'>;
  ReportIntercepted: Omit<LawEventOf<'ReportIntercepted'>, 'type'>;
  WantedTierChanged: Omit<LawEventOf<'WantedTierChanged'>, 'type'>;
  HeatSpread: Omit<LawEventOf<'HeatSpread'>, 'type'>;
  FameChanged: Omit<LawEventOf<'FameChanged'>, 'type'>;
  ProfileChanged: Omit<LawEventOf<'ProfileChanged'>, 'type'>;
  /** A company's grudge moved (Phase 6 piece F): one of its ships was robbed, fired on or sunk. */
  GrudgeChanged: Omit<LawEventOf<'GrudgeChanged'>, 'type'>;
  /**
   * Detection at sea (plan 06 §7.1, Phase 5 piece B): a watcher spotted the player's ship,
   * matched her profile, or lost her again; the lantern lit, doused, or burned out of oil.
   */
  PlayerSpotted: { witness: Witness };
  PlayerIdentified: { witness: Witness };
  PlayerLostSight: { witnessId: string };
  LanternChanged: { lit: boolean; reason: 'toggled' | 'outOfOil' };
  /**
   * Port law (plan 06 §3.3, §5.2; Phase 5 piece E): a fine or a bribe paid to a harbor
   * master, and his men's search of the hold on docking at tier 2+ (what they took).
   */
  /** A hired crew walked off for want of wages or food (plan 05 §28.3), from the port it was hired at. */
  CrewWalkedOff: { port: string; region: string; why: 'wages' | 'hunger' };
  HarborMasterPaid: {
    port: string;
    region: string;
    kind: 'fine' | 'bribe';
    cents: number;
    heatFrom: number;
    heatTo: number;
  };
  /**
   * The law at sea (plan 06 §5.1, §8.1; Phase 5 piece C). `PursuitChanged` is the chart
   * lock: a law ship is after the player and her lookout has her (true), or no longer
   * (false, whether she lost you, gave up, let you go or took you). The cutter hails, fires
   * a warning shot or a round at the rigging, searches the hold, and takes the player:
   * `PlayerCaptured` comes before the arena ends with 'caught', and piece D's jail takes
   * it from there. `at` is the world chart frame (the save's).
   */
  PursuitChanged: { pursued: boolean; by: string };
  CutterHailed: { by: string; intent: 'inspect' | 'pursue'; arrest: boolean };
  /**
   * `at` is where the round fell, zone meters: the column of water across the bow or close
   * aboard, or the player's ship on a hit (piece H places the splash or the torn rigging
   * there). The tug's rifles leave it out.
   */
  CutterFired: {
    by: string;
    kind: 'warning' | 'rigging';
    hit: boolean;
    at?: { x: number; z: number };
    /**
     * Phase 6 piece F: her bow gun fires real rounds (piece A's `WeaponFired` and
     * `ShotLanded` follow), so `hit` is false and the strike is a `ShipHit`. Chain at the
     * rigging, or round shot at the hull once you've fired on her.
     */
    aim?: 'rigging' | 'hull';
  };
  /**
   * A search of the hold. In port (piece E) the harbor master's men search on docking;
   * at sea (piece C) the cutter or the tug searches while alongside. `found` at sea names
   * the kind of goods; in port it doesn't.
   */
  HoldSearched:
    | {
        port: string;
        region: string;
        tier: number;
        found: { good: string; qty: number }[];
      }
    | {
        by: string;
        region: string;
        found: { good: string; qty: number; kind: 'hot' | 'contraband' }[];
      };
  PlayerCaptured: {
    /** On foot (Phase 7 piece D), a guard's npc type stands in: `npc.constable` and so on. */
    by: 'law.morrill' | 'law.chartered_tug' | 'npc.watchman' | 'npc.constable' | 'npc.marshal';
    region: string;
    how: 'surrender' | 'boarded' | 'subdued';
    at: Chart;
    /** On foot: what the guard made of your conduct (`ConductReason`), when you were taken. */
    conduct?: string;
    /**
     * On foot: the gravest crime the watch had on you tonight (`crime.killing`), which is
     * what you're held for, whatever you were caught doing at the time.
     */
    charge?: string;
  };
  /** A fine paid out of the purse for a minor arrest on foot (nothing else taken). */
  Fined: { region: string; cents: number; by: string; conduct: string };
  /**
   * Jail and the run's end (plan 06 §10, plan 12 §10; piece D): taken to the lockup (or
   * the gallows), bail sent for, let out, and the run over.
   */
  Jailed: { region: string; port: string; tier: number; sentenceWeeks: number; execution: boolean };
  BailSent: { hideout: string; cents: number };
  Released: { how: 'served' | 'bail'; region: string; weeks: number; port: string };
  /**
   * The jailbreak (plan 08 §9; Phase 7 piece G): begun from the cell, made (aboard your
   * ship and away), or lost (recaptured, or dawn found you out of your cell).
   */
  JailbreakStarted: { port: string; execution: boolean };
  JailbreakSucceeded: { port: string; region: string; execution: boolean };
  JailbreakFailed: { port: string; execution: boolean; weeks: number };
  RunEnded: { cause: RunEndCause };
  /**
   * Your nickname (plan 12 §10 `NicknameCoined/Changed`; Phase 9 piece B): the papers coined
   * one (`from` absent), or changed it by your record or your letter to the editor.
   */
  NicknameChanged: { from: string | undefined; to: string; reroll: boolean };
  /** A voluntary ending offered by letter (Phase 9 piece B). */
  EndingOffered: { kind: 'retire' | 'lawman' };
  /** Thin ice under you moved a stage (Phase 9 piece M): a crack, a groan, or through. */
  IceGave: { stage: 'cracking' | 'groaning' | 'broken' };
  /** Your warmth fell into a worse stage on foot (plan 11 §14 `WarmthCritical`; piece M). */
  WarmthCritical: { stage: 'chilled' | 'cold' | 'freezing' | 'frozen' };
  /** Through the ice, the haul out: up onto the ice, or the edge broke away (piece N's sounds). */
  IceClimbed: { result: 'out' | 'slipped' };
  /** The hand sled handled on the ice (piece M; raised for piece N's sounds). */
  SledHandled: {
    act: 'down' | 'loaded' | 'unloaded' | 'stowed' | 'sold' | 'hitched' | 'dropped';
  };
  /**
   * Abandon ship (Phase 6 piece F, plan 07 §14.6 decision 2): your ship foundered and you
   * took to the boat. She went down with her cargo and her guns.
   */
  ShipAbandoned: {
    classId: string;
    region: string;
    cargo: { good: string; qty: number }[];
    guns: string[];
  };
  /**
   * The papers (plan 12 §6; Phase 5 piece F): a paper's day's edition went to press (its
   * lead headline, and whether any of it is about you), you bought one at a port, and the
   * paper boy on the pier crying the latest edition you haven't read as the port screen
   * opens (piece H's shout).
   */
  NewspaperPrinted: {
    paper: string;
    name: string;
    day: number;
    headline: string;
    aboutYou: boolean;
  };
  NewspaperBought: { port: string; paper: string; cents: number };
  /**
   * The year turning (Phase 9 piece K): a port's harbor frozen in (freeze-up) and open again
   * (ice-out); the first boat of the season into Duluth, `you` when it was yours; a ship
   * stopped at the edge of ice too thick for her, and ice grinding at her hull.
   */
  HarborFrozen: { port: string };
  /** A chart voyage stopped short of its course (piece K: ice closed the way). */
  VoyageStopped: { reason: 'ice' };
  HarborOpened: { port: string };
  /** The Bayfield–La Pointe ice road marked and open (piece M), at its near port. */
  IceRoadOpened: { port: string };
  /** The ice road closed: the channel ice gone rotten or thin under it. */
  IceRoadClosed: { port: string };
  /** The ice road walked on foot from one end to the other: the port you came to. */
  IceRoadCrossed: { from: string; to: string };
  FirstBoatIn: { port: string; you: boolean; ship: string };
  IceStopped: { shipId: string | undefined; thicknessCm: number };
  IceGrinding: { shipId: string | undefined; damage: number };
  /**
   * A feat the papers print (Phase 8 piece H raises it from the papers for Ambitions): an
   * escape from a law ship that gave chase (`by`), a record run, making port through a gale
   * with the storm signal up, or the first boat in after the ice.
   */
  FeatAccomplished: {
    kind: 'escape' | 'recordRun' | 'galeRun' | 'firstBoat' | 'moonCussing';
    region: string;
    port?: string;
    by?: string;
  };
  /**
   * Ambitions (plan 12 §4.1; Phase 8 piece H): one pinned or unpinned in the journal, and
   * one done (its reward paid: cash to the purse and Fame) with the papers to hear of it.
   */
  AmbitionPinned: { id: string; pinned: boolean };
  AmbitionCompleted: { id: string; category: string; cents: number; fame: number };
  /**
   * Sandbox events (plan 12 §10; Phase 9 piece A): one fired at a place, one resolved by a
   * choice (a letter answered, a chart meeting or a scene), and a letter left waiting at
   * the harbor masters'.
   */
  EventTriggered: {
    id: string;
    key: string;
    port?: string | undefined;
    region?: string | undefined;
  };
  EventResolved: { id: string; key: string; choice: string | undefined };
  /** An event's scene was put away (after its answer, or unanswered), with the choice taken. */
  EventSceneClosed: { id: string; key: string; choice: string | undefined };
  LetterReceived: { key: string; event: string };
  /** A letter at the harbor master's opened for the first time, and one answered (piece J). */
  LetterRead: { key: string };
  LetterAnswered: { key: string; choice: string };
  /**
   * A copycat rival's stinger (Phase 9 piece J, for piece E to raise): a rival heard of in
   * the papers or the saloon (`news`), sighted on the water (`sighted`), met at a parley
   * (`parley`) or beaten (`beaten`). The audio plays the rival's stinger; nothing else
   * listens yet.
   */
  RivalStinger: { rival: string; why: 'news' | 'sighted' | 'parley' | 'beaten' };
  /** Copycat rivals (plan 12 §10; Phase 9 piece E). */
  RivalEmerged: { id: string; name: string; region: string; personality: string };
  RivalRaided: { id: string; method: string; crimes: string[]; victim?: string; pinned: boolean };
  ParleyOffered: { id: string; kind: 'truce' | 'split'; port: string };
  ParleyChanged: { id: string; stage: string };
  RivalDefeated: { id: string; how: 'taken' | 'sunk' };
  RivalLeft: { id: string; how: 'caught' | 'lost' | 'retired' };
  /**
   * A feud moved on (plan 12 §5.2; Phase 9 piece D): a beat fired its event and the feud is
   * at `stage` now; `gives` names the method that made the company give.
   */
  FeudChanged: {
    feud: string;
    beat: 'undercut' | 'refuses' | 'reward' | 'terms' | 'gives' | 'yielded';
    stage: string;
    method?: 'sheds' | 'tugs' | 'trade' | undefined;
  };
  /**
   * A schooner built at a hideout's slipway and launched (Phase 8 piece G raises it; the
   * builder Ambition counts it).
   */
  /** `seconds`: the game seconds she took on the ways. */
  ShipLaunched: { from: 'slipway'; hideout: string; classId: string; seconds?: number };
  PaperCried: { port: string; paper: string; headline: string; aboutYou: boolean };
  /**
   * Targets and their will (plan 07 §5, §8.2; Phase 6 piece C). `TargetStateChanged` is
   * every turn of a target's captain (`sim/targets/morale` phases) with the meter and why;
   * `MoraleBroken` is her striking her colors (heaved to under a white flag: piece D's
   * boarding confirms the surrender); `ShipFled` is a runner that got clear. `TowCut` is
   * a hawser parted by a shot; `ShipsCollided` two hulls meeting (a shove, no damage).
   * `shipId` is the entity id (a consort's ends `.consort_N`).
   */
  TargetStateChanged: { shipId: string; from: string; to: string; morale: number; why: string };
  MoraleBroken: { shipId: string; classId: string; morale: number; why: string };
  ShipFled: { shipId: string; classId: string };
  TowCut: { leaderId: string; consortId: string };
  ShipsCollided: { a: string; b: string; speedKn: number };
  /**
   * Combat (plan 07 §10; Phase 6 piece A). A gun or a broadside fired (`rounds` balls, from
   * `at`, zone meters, laid on `bearing`, radians from north); each ball falling in the sea
   * or striking a ship; the damage a hit did to one of her pools; the hands killed and
   * wounded aboard her (every death is the law's, piece F); a steamer's boiler bursting;
   * and an NPC ship going under after she foundered (`ShipFoundering` comes first).
   * `by` is who fired: `ship.player` or the ship's entity id.
   */
  WeaponFired: {
    by: string;
    weapon: string;
    ammo: string;
    mount: string;
    rounds: number;
    warning: boolean;
    at: { x: number; z: number };
    /** The muzzle's height, meters (the smoke's start). */
    y?: number;
    bearing: number;
  };
  ShotLanded: {
    by: string;
    ammo: string;
    on: 'water' | 'ship';
    shipId?: string;
    at: { x: number; y: number; z: number };
  };
  ShipHit: {
    shipId: string;
    by: string;
    weapon: string;
    ammo: string;
    location: HitLocation;
    pool: DamagePool;
    damage: number;
    at: { x: number; y: number; z: number };
  };
  CrewCasualties: {
    shipId: string;
    by: string;
    killed: number;
    wounded: number;
    /** Phase 6 piece D adds a boarding fight, the boat set adrift, and sunk with her. */
    cause: 'shot' | 'boiler' | 'boarding' | 'adrift' | 'sunk';
    /** True when anyone died: the lethal flag for the law and the log (plan 07 §4.3). */
    lethal: boolean;
  };
  BoilerExploded: { shipId: string; by: string; killed: number; at: { x: number; z: number } };
  ShipSunk: {
    shipId: string;
    classId: string;
    by: string;
    /** Hands still aboard when she went (the rest had been killed). */
    crewAboard: number;
    at: { x: number; z: number };
  };
  /**
   * Boarding, looting and the aftermath (plan 07 §6, §7; Phase 6 piece D). `ShipSurrendered`
   * is a surrender confirmed aboard (she had struck, was intimidated, or was fought for);
   * `BoardingAttempted` an option tried with its odds; a fight won or lost; what was taken
   * (`goods` hot with `owner`'s marks); and what was done with her and her crew, with
   * when they can tell the law (`reportInS`, game seconds; undefined: nobody will).
   */
  /** F alongside: the grapple thrown and her hull brought alongside (Phase 6 piece G's cue). */
  ShipGrappled: { shipId: string; struck: boolean };
  ShipSurrendered: { shipId: string; classId: string; how: 'struck' | 'intimidated' | 'fought' };
  BoardingAttempted: {
    shipId: string;
    option: 'intimidate' | 'fight';
    chance: number;
    deathChance: number;
  };
  BoardingSucceeded: { shipId: string; option: 'confirm' | 'intimidate' | 'fight' };
  BoardingRepelled: { shipId: string; hullDamage: number; killed: boolean };
  ShipLooted: {
    shipId: string;
    owner: string | undefined;
    region: string;
    goods: { good: string; qty: number }[];
    cashCents: number;
    valueCents: number;
    minutes: number;
    quick: boolean;
  };
  CrewSetAdrift: { shipId: string; crew: number; killed: number; deathChance: number };
  ShipScuttled: { shipId: string; withCrew: boolean };
  AftermathChosen: {
    shipId: string;
    owner: string | undefined;
    choice: 'letGo' | 'disable' | 'adrift' | 'sinkWithCrew';
    killed: number;
    survivors: number;
    reportInS: number | undefined;
  };
  /**
   * Discovery (plan 11 §14; Phase 9 piece O): a place, site or wreck went on the chart
   * (`how`: sight, spyglass, foot, visit, survey, logbook, yours); a natural wonder was
   * seen first-hand; a lead was opened or got a clue; a curio was found.
   */
  PoiDiscovered: { id: string; kind: string; how: string };
  WonderSeen: { id: string };
  LeadUpdated: { id: string; opened: boolean };
  CurioFound: { id: string };
  /** Gear found whole was fitted to the ship (a find's `rewards.part`). */
  RewardFitted: { upgrade: string };
  /**
   * Clues and legends (plan 11 §7–8, §14; Phase 9 piece T): a clue found for a lead (a
   * legend's or a seeded cache's), a lead made a map at a cartography table, the ground
   * dug at a spot (found or not), and a legend run down (`lead`: the copycat's stash lead
   * for a hoard).
   */
  ClueFound: { clue: string; lead: string };
  MapDrawn: { lead: string };
  Dug: { lead: string; found: boolean };
  LegendCompleted: { id: string; lead: string; cents: number };
  /**
   * Salvage (plan 11 §6.2; Phase 9 piece U): the grapple went down on a wreck and came up
   * (`kind`: nothing, cargo with `qty` sound and `spoiled` CU of `good`, her papers, a curio).
   * The line goes down at `GrappleCast` (the sound of it, piece Y).
   */
  GrappleCast: { wreck: string };
  /**
   * The diving suit (Phase 10): down the shot line to a deep wreck, and up again (`finds`:
   * how many trips brought something; an empty `wreck` when you were hauled up for want of
   * the anchor). For the helmet's sounds.
   */
  DiveStarted: { wreck: string };
  DiveEnded: { wreck: string; minutes: number; finds: number };
  WreckWorked: {
    wreck: string;
    kind: 'nothing' | 'cargo' | 'papers' | 'curio';
    good?: string;
    qty: number;
    spoiled: number;
    hot: boolean;
  };
  /**
   * Sea caves (plan 11 §5; Phase 9 piece S): you came in under a cave's roof (`ice` in an
   * ice cave, `by` in the boat, swimming or on foot) or went out from under it. For the
   * caves' echo, drips and surf (piece Y).
   */
  CaveEntered: { cave: string; by: 'boat' | 'swimming' | 'foot'; ice: boolean };
  CaveLeft: { cave: string };
  /** The surge threw you on the rock, swimming in a cave in a sea. */
  CaveSurge: { cave: string };
}

/** Everything a mode needs; built once at boot and handed to each mode. */
export interface GameContext {
  state: WorldState;
  world: GameWorld;
  rng: Rng;
  input: InputMapper;
  events: EventBus<GameEvents>;
  /** The active zone's waves (plan 04 §6.2); buoyancy and the water shader share it. */
  sea: Sea;
  /** Wind, sea state, visibility and sky for the zone (plan 02 §11); it rebuilds `sea`. */
  weather: LocalWeather;
  /**
   * The active zone's terrain: depth, shoreline and wind maps (plan 03 §8.3). Absent until
   * it loads, or when the zone files can't be fetched.
   */
  terrain?: ZoneTerrain | undefined;
}
