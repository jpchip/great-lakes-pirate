import { calendarDate, dayAndHour } from '../../core/time';
import type { Entity } from '../../gameplay/ecs';
import type { HazardState } from '../../sim/sailing/hazards';
import {
  FALL_OFF_CLEAR_DEG,
  SAIL_LEVELS,
  speedKn,
  type SailingState,
} from '../../sim/sailing/controller';
import { sampleCurve } from '../../sim/sailing/curve';
import type { SailingClass } from '../../sim/sailing/ship-class';
import { CHART_EDGE_FACTOR, offersChart, type ZoneEdge } from '../../sim/terrain/zone-edge';
import type { ZoneTerrain } from '../../sim/terrain/zone-terrain';
import { moonPhase } from '../../sim/weather/celestial';
import type { BarometerReading, BarometerTrend } from '../../sim/weather/weather';
import type { ReportSnapshot, WantedSnapshot } from '../port/harbor-model';

/**
 * What the sailing HUD shows (plan 13 §4.1, plan 02 §9), sampled from the sim at most
 * 10 times a second (plan 13 §10). The HUD only reads this; it never touches the sim.
 * Angles are degrees here because that's all the HUD does with them.
 */
export interface HudSnapshot {
  /** Compass heading, degrees clockwise from north. */
  headingDeg: number;
  /** True wind angle off the bow, degrees, positive on the starboard side; NaN in a calm. */
  windAngleDeg: number;
  windKn: number;
  /** Half-width of the no-go zone either side of the wind, degrees. */
  noGoDeg: number;
  /** The best-angle band off the wind, degrees from…to (plan 02 §9 gold band). */
  bestFromDeg: number;
  bestToDeg: number;
  speedKn: number;
  /** Ordered and actually set sail levels, as names. */
  sailOrdered: string;
  sailSet: string;
  inIrons: boolean;
  /** Which way to put the helm to bear away while stalled head to wind; else undefined. */
  ironsHint: 'port' | 'starboard' | undefined;
  sweepsOut: boolean;
  /** Manual trim: the sheet now and where it should be, 0 hauled in … 1 eased out. */
  manualTrim: boolean;
  trim: number;
  idealTrim: number;
  /** Damage pools and overpressing strain, 0–1 (plan 02 §6.1); absent without hazards. */
  hull01: number | undefined;
  rigging01: number;
  strain01: number | undefined;
  /** Water under the keel, meters; undefined off the loaded terrain. */
  depthM: number | undefined;
  draftM: number;
  /** The lead-line warning: shallow enough to show on the minimal HUD. */
  shallow: boolean;
  /** Short states worth a chip: aground, anchored, docking and the like. */
  status: string[];
  /** "Wk of Jun 4, 1900" and "19:30". */
  dateText: string;
  timeText: string;
  /** 0 new … 0.5 full … 1 new. */
  moonPhase01: number;
  /** The barometer (plan 04 §5.4); absent while the dev panel drives the weather. */
  barometer: BarometerSnapshot | undefined;
  /**
   * Out in the soft edge's fog, where the HUD offers "Take to the chart" (plan 03 §20,
   * Phase 3 piece D; it replaced the Phase 2 "Zone edge" chip).
   */
  atEdge: boolean;
  /** A hostile has the ship in sight within its threat radius: the chart is locked. */
  chartLocked: boolean;
  /** Docked at a port's pier: its name, for the button back to its screen (piece B). */
  portName: string | undefined;
  /** Moored (anchored and holding, or alongside): the HUD offers "Wait" (Z). */
  canWait?: boolean | undefined;
  /** G goes ashore here (Phase 7 piece A): down the gangway, or into the boat at anchor. */
  canGoAshore?: 'gangway' | 'boat' | undefined;
  /** The lantern (plan 02 §9, Phase 5 piece B): lit or running dark, and the oil aboard. */
  lantern?: LanternSnapshot | undefined;
  /** The watcher most aware of the ship (plan 06 §7.1): the HUD's eye. */
  eye?: EyeSnapshot | undefined;
  /** The region's Wanted tier (plan 13 §4.1; Phase 5 piece E). */
  wanted?: WantedSnapshot | undefined;
  /** The soonest report on its way, with its timer (plan 06 §2.4). */
  report?: ReportSnapshot | undefined;
}

export interface LanternSnapshot {
  lit: boolean;
  /** Nights of lamp oil aboard, rounded down. */
  nights: number;
  /** Dark, at night: the stealthy state worth saying out loud. */
  dark: boolean;
}

/** Who's watching, in a word and a name (plan 13: never color alone). */
export interface EyeSnapshot {
  level: 'watching' | 'spotted' | 'identified';
  by: string;
  /** Being seen could cost you now (Wanted, pursued, or the cutter): red, with a mark. */
  risk?: boolean | undefined;
}

/** The eye's words: "Watched by…", "Seen by…", "Known to…", and at risk what that means. */
export function eyeLabel(eye: EyeSnapshot): string {
  switch (eye.level) {
    case 'watching':
      return `Watched by ${eye.by}`;
    case 'spotted':
      return eye.risk ? `Seen by ${eye.by}: can report you` : `Seen by ${eye.by}`;
    case 'identified':
      return eye.risk ? `Known to ${eye.by}: can name you` : `Known to ${eye.by}`;
  }
}

/** The eye's tooltip and screen-reader sentence: what being seen or known means. */
export function eyeHint(eye: EyeSnapshot): string {
  switch (eye.level) {
    case 'watching':
      return `${eye.by} is looking your way.`;
    case 'spotted':
      return `${eye.by} can see you but can't make out which ship you are.`;
    case 'identified':
      return eye.risk
        ? `${eye.by} has made out your ship and can name her to the law.`
        : `${eye.by} has made out your ship and could name her if you break the law in sight. Harmless while you keep it.`;
  }
}

export interface BarometerSnapshot {
  /** "29.85": inches of mercury, as an 1900 Great Lakes barometer read. */
  inHgText: string;
  hpa: number;
  trend: BarometerTrend;
  /** An arrow for the trend: ⬆ ↗ → ↘ ⬇. */
  arrow: string;
}

/** hPa to inches of mercury. */
export const INHG_PER_HPA = 0.02953;

const TREND_ARROWS: Record<BarometerTrend, string> = {
  'rising fast': '⬆',
  rising: '↗',
  steady: '→',
  falling: '↘',
  'falling fast': '⬇',
};

export function barometerSnapshot(reading: BarometerReading): BarometerSnapshot {
  return {
    inHgText: (reading.hpa * INHG_PER_HPA).toFixed(2),
    hpa: reading.hpa,
    trend: reading.trend,
    arrow: TREND_ARROWS[reading.trend],
  };
}

const DEG = 180 / Math.PI;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Each game day is a calendar week (core/time): "Wk of Jun 4, 1900". */
export function weekLabel(gameSeconds: number): string {
  const { day } = dayAndHour(gameSeconds);
  const d = calendarDate(day * 86_400);
  return `Wk of ${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

/** "07:05" on the game day's own clock. */
export function clockLabel(gameSeconds: number): string {
  const { hour } = dayAndHour(gameSeconds);
  const minutes = Math.floor(hour * 60);
  const hh = Math.floor(minutes / 60);
  const mm = minutes % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

/**
 * The band of wind angles that sail within 5% of the best the polar gives: the gold
 * band on the wind ring.
 */
export function bestAngleBand(cls: SailingClass): { fromDeg: number; toDeg: number } {
  let best = 0;
  for (let deg = 0; deg <= 180; deg++) best = Math.max(best, sampleCurve(cls.polar, deg / DEG));
  let fromDeg = 180;
  let toDeg = 0;
  for (let deg = 0; deg <= 180; deg++) {
    if (sampleCurve(cls.polar, deg / DEG) >= best * 0.95) {
      fromDeg = Math.min(fromDeg, deg);
      toDeg = Math.max(toDeg, deg);
    }
  }
  return { fromDeg, toDeg };
}

export interface HudSources {
  /** The player's ship entity. */
  ship: Entity | undefined;
  terrain: ZoneTerrain | undefined;
  gameSeconds: number;
  /** Draft when the ship has no hazards component. */
  draftM: number;
  /** The weather's barometer at the ship, if it has one. */
  barometer?: BarometerReading | undefined;
  /** The zone's soft edge; the HUD warns over the outer half of its fog fade. */
  edge?: ZoneEdge | undefined;
  /** A short-lived chip saying why the last F or anchor order was refused. */
  notice?: string | undefined;
  /** The notices up now, oldest first (ui/hud/notices). */
  notices?: readonly string[] | undefined;
  /** Pursued: the chart is locked (plan 13 §4.3). */
  chartLocked?: boolean | undefined;
  /** Whether "Take to the chart" is offered here; worked out from `edge` when absent. */
  chartOffered?: boolean | undefined;
  /** Standing chips from the mode, e.g. an arena's pursuit lock (Phase 3 piece G). */
  extraStatus?: readonly string[] | undefined;
  /** Quiet prompts (e.g. "F look her over"): shown only while no notice is up. */
  hints?: readonly string[] | undefined;
  /** A wreck under the keel (Phase 9 piece U): the lead line reads her hull's relief, meters. */
  depthSpikeM?: number | undefined;
  /** The port the ship lies docked at, by name. */
  portName?: string | undefined;
  /** Whether the ship lies where she can wait; worked out from the hazards when absent. */
  canWait?: boolean | undefined;
  /** Whether G goes ashore here, and how (Phase 7 piece A). */
  canGoAshore?: 'gangway' | 'boat' | undefined;
  lantern?: LanternSnapshot | undefined;
  eye?: EyeSnapshot | undefined;
  wanted?: WantedSnapshot | undefined;
  report?: ReportSnapshot | undefined;
}

/** Why a dock order was refused, as a HUD chip (plan 02 §7: "any other press says why not"). */
export function dockRefusedNotice(reason: 'noBerth' | 'tooFast' | 'anchored' | 'aground'): string {
  switch (reason) {
    case 'noBerth':
      return 'No berth in reach';
    case 'tooFast':
      return 'Too fast to dock';
    case 'anchored':
      return 'Weigh anchor first';
    case 'aground':
      return 'Aground';
  }
}

/** Why an anchor order was refused, as a HUD chip. */
export function anchorRefusedNotice(reason: 'tooDeep' | 'moored'): string {
  return reason === 'tooDeep' ? 'Too deep to anchor' : 'Moored';
}

/** Edge factor (sim/terrain/zone-edge) past which "Take to the chart" shows. */
export const EDGE_CHIP = CHART_EDGE_FACTOR;

/** The hazard and mooring states worth a chip on the HUD (plan 02 §6–7). */
export function hazardStatus(h: HazardState): string[] {
  const out: string[] = [];
  if (h.foundering) out.push('Foundering');
  if (h.knockdown > 0) out.push('Knocked down');
  if (h.aground) out.push(h.kedging ? 'Kedging off' : 'Aground: hold X to kedge');
  if (h.anchor === 'down') out.push(h.dragging ? 'Anchor dragging' : 'Anchored');
  if (h.anchor === 'weighing') out.push('Weighing anchor');
  if (h.mooring === 'docking') out.push('Docking');
  if (h.mooring === 'docked') out.push('Docked');
  if (h.mooring === 'castingOff') out.push('Casting off');
  return out;
}

/** How long the look-over prompt stays up for one approaching ship, seconds. */
export const LOOK_HINT_S = 8;

/**
 * Whether F would look a ship over right now: not aground, anchor fully up (F then
 * grapples or says "Weigh anchor first"), no berth in reach (F docks instead), and a ship
 * within look range whose card isn't already up. Mirrors the order in sim/sailing/hazards.
 */
export function lookOffer(q: {
  aground: boolean;
  anchor: 'up' | 'down' | 'weighing' | string;
  berthInReach: boolean;
  nearId: string | undefined;
  nearDistM: number;
  rangeM: number;
  cardShipId: string | undefined;
}): boolean {
  if (q.aground || q.anchor !== 'up' || q.berthInReach) return false;
  if (!q.nearId || q.nearDistM > q.rangeM) return false;
  return q.cardShipId !== q.nearId;
}

/**
 * Which way to bear away when she's stopped head to wind with sail set: 'port' when the
 * wind is on the starboard bow. Quiet while carrying way (a tack), under sweeps, furled,
 * anchored, moored or aground, and once she's clear of the wedge and drawing.
 */
export function ironsHint(
  s: SailingState,
  cls: SailingClass,
  hz?: Pick<HazardState, 'aground' | 'anchor' | 'mooring'>,
): 'port' | 'starboard' | undefined {
  if (s.sweepsOut || (s.sailSetting < 0.5 && s.sailLevel === 0)) return undefined;
  if (hz && (hz.aground || hz.anchor !== 'up' || hz.mooring !== 'free')) return undefined;
  if (!Number.isFinite(s.windAngle)) return undefined;
  if (Math.abs(s.speed) >= cls.stallSpeed) return undefined;
  if (Math.abs(s.windAngle) > cls.noGo + FALL_OFF_CLEAR_DEG * (Math.PI / 180)) return undefined;
  return s.windAngle > 0 ? 'port' : 'starboard';
}

const bands = new WeakMap<SailingClass, { fromDeg: number; toDeg: number }>();

/** Read a snapshot from the sim; undefined when there's no sailing ship to show. */
export function sampleHud(src: HudSources): HudSnapshot | undefined {
  const sailing = src.ship?.sailing;
  if (!src.ship || !sailing) return undefined;
  const { state: s, cls } = sailing;
  let band = bands.get(cls);
  if (!band) {
    band = bestAngleBand(cls);
    bands.set(cls, band);
  }
  const hz = src.ship.hazards;
  const heading = (((s.heading * DEG) % 360) + 360) % 360;
  const onTerrain = src.terrain?.contains(s.x, s.z) ?? false;
  // The hazards' keel probes when there are any; otherwise the terrain under the ship.
  const probed = hz && Number.isFinite(hz.state.depth) ? hz.state.depth : undefined;
  const sounded = probed ?? (onTerrain ? src.terrain?.depthAt(s.x, s.z) : undefined);
  const depthM =
    sounded !== undefined && src.depthSpikeM ? Math.max(0, sounded - src.depthSpikeM) : sounded;
  const draftM = hz ? hz.state.draft : src.draftM;
  const status = hz ? hazardStatus(hz.state) : [];
  const atEdge =
    src.chartOffered ??
    (!!src.terrain && !!src.edge && offersChart(src.terrain.bounds, src.edge, s.x, s.z));
  for (const chip of src.extraStatus ?? []) if (!status.includes(chip)) status.push(chip);
  const notes = src.notice ? [...(src.notices ?? []), src.notice] : (src.notices ?? []);
  for (const n of notes) if (!status.includes(n)) status.push(n);
  // A hint steps aside for any message, so it never crowds a real one.
  if (notes.length === 0) for (const h of src.hints ?? []) if (!status.includes(h)) status.push(h);
  return {
    headingDeg: heading,
    windAngleDeg: s.windAngle * DEG,
    windKn: s.windKn,
    noGoDeg: cls.noGo * DEG,
    bestFromDeg: band.fromDeg,
    bestToDeg: band.toDeg,
    speedKn: speedKn(s),
    sailOrdered: SAIL_LEVELS[s.sailLevel] ?? 'Furled',
    sailSet: SAIL_LEVELS[Math.round(s.sailSetting)] ?? 'Furled',
    inIrons: s.inIrons,
    ironsHint: ironsHint(s, cls, hz?.state),
    sweepsOut: s.sweepsOut,
    manualTrim: s.manualTrim,
    trim: s.trim,
    idealTrim: s.idealTrim,
    hull01: hz ? hz.state.hull / hz.cls.hullHP : undefined,
    rigging01: hz ? hz.state.rigging / hz.cls.riggingHP : s.riggingCondition,
    strain01: hz?.state.strain,
    depthM,
    draftM,
    shallow: hz ? hz.state.shallow : depthM !== undefined && depthM < SHALLOW_M,
    status,
    dateText: weekLabel(src.gameSeconds),
    timeText: clockLabel(src.gameSeconds),
    moonPhase01: moonPhase(calendarDate(src.gameSeconds)),
    barometer: src.barometer ? barometerSnapshot(src.barometer) : undefined,
    atEdge,
    chartLocked: src.chartLocked ?? false,
    portName: src.portName,
    lantern: src.lantern,
    eye: src.eye,
    wanted: src.wanted,
    report: src.report,
    canGoAshore: src.canGoAshore,
    canWait:
      src.canWait ??
      (!!hz &&
        !hz.state.aground &&
        (hz.state.mooring === 'docked' || (hz.state.anchor === 'down' && !hz.state.dragging))),
  };
}

/**
 * Depth shows on the minimal HUD only in shallows (plan 13 §4.1): without hazards, under
 * this many meters; with them, the hazards' own 2× draft warning.
 */
export const SHALLOW_M = 10;

/** Strain shows on the minimal HUD only when overpressed (plan 13 §4.1). */
export const STRAIN_SHOW = 0.05;

/** Compass points for the strip along the top of the HUD. */
export const COMPASS_POINTS: readonly (readonly [number, string])[] = [
  [0, 'N'],
  [45, 'NE'],
  [90, 'E'],
  [135, 'SE'],
  [180, 'S'],
  [225, 'SW'],
  [270, 'W'],
  [315, 'NW'],
];
