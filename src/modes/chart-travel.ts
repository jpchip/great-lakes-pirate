import { chartToZone, zoneToChart, type Chart, type Geo, type ZoneFrame } from '../core/coords';
import { dayAndHour } from '../core/time';
import { ChartView, type ChartMarkKind } from '../render/chart/chart-view';
import { westernSuperiorChart } from '../sim/chart/chart-data';
import {
  courseWeather,
  createChartSky,
  weatherPicture,
  type ChartWeatherPicture,
} from '../sim/chart/chart-weather';
import {
  clearToZoneEdge,
  distance,
  fromWorldChart,
  toWorldChart,
  zoneAt,
  type ChartZone,
} from '../sim/chart/geography';
import { tradeLaneLines } from '../sim/chart/director';
import {
  KNOWN_WATERS_ZONE,
  LAKE_PILOT,
  departureRefusal,
  knownWatersProgress,
  recordGate,
  recordPortCall,
} from '../sim/chart/known-waters';
import { crewPerk } from '../sim/crew/crew';
import { sailShipRecord, T1_SCHOONER_ID } from '../sim/sailing/ships';
import { placeTraffic } from '../sim/chart/routes';
import {
  createContacts,
  daylight,
  detourSeconds,
  playerSeesAtM,
  spotRangeM,
  type Contact,
  type Encounter,
  type LookoutPref,
  type CrewLookout,
} from '../sim/chart/traffic';
import {
  courseExit,
  estimateSeconds,
  PROTOTYPE_SCHOONER,
  remainingSeconds,
  restoreVoyage,
  saveVoyage,
  type ChartShip,
  type SavedVoyage,
} from '../sim/chart/voyage';
import { recordChartPosition } from '../sim/location';
import { siteDef, siteGeo } from '../sim/hideouts/stash';
import type { Pose } from '../sim/terrain/test-bay';
import { entryPose, findZoneDef, nearestEntry, zoneDef } from '../sim/terrain/zones';
import type { PlayerLocation, WorldState } from '../sim/world-state';
import type { ZoneDef } from '../../data/schemas/zones';
import {
  chartHud,
  encounterCard,
  type ChartHudSnapshot,
  type ChartNotice,
  type ChartTrip,
} from '../ui/chart/model';
import { attachPlotting } from '../ui/chart/plotting';
import { PadPlotter, stepCursor, stepView } from '../ui/chart/pad-cursor';
import { durationText, exitLabel } from '../ui/chart/text';
import type { Arrival } from '../ui/loading/model';
import {
  allContacts,
  CHART_TIME_SCALE,
  createChartMode,
  readSky,
  sessionShip,
  sessionWeatherFactor,
  type ChartMode,
  type ChartSession,
  type EncounterChoice,
} from './chart';
import { forecastSkill } from '../sim/character/perks';
import type { GameContext } from './context';
import type { Mode, ModeMachine } from './machine';

/**
 * Chart travel in the game (plan 03 §5, §7; Phase 3 piece D): the S8 chart mode wired to
 * the zones. M at the helm opens the chart as a look with the world held (plan 03 §20.5);
 * at the soft edge it takes the ship onto the chart, where a plotted course can be sailed
 * with time compressed. A course into another zone loads that zone at its entry nearest
 * where the course crosses the zone's outline. The ship's chart position and the voyage
 * go in the save.
 */

export interface ChartTravelHost {
  ctx: GameContext;
  machine: ModeMachine;
  /** The full-screen element the chart canvas goes in, above the 3D view. */
  layer: HTMLElement;
  setHud(snapshot: ChartHudSnapshot | undefined): void;
  /** The lookout setting (plan 13 §4.3), kept in the settings store. */
  lookout(): LookoutPref;
  /** The zone loaded now, which the ship left or is sailing in. */
  zone(): { def: ZoneDef; frame: ZoneFrame };
  shipPose(): Pose;
  /** Puts the ship at a pose in the loaded zone, way off. */
  placeShip(pose: Pose): void;
  /**
   * Enters a zone behind the fade to fog. `onLoaded` runs once the zone is in and the ship
   * placed, before the saves on arrival and before the fog lifts.
   */
  enterZone(id: string, pose: Pose, arrival: Arrival, onLoaded: () => void): Promise<void>;
  save(): Promise<void>;
  /** A hostile has the ship detected inside its threat radius: no chart (plan 03 §5.4). */
  pursued(): boolean;
  /**
   * The player meets an encounter in an open-water arena (piece G). It calls
   * `travel.resumeFrom(contactId)` when the ship sails back out onto the chart. Without
   * an arena the meeting is noted and the voyage carries on.
   */
  enterArena?: ((enc: Encounter, travel: ChartTravel) => void) | undefined;
  /** The run's seed: the route graph's traffic follows from it and the clock (piece F). */
  seed: string;
  /**
   * The route graph's ships, shared with the zones and the markets (Phase 4 piece D);
   * built from `seed` when absent.
   */
  contacts?: Contact[] | undefined;
  /**
   * How far ahead the chart forecasts, game hours: 12 with the ship's plain barometer, 24
   * with an aneroid (plan 04 §5.4, plan 10 §5.5; Phase 4 piece G). All leads without it.
   */
  forecastHours?: () => number;
  /** Corrected charts (Phase 9 piece G): chart voyages run this much faster. */
  chartSpeedMul?: () => number;
  /** Every hostile hunts and forces meetings, whatever the Wanted (`?cutter=hunt`, dev). */
  cutterHunts?: boolean;
  /**
   * The winter's ice (piece K), at chart geography points: where it closes the way to her
   * ship, its drag on her where she can get through, and the chart's picture of it.
   */
  ice?:
    | {
        closed(p: Chart): boolean;
        drag(p: Chart): number;
        picture(): import('../sim/ice/ice').IcePicture;
      }
    | undefined;
  /**
   * The law's ships (Phase 5 piece C): whether one hunts the player at `player` (chart
   * geography meters) and how far her lookout sees the ship through `visibilityM` of weather.
   */
  crewLookout?: (() => CrewLookout) | undefined;
  hunter?:
    | ((
        c: Contact,
        player: Chart,
        visibilityM: number,
      ) => { hunts: boolean; seesAtM: number } | undefined)
    | undefined;
  /**
   * Whether a look at the chart lets the ship sail on in the zone behind it, on the orders
   * she had at the helm (the player's setting; never in an arena). Held when absent.
   */
  sailOn?: (() => boolean) | undefined;
  /** The zone's sailing tick, run under a look while `sailOn` holds. */
  sailTick?: ((dt: number) => void) | undefined;
  /** Places the captain knows to mark on the chart, e.g. the smuggler's anchorage (piece H). */
  marks?:
    | (() => readonly {
        at: Geo;
        label: string;
        kind: ChartMarkKind;
        /** Real meters: a shoal's extent, a lead's circle (Phase 9 piece O). */
        radiusM?: number | undefined;
        /** A lead made a map (Phase 9 piece T): an X at its middle. */
        mapped?: boolean | undefined;
      }[])
    | undefined;
  /**
   * The captain and the rowboat, zone meters, while a look is open from on foot (piece
   * ask: see the island and the ship from the chart). Undefined at the helm.
   */
  ashorePositions?: (() => { captain: Pose; boat?: Pose } | undefined) | undefined;
  /**
   * What the helm says about the ship for setting out from a look (plan 03 §30): moored,
   * aground, or in a harbor.
   */
  shipFacts?: (() => { moored: boolean; aground: boolean; inHarbor: boolean }) | undefined;
  /**
   * A safe place for the ship near a zone point: open water of a depth she floats in,
   * outside a harbor, searched outward a little. Undefined when there's none.
   */
  safeSpot?: ((x: number, z: number, heading: number) => Pose | undefined) | undefined;
}

export interface ChartTravel {
  readonly mode: Mode;
  readonly chart: ChartMode;
  readonly session: ChartSession;
  /** How the chart is open; undefined at the helm. */
  readonly trip: ChartTrip | undefined;
  /**
   * M or "Take to the chart" at the helm: opens a look, or takes the ship onto the chart at
   * the soft edge in open water. In a harbor, only a look (plot and weather, no setting
   * sail). Refusal text for the HUD when pursued; undefined when it opened.
   */
  fromHelm(where: { atEdge: boolean; inHarbor: boolean }): string | undefined;
  /**
   * True when the open lake lies clear ahead of the ship toward the zone's nearest edge
   * on the chart: out of the harbor, not behind a point. Zones that offer the chart well
   * inside their edge (`chartFromM`) ask this too.
   */
  openToLake(bounds: { minX: number; maxX: number; minZ: number; maxZ: number }): boolean;
  /** Off the zone at the soft edge and onto the chart, for a voyage. */
  takeToChart(): void;
  /** M in the zone or in a harbor: a look at the chart, the world held. */
  openLook(): void;
  /**
   * M on foot: a look at the chart from on foot, the world held, no plotting or setting
   * sail. Refusal text for the HUD while a guard or marshal is chasing you; undefined when
   * it opened.
   */
  openLookAshore(): string | undefined;
  /** Back to the helm from a look, or into the zone the ship is in on the chart. */
  back(): void;
  /**
   * Off the chart with no voyage (Phase 5 piece D): the law has the ship in tow, and the
   * game puts her in a zone itself. The helm takes over; nothing is placed or saved here.
   */
  towed(): void;
  setSail(): boolean;
  heaveTo(): void;
  undo(): void;
  clear(): void;
  answer(choice: EncounterChoice): void;
  dismissNotice(): void;
  /** True when the pad drives the chart's HUD buttons or a card, not the cursor. */
  padNavActive(): boolean;
  /** B from the pad over a card or the HUD: true when it was used. */
  padBack(): boolean;
  /** Show the weather as it stands (0) or forecast this many hours ahead. */
  setForecast(leadHours: number): void;
  /**
   * Back on the chart from an arena: the contact is dealt with and the voyage carries on,
   * unless the cutter caught the ship, which ends it where it stands.
   */
  resumeFrom(contactId: string, result?: 'left' | 'resolved' | 'caught'): void;
  /** Continue a run saved on the chart. */
  resume(location: Extract<PlayerLocation, { mode: 'chart' }>, voyage: SavedVoyage | null): void;
  /**
   * Writes the chart position and the voyage into the state before a save. False at the
   * helm or on a look, where the zone pose is what's saved.
   */
  record(state: WorldState): boolean;
  /** Called at the HUD's rate: samples the chart HUD. */
  sampleHud(): void;
}

/** Where the ship left the zone for the chart, for the way straight back. */
interface Departure {
  zoneId: string;
  pose: Pose;
  chartPos: Chart;
  /** Set out from a look among the islands, not from a gate. */
  fromLook?: boolean;
}

/** "Apostle Islands" reads "the Apostle Islands" in a sentence; "Twin Ports" too. */
function placeName(zone: ChartZone): string {
  const name = findZoneDef(zone.id)?.name ?? zone.name;
  return /s$/.test(name) ? `the ${name}` : name;
}

export function createChartTravel(host: ChartTravelHost): ChartTravel {
  const { ctx, machine } = host;
  const geo = westernSuperiorChart();
  // A call at an Apostles port: the next gate sailed out of counts (plan 03 §30).
  ctx.events.on('ShipDocked', () => {
    if (host.zone().def.id === KNOWN_WATERS_ZONE)
      ctx.state.knownWaters = recordPortCall(ctx.state.knownWaters);
  });
  /** The captain's hideouts on the chart (Phase 4 piece E), at their set pieces. */
  const chartHideouts = (): { id: string; name: string; pos: Chart }[] =>
    Object.entries(ctx.state.hideouts ?? {}).flatMap(([id, h]) => {
      const site = siteDef(h.siteId);
      const at = site && siteGeo(site);
      return site && at ? [{ id, name: site.shortName, pos: geo.projection.geoToChart(at) }] : [];
    });
  const clock = ctx.state.environment.clock;
  const hour = (): number => dayAndHour(clock.gameSeconds).hour;
  /** The ship as her charts let her sail: corrected charts find the better courses. */
  const chartShip = (): ChartShip => {
    const f = host.chartSpeedMul?.() ?? 1;
    return f === 1 ? PROTOTYPE_SCHOONER : { cruiseKn: PROTOTYPE_SCHOONER.cruiseKn * f };
  };

  const session: ChartSession = {
    geo,
    ship: PROTOTYPE_SCHOONER,
    position: { x: 0, y: 0 },
    heading: 0,
    wind: { from: 0, speedKn: 10 },
    // The route graph's ships, where the clock has them (piece F).
    contacts:
      host.contacts ?? createContacts(geo.projection, `${host.seed}-traffic`, clock.gameSeconds),
    // One sky for the zones and the chart (piece E): the run's weather sim.
    sky: createChartSky(ctx.state.environment.weather),
    waypoints: [],
    course: undefined,
    voyage: undefined,
    lookout: host.lookout(),
    timeScale: CHART_TIME_SCALE,
    pending: undefined,
    handled: new Set(),
    quietUntil: 0,
    hostilesHunt: host.cutterHunts ?? false,
    ...(host.crewLookout ? { crewLookout: host.crewLookout } : {}),
    ice: host.ice,
  };
  const hunter = host.hunter;
  if (hunter) {
    // Clear air when there's no sky: a day's lookout range, more than any ship is seen at.
    session.hunter = (c) => hunter(c, session.position, session.sky?.visibilityM ?? 50_000);
  }

  // The trade lanes every master knows (plan 03 §5.2); not the ships on them.
  const knownLanes = tradeLaneLines(geo.projection).lines;

  let trip: ChartTrip | undefined;
  /** Where a look returns to: the helm, or back on foot (piece ask). */
  let openedFrom: 'sailing' | 'onFoot' = 'sailing';
  let departure: Departure | undefined;
  let notice: ChartNotice | undefined;
  let arriving = false;
  /** Hours ahead the chart's weather is drawn for; 0 is the weather as it stands. */
  let forecastLead = 0;
  let forecast: ChartWeatherPicture | undefined;

  const canvas = document.createElement('canvas');
  canvas.className = 'chart-canvas';
  canvas.dataset['testid'] = 'chart-canvas';
  host.layer.appendChild(canvas);
  const view = new ChartView(canvas);
  let fitted = false;
  window.addEventListener('resize', () => (fitted = false));

  const canPlot = (): boolean => !!trip && !session.voyage && !session.pending && !arriving;
  // The controller's cursor (gamepad Phase 4) and whether the pad is on the HUD buttons.
  const padPlot = new PadPlotter(
    view,
    () => session.waypoints,
    () => session.geo.ports,
    () => session.position,
  );
  let hudFocus = false;
  const plotting = attachPlotting({
    view,
    session,
    canPlot,
    replot: () => chart.replot(),
    padHover: () => (ctx.input.padActive && !hudFocus && canPlot() ? padPlot.hover() : undefined),
  });

  /** The weather picture the chart draws: as it stands, or the forecast at the chosen lead. */
  const pictureNow = (): ChartWeatherPicture | undefined => {
    const sky = session.sky;
    if (!sky) return undefined;
    if (forecastLead === 0) return sky.picture;
    const at = clock.gameSeconds + forecastLead * 3600;
    // A forecast is redrawn once per world tick (the sim only moves then).
    if (!forecast || forecast.leadHours !== forecastLead || Math.abs(forecast.at - at) >= 600) {
      forecast = weatherPicture(sky.state, geo, clock.gameSeconds, forecastLead);
      forecast.spreadScale = forecastSkill(ctx.state.player.captain);
    }
    return forecast;
  };

  const chart = createChartMode(ctx, session, {
    onArrived: (zone) => arrive(zone),
    onIceAhead: () => {
      notice = {
        title: 'Ice ahead',
        text: "The ice has closed the way ahead, too thick for her to break. She's hove to at its edge: plot a course around it.",
      };
      void host.save();
    },
  });

  /** A zone pose on this chart: zones sit in the world chart frame. */
  const onChart = (pose: Pose, frame: ZoneFrame): Chart =>
    fromWorldChart(geo, zoneToChart(pose, frame));
  /** The zone's entry nearest the ship's chart position. */
  const entryNear = (def: ZoneDef) => nearestEntry(def, toWorldChart(geo, session.position));

  /** The zone the ship's chart position is in, if any. */
  const zoneHere = (): ChartZone | undefined => zoneAt(geo, session.position);

  /**
   * True while a look or a chart at the edge (before a voyage) lets the ship sail on in the
   * zone behind the chart, when the setting allows it and nothing holds the clock.
   */
  const sailingOn = (): boolean =>
    openedFrom === 'sailing' &&
    !!trip &&
    !session.voyage &&
    !session.pending &&
    !arriving &&
    !!host.sailTick &&
    !!host.sailOn?.();

  /** The live ship on the chart and the wind/traffic after she has sailed on behind it. */
  const tickSailingBehindChart = (dt: number): void => {
    host.sailTick?.(dt);
    const { frame } = host.zone();
    const pose = host.shipPose();
    session.position = onChart(pose, frame);
    session.heading = pose.heading;
    if (session.waypoints.length > 0) chart.replot();
  };

  const backLabel = (): string | undefined => {
    if (trip === 'look') return openedFrom === 'onFoot' ? 'Back' : 'Back to the helm';
    if (trip !== 'sea' || session.voyage || arriving) return undefined;
    const zone = zoneHere();
    return zone ? `Into ${placeName(zone)}` : undefined;
  };

  /**
   * Why the ship can't set out from a look in the Apostles, or undefined when she can (and
   * when it isn't the Apostles). Plan 03 §30.
   */
  const lookDeparture = (): { applies: boolean; refusal: string | undefined } => {
    const { def } = host.zone();
    if (def.id !== KNOWN_WATERS_ZONE || openedFrom !== 'sailing' || trip !== 'look')
      return { applies: false, refusal: undefined };
    const facts = host.shipFacts?.() ?? { moored: false, aground: false, inHarbor: false };
    const course = session.course;
    const courseOk = !!course && !course.problem && course.legs.length > 0;
    const tier = sailShipRecord(ctx.state.player.ship?.classId ?? T1_SCHOONER_ID).tier ?? 1;
    const refusal = departureRefusal({
      zoneId: def.id,
      pilot: crewPerk(ctx.state.player.crew, LAKE_PILOT, tier) > 0,
      progress: knownWatersProgress(ctx.state.discovery, ctx.state.knownWaters),
      moored: facts.moored,
      aground: facts.aground,
      inHarbor: facts.inHarbor,
      iceHere: !!host.ice?.closed(session.position),
      windKn: session.wind.speedKn,
      courseOk,
      weather:
        courseOk && session.sky
          ? courseWeather(session.sky.state, geo, course, sessionShip(session), clock.gameSeconds)
          : undefined,
    });
    return { applies: true, refusal };
  };

  const toHelm = (): void => {
    trip = undefined;
    notice = undefined;
    host.setHud(undefined);
    if (machine.mode === 'chart') machine.transition(openedFrom);
  };

  const openChart = (kind: ChartTrip, from: 'sailing' | 'onFoot' = 'sailing'): void => {
    openedFrom = from;
    const { frame } = host.zone();
    const pose = host.shipPose();
    trip = kind;
    notice = undefined;
    session.position = onChart(pose, frame);
    session.heading = pose.heading;
    session.ship = chartShip();
    // The chart's wind is the sim's (piece E), read where the ship is.
    readSky(session, clock.gameSeconds);
    session.lookout = host.lookout();
    // The traffic sailed on while the ship was in the zone.
    placeTraffic(session.contacts, clock.gameSeconds);
    fitted = false;
    hudFocus = false;
    padPlot.cursor.x = padPlot.cursor.y = 0;
    chart.replot();
    // Told once when the islands are known (plan 03 §30).
    const kw = ctx.state.knownWaters;
    if (
      kind === 'look' &&
      from === 'sailing' &&
      host.zone().def.id === KNOWN_WATERS_ZONE &&
      kw?.toldAt === undefined &&
      knownWatersProgress(ctx.state.discovery, kw).learned
    ) {
      ctx.state.knownWaters = { ...(kw ?? { gates: [] }), toldAt: clock.gameSeconds };
      notice = {
        title: 'Known waters',
        text: "You know the islands well enough now to set out on the chart from open water among them, in fair weather. Plot your course and press Set sail here, instead of sailing out to the zone's edge.",
      };
    }
    machine.transition('chart');
  };

  function arrive(zone: ChartZone | undefined): void {
    if (!zone) {
      notice = {
        title: 'Arrived',
        text: 'You reached your last waypoint in open water. Plot your next leg.',
      };
      void host.save();
      return;
    }
    const def = zoneDef(zone.id);
    const entry = entryNear(def);
    arriving = true;
    void host
      .enterZone(def.id, entryPose(entry), { kind: 'entry', entryName: entry.name }, () => {
        departure = undefined;
        toHelm();
      })
      .finally(() => (arriving = false));
  }

  const travel: ChartTravel = {
    mode: {
      ...chart,
      update(dt) {
        session.lookout = host.lookout();
        const input = ctx.input;
        // Keys only with the chart on top: Enter and Esc over the journal are the journal's.
        if (session.pending || notice || arriving || input.context !== 'chart') hudFocus = false;
        const free = input.context === 'chart' && !session.pending && !notice && !arriving;
        if (free && input.padActive && !hudFocus && view.width > 0) {
          if (padPlot.cursor.x === 0 && padPlot.cursor.y === 0) padPlot.centre();
          const st = input.padSticks();
          const edge = stepCursor(
            padPlot.cursor,
            { x: st.lx, y: st.ly },
            dt,
            view.width,
            view.height,
          );
          const zoom = (input.padHeld('PadRT') ? 1 : 0) - (input.padHeld('PadLT') ? 1 : 0);
          stepView(view, padPlot.cursor, st, edge, zoom, dt);
          let changed = padPlot.follow();
          if (canPlot()) {
            if (input.padPressed('PadSouth')) changed = padPlot.a() || changed;
            if (input.padPressed('PadWest')) changed = padPlot.x() || changed;
            if (input.padPressed('PadNorth')) changed = padPlot.y() || changed;
            if (changed) chart.replot();
          }
          if (input.padPressed('PadRB')) hudFocus = true;
        } else if (free && input.padPressed('PadRB') && hudFocus) hudFocus = false;
        const padHold = free && input.padActive && !hudFocus;
        if (free && !hudFocus && input.pressed('Confirm')) travel.setSail();
        else if (free && !hudFocus && input.pressed('Cancel')) {
          // B puts a held waypoint back first, and undoes the last one otherwise.
          if (padHold && padPlot.b()) chart.replot();
          else travel.undo();
        } else if (free && input.pressed('ToggleChart') && backLabel()) travel.back();
        // On a look or at the edge before setting out, the world is held unless the ship
        // sails on: then the zone runs and the chart follows her. A voyage runs chart time.
        if (trip && sailingOn()) {
          // Pursued, the chart locks: back to the helm.
          if (host.pursued()) {
            toHelm();
            return;
          }
          tickSailingBehindChart(dt);
        } else if (trip === 'sea' && !arriving) chart.update(dt);
      },
      render() {
        if (!fitted && view.width > 0) {
          view.fit(geo.charted.min, geo.charted.max);
          fitted = true;
        }
        const course = session.course;
        const ship = sessionShip(session);
        const eta = session.voyage
          ? durationText(
              remainingSeconds(session.voyage, session.wind, ship) + (session.detourS ?? 0),
            )
          : course &&
              (!course.problem || course.problem === 'insideDestination') &&
              course.legs.length > 0
            ? durationText(estimateSeconds(course, session.wind, ship))
            : undefined;
        const exit =
          !session.voyage && (!course?.problem || course.problem === 'insideDestination')
            ? courseExit(geo, course)
            : undefined;
        const h = hour();
        const weather = sessionWeatherFactor(session);
        const contacts = allContacts(session);
        const visible = new Set<string>();
        for (const c of contacts) {
          if (c.inPort) continue;
          if (
            distance(session.position, c.pos) <=
            playerSeesAtM(c, h, weather, session.crewLookout?.())
          )
            visible.add(c.id);
        }
        // On a look from on foot (piece ask): where you stand, and the rowboat if you left
        // it, drawn with the schooner so you can place yourself against her at a glance.
        const ashorePos = openedFrom === 'onFoot' ? host.ashorePositions?.() : undefined;
        const { frame: ashoreFrame } = host.zone();
        view.draw({
          geo,
          position: session.position,
          heading: session.heading,
          course: session.voyage ? undefined : course,
          voyage: session.voyage,
          contacts,
          lanes: knownLanes,
          hideouts: chartHideouts(),
          ashore: ashorePos && {
            captain: onChart(ashorePos.captain, ashoreFrame),
            boat: ashorePos.boat ? onChart(ashorePos.boat, ashoreFrame) : undefined,
          },
          weather: pictureNow(),
          ice: host.ice?.picture(),
          now: clock.gameSeconds,
          daylight: daylight(h),
          spotRangeM: spotRangeM(h) * weather,
          visible,
          hoverWaypoint: plotting.hoverWaypoint,
          padCursor:
            ctx.input.padActive && !hudFocus && canPlot() && machine.mode === 'chart'
              ? {
                  x: padPlot.cursor.x,
                  y: padPlot.cursor.y,
                  grabbing: padPlot.grabbed !== undefined,
                  snapped: padPlot.onPort() || padPlot.hover() !== undefined,
                }
              : undefined,
          etaLabel: eta,
          // Where the course leaves the islands, so the way out is plain on a look.
          exitMark:
            exit && exit.distanceM > 400
              ? { pos: exit.point, label: exitLabel(exit.realMinutes) }
              : undefined,
          marks: (host.marks?.() ?? []).map((m) => ({
            pos: geo.projection.geoToChart(m.at),
            label: m.label,
            kind: m.kind,
            radiusM: m.radiusM,
            mapped: m.mapped,
          })),
        });
      },
    },
    chart,
    session,
    get trip() {
      return trip;
    },
    fromHelm({ atEdge, inHarbor }) {
      if (host.pursued()) return 'Chart locked: you are being pursued';
      if (atEdge && !inHarbor) travel.takeToChart();
      else travel.openLook();
      return undefined;
    },
    openToLake(bounds) {
      const { frame } = host.zone();
      return clearToZoneEdge(geo, frame, bounds, host.shipPose());
    },
    takeToChart() {
      if (host.pursued() || machine.mode !== 'sailing') return;
      const { def, frame } = host.zone();
      const pose = host.shipPose();
      departure = { zoneId: def.id, pose: { ...pose }, chartPos: onChart(pose, frame) };
      openChart('sea');
      // Autosave on the transition (plan 16 §4.1).
      void host.save();
    },
    openLook() {
      if (machine.mode !== 'sailing') return;
      openChart('look', 'sailing');
    },
    openLookAshore() {
      if (machine.mode !== 'onFoot') return undefined;
      if (host.pursued()) return 'Chart locked: you are being pursued';
      openChart('look', 'onFoot');
      return undefined;
    },
    back() {
      if (trip === 'look') {
        toHelm();
        return;
      }
      const zone = zoneHere();
      if (trip !== 'sea' || session.voyage || arriving || !zone) return;
      const { def } = host.zone();
      session.waypoints = [];
      chart.replot();
      if (zone.id === def.id) {
        const { frame } = host.zone();
        const live = onChart(host.shipPose(), frame);
        // Still at the helm in the zone: don't rebuild her at 0 kn on the departure snapshot.
        if (distance(live, session.position) < 1) {
          departure = undefined;
          toHelm();
          void host.save();
          return;
        }
        // A voyage carried the chart off while the zone ship stayed: back where she is on
        // the chart if that's safe water in this zone, else in at the nearest entry.
        let left: Pose;
        if (departure?.zoneId === def.id && distance(departure.chartPos, session.position) < 1) {
          left = departure.pose;
        } else {
          const at = chartToZone(toWorldChart(geo, session.position), frame);
          left = host.safeSpot?.(at.x, at.z, session.heading) ?? entryPose(entryNear(def));
        }
        host.placeShip(left);
        departure = undefined;
        toHelm();
        void host.save();
        return;
      }
      arrive(zone);
    },
    towed() {
      session.voyage = undefined;
      session.pending = undefined;
      session.waypoints = [];
      departure = undefined;
      chart.replot();
      toHelm();
    },
    setSail() {
      // From a look among the Apostles: the islands known and fair going (plan 03 §30).
      if (trip === 'look' && openedFrom === 'sailing') {
        const { applies, refusal } = lookDeparture();
        if (!applies || refusal !== undefined || session.voyage || session.pending) return false;
        if (host.pursued()) return false;
        const { def, frame } = host.zone();
        const pose = host.shipPose();
        departure = {
          zoneId: def.id,
          pose: { ...pose },
          chartPos: onChart(pose, frame),
          fromLook: true,
        };
        session.position = departure.chartPos;
        session.heading = pose.heading;
        trip = 'sea';
        if (!chart.setSail()) {
          trip = 'look';
          departure = undefined;
          return false;
        }
        notice = undefined;
        void host.save();
        return true;
      }
      if (trip !== 'sea' || session.voyage || session.pending || arriving || host.pursued()) {
        return false;
      }
      if (!chart.setSail()) return false;
      // Sailing out of a gate teaches the islands (plan 03 §30), once a port's been called at.
      if (departure?.zoneId === KNOWN_WATERS_ZONE && !departure.fromLook) {
        const { def } = host.zone();
        const gate = nearestEntry(def, toWorldChart(geo, departure.chartPos));
        ctx.state.knownWaters = recordGate(ctx.state.knownWaters, gate.id);
      }
      notice = undefined;
      void host.save();
      return true;
    },
    heaveTo() {
      if (!session.voyage || session.pending) return;
      session.voyage = undefined;
      session.waypoints = [];
      chart.replot();
      void host.save();
    },
    undo() {
      if (!trip || session.voyage || session.pending) return;
      session.waypoints.pop();
      chart.replot();
    },
    clear() {
      if (!trip || session.voyage || session.pending) return;
      session.waypoints = [];
      chart.replot();
    },
    answer(choice) {
      const enc = session.pending;
      if (!enc) return;
      const { outcome, escaped } = chart.resolve(choice);
      if (escaped === true) {
        const lost = durationText(detourSeconds(enc, session.voyage?.speedKn ?? 0));
        const slipped = enc.contact.hostile && enc.hunts !== false;
        notice = {
          title: slipped ? 'Slipped away' : 'Steered clear',
          text:
            enc.contact.kind === 'storm'
              ? `You bear away round the squall and lose ${lost} getting back on your course.`
              : `You give ${enc.contact.name} a wide berth and lose ${lost} getting back on your course.`,
        };
      }
      if (outcome !== 'arena') return;
      if (host.enterArena) {
        host.enterArena(enc, travel);
        return;
      }
      // No arena host: note the meeting and sail on.
      chart.resumeFrom(enc.contact.id);
      notice = {
        title: escaped === false ? `No slipping ${enc.contact.name}` : enc.contact.name,
        text: 'You close and look her over, then stand on.',
      };
    },
    dismissNotice() {
      notice = undefined;
    },
    setForecast(leadHours) {
      forecastLead = Math.min(Math.max(0, leadHours), host.forecastHours?.() ?? Infinity);
      forecast = undefined;
    },
    resumeFrom(contactId, result) {
      chart.resumeFrom(contactId);
      // Back on the voyage, wherever the arena left the chart: at sea, where she was met.
      trip = 'sea';
      if (session.voyage) {
        session.position = session.voyage.position;
        session.heading = session.voyage.heading;
      }
      if (result === 'caught') {
        // Taken (Phase 5 piece C): `PlayerCaptured` has gone out, the voyage is over, and
        // piece D's jail takes the captain once the arena has gone.
        session.voyage = undefined;
        session.waypoints = [];
        chart.replot();
      }
      if (machine.mode !== 'chart') machine.transition('chart');
    },
    resume(location, saved) {
      trip = 'sea';
      departure = undefined;
      session.position = fromWorldChart(geo, location.chartPos);
      session.heading = location.heading;
      session.ship = chartShip();
      placeTraffic(session.contacts, clock.gameSeconds);
      session.waypoints = [];
      session.course = undefined;
      session.voyage = saved ? restoreVoyage(geo, saved) : undefined;
      if (session.voyage) {
        session.position = { ...session.voyage.position };
        session.heading = session.voyage.heading;
      }
      readSky(session, clock.gameSeconds);
      fitted = false;
      machine.transition('chart');
    },
    record(state) {
      if (trip !== 'sea') {
        state.voyage = null;
        return false;
      }
      // The save keeps the world chart frame, which the zones' entries share.
      recordChartPosition(
        state,
        toWorldChart(geo, session.position),
        session.heading,
        host.zone().def.id,
      );
      state.voyage = session.voyage ? saveVoyage(geo, session.voyage) : null;
      return true;
    },
    sampleHud() {
      if (machine.mode !== 'chart' || !trip) return;
      if (sailingOn()) {
        // The wind and the traffic move on with the ship.
        readSky(session, clock.gameSeconds);
        placeTraffic(session.contacts, clock.gameSeconds);
      }
      host.setHud(
        chartHud({
          session,
          trip,
          gameSeconds: clock.gameSeconds,
          backLabel: backLabel(),
          sailingOn: openedFrom === 'sailing' && host.sailTick ? sailingOn() : undefined,
          notice,
          locked: host.pursued(),
          departure: lookDeparture(),
          forecastLead: Math.min(forecastLead, host.forecastHours?.() ?? Infinity),
          forecastHours: host.forecastHours?.(),
          forecastSkill: forecastSkill(ctx.state.player.captain),
          pad: ctx.input.padActive ? (hudFocus ? 'hud' : 'cursor') : undefined,
        }),
      );
    },
    padNavActive() {
      return machine.mode === 'chart' && !!trip && (hudFocus || !!session.pending || !!notice);
    },
    padBack() {
      if (!trip) return false;
      const enc = session.pending;
      if (enc) {
        const card = encounterCard(enc, session, clock.gameSeconds);
        travel.answer(card.avoidLabel ? 'avoid' : card.canIgnore ? 'ignore' : 'engage');
        return true;
      }
      if (notice) {
        notice = undefined;
        return true;
      }
      if (hudFocus) {
        hudFocus = false;
        return true;
      }
      return false;
    },
  };
  return travel;
}
