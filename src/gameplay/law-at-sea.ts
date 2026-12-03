import type { GameContext } from '../modes/context';
import { recentlySpotted } from '../sim/hideouts/life';
import type { Chart } from '../core/coords';
import type { ArenaLand } from '../sim/arena/land';
import { createHelm, steerShips, type SteeredShip, type Traffic } from '../sim/arena/steering';
import { offerKind, searchChance } from '../sim/economy/contraband';
import type { EconomyDefs } from '../sim/economy/defs';
import {
  afterInspection,
  createCutterBrain,
  cutterOrders,
  intentFor,
  stepCutter,
  turnHostile,
  CUTTER_RULES,
  type CutterAction,
  type CutterBrain,
  type CutterIntent,
} from '../sim/law/cutter';
import { tierIn } from '../sim/law/law';
import { wantedTier, tierDef } from '../sim/law/defs';
import { captureOutcome, captureTakes, gameJail, type CaptureOutcome } from '../sim/law/jail';
import {
  hailForecast,
  type CaptureTakes,
  type ForecastLot,
  type HailForecast,
} from '../ui/hud/hail-forecast';
import type { CargoStack } from '../sim/economy/hold';
import { CUTTER_CLASS_ID } from '../sim/law/observers';
import type { Witness } from '../sim/law/witness';
import { damageRigging } from '../sim/sailing/hazards';
import { SHIP_RECORDS, serviceSpeedKn } from '../sim/sailing/ships';
import { elevationFor, leadSolution } from '../sim/combat/ballistics';
import { hullShape } from '../sim/combat/hull';
import type { GameCombat } from './combat';
import type { Detection } from './detection';
import type { Entity } from './ecs';
import type { ShipHazards } from './hazards';
import type { GameLaw } from './law';
import { TUG_ID } from './law-ships';

/**
 * The law at close quarters (plan 06 §5.1, §8.1; Phase 5 piece C). Every law ship on the
 * water with the player (the *Morrill*, the tier-5 tug), in an arena or a zone, has a
 * captain (`sim/law/cutter.ts`). Each sailing tick this module tells him what her lookout
 * sees (piece B's meter), the Wanted where the player is (piece A), how fast the player
 * is going, whether she's in the shallows and how her rigging stands; then carries out
 * what he decides: the hail, the warning shot, a round at the rigging, the search of the
 * hold (confiscation and the crime it is), and the capture, which piece D takes over.
 *
 * In an arena her helm is the arena's. In a zone she sails her timetable until her
 * captain takes an interest; then she's taken off it (`hold`) and steered here. A ship
 * lying at a berth is not in this list: she is in port, and `hold` will not cast her off.
 */

/** Below this tier she's never after you (decided 2026-10-21); she pursues from here. */
export const PURSUES_FROM_TIER = 2;

/** The tug's deputies jump aboard a ship making less than this alongside, knots. */
const TUG_BOARDS_UNDER_KN = 4;

/** A ship forced on the chart keeps the player in sight this long while her meter fills. */
const CHART_SIGHT_GRACE_S = 10;

/** The water a law ship draws too much for, beyond her draft, meters. */
const UNDER_KEEL_M = 0.6;

/** The Morrill's bow gun (`weapons.json`): piece A's ballistics fire her rounds. */
export const CUTTER_GUN = 'weapon.cutter_gun';

/** Law ships the player can meet: by entity id or class. */
export function isLawShip(e: Entity): boolean {
  return e.npc?.classId === CUTTER_CLASS_ID || e.id === TUG_ID;
}

/** Her law id for the events: the *Morrill* or the chartered tug. */
function lawIdOf(e: Entity): 'law.morrill' | 'law.chartered_tug' {
  return e.id === TUG_ID ? 'law.chartered_tug' : 'law.morrill';
}

export interface LawAtSeaDeps {
  ctx: GameContext;
  law: GameLaw;
  detection: Detection;
  player: Entity;
  hazards: ShipHazards;
  economy: EconomyDefs;
  /** The player's speed, knots. */
  playerKn(): number;
  /** The player's Wanted region now. */
  region(): string | undefined;
  /** Where the player is on the world chart frame, for the capture. */
  chartAt(): Chart;
  /** The arena in play: its ships' helms and its land. */
  arena():
    | {
        ships: readonly { entity: Entity; steer: SteeredShip }[];
        land: ArenaLand;
        /** The cutter hunts (forced on the chart or `?cutter=hunt`). */
        hunting: boolean;
      }
    | undefined;
  /** The zone's ships, and taking one off her timetable. */
  zoneShips(): Iterable<Entity>;
  hold(id: string): Entity | undefined;
  /** The zone's land and shoals for a deep-draft helm; undefined in an arena. */
  zoneLand(): ArenaLand | undefined;
  /** A hidden compartment's multiplier on the search (the shipyard's instruments). */
  searchMul(): number;
  notice(text: string): void;
  /**
   * What her hail is likely to cost (heave to or run), shown while she's after you;
   * undefined takes it down.
   */
  forecast?(card: HailForecast | undefined): void;
  /** A shot falling into the water at (x, z): the warning shot and the misses. */
  splash?(x: number, z: number): void;
  /** At least this tier, whatever the region's (the `?cutter=hunt` dev flag). */
  devTier?(): number;
  /**
   * The hideout whose anchorage the player's ship is in, if any (Phase 8 piece F): any
   * pursuit ends there (plan 06 §5.4).
   */
  refuge?(): string | undefined;
  /** A hidden anchorage she's lying up in: the name. Pursuit ends there too. */
  hole?(): string | undefined;
  /**
   * The combat core (Phase 6 piece F): the Morrill's rounds fly on its ballistics. Without
   * it, her fire is Phase 5's dice roll.
   */
  combat?(): GameCombat | undefined;
}

interface Tracked {
  entity: Entity;
  brain: CutterBrain;
  /**
   * Seconds she still has the player in sight from the chart: forced on her there, she
   * saw the ship before the arena's lookout had a meter to fill.
   */
  graceS: number;
  /** A zone ship steered here (off her timetable). */
  steer?: SteeredShip;
  locked: boolean;
}

export interface LawAtSea {
  /** One sailing tick (after the arena's helms, before the ships move). */
  step(dt: number): void;
  /** A law ship's lookout has the player and she's after them: the chart is locked. */
  readonly locked: boolean;
  /** She has taken the player (the arena ends with 'caught'). */
  readonly captured: boolean;
  /** For the dev hook and tests. */
  brains(): { id: string; phase: string; intent: CutterIntent; hails: number; shots: number }[];
  /** A new zone or arena: other ships, other captains. */
  reset(): void;
  /**
   * The player fired on a law ship (Phase 6 piece F): she shoots to sink from now on.
   * Returns false when no such law ship is on the water.
   */
  firedOn(entityId: string): boolean;
  /** Has the player fired on this law ship (by entity id)? Her rounds may sink you then. */
  hostile(entityId: string): boolean;
  /** Law ships steered in a zone (land separation after movement); empty in an arena. */
  steeredLand(): readonly { entity: Entity; steer: SteeredShip; draftM: number }[];
}

export function attachLawAtSea(deps: LawAtSeaDeps): LawAtSea {
  const { ctx, law, detection, hazards } = deps;
  const tracked = new Map<string, Tracked>();
  let captured = false;
  const cutterDraft = SHIP_RECORDS.find((r) => r.id === CUTTER_CLASS_ID)?.draftFullM ?? 3;

  const tierNow = (): number => {
    const region = deps.region();
    const tier = region ? tierIn(law.defs, ctx.state, region) : 0;
    return Math.max(tier, deps.devTier?.() ?? 0);
  };

  const playerShoal = (x: number, z: number): boolean => {
    const arena = deps.arena();
    if (arena) return !!arena.land.isShoal?.(x, z);
    const t = ctx.terrain;
    return !!t && t.contains(x, z) && t.depthAt(x, z) < cutterDraft + UNDER_KEEL_M;
  };

  /**
   * Lays her bow gun and fires (Phase 6 piece F): across the bow, at the rigging with chain,
   * or at the hull with round shot. False when it couldn't (no combat, no solution, loading).
   */
  const playerShape = () => {
    const r = SHIP_RECORDS.find((k) => k.id === (ctx.state.player.ship?.classId ?? ''));
    return r ? hullShape(r) : undefined;
  };
  const layGun = (
    e: Entity,
    aim: 'warning' | 'rigging' | 'hull',
  ): { x: number; z: number } | false => {
    const combat = deps.combat?.();
    const w = combat?.defs.weapons.get(CUTTER_GUN);
    const t = e.transform;
    const pt = deps.player.transform;
    if (!combat || !w || !t || !pt) return false;
    // Laid from where the shot leaves: her bow gun stands well forward of amidships.
    const muzzle = combat.muzzleOf(e, 'bow') ?? { x: t.position.x, y: 3, z: t.position.z };
    let bearing: number;
    let elevation: number | undefined;
    let ammo: string;
    let at: { x: number; z: number };
    if (aim === 'warning') {
      const ahead = 70 + 30 * ctx.rng.next();
      at = {
        x: pt.position.x + Math.sin(pt.heading) * ahead,
        z: pt.position.z - Math.cos(pt.heading) * ahead,
      };
      bearing = Math.atan2(at.x - muzzle.x, -(at.z - muzzle.z));
      const range = Math.hypot(at.x - muzzle.x, at.z - muzzle.z);
      if (range > w.rangeM) return false;
      elevation = elevationFor(range, w.muzzleMs, muzzle.y);
      ammo = 'ammo.warning';
    } else {
      const v = combat.playerVelocity();
      const sol = leadSolution(
        muzzle,
        { x: e.velocity?.x ?? 0, z: e.velocity?.z ?? 0 },
        { x: pt.position.x, z: pt.position.z, vx: v.x, vz: v.z },
        w.muzzleMs,
      );
      if (!sol) return false;
      const range = Math.hypot(pt.position.x - muzzle.x, pt.position.z - muzzle.z);
      if (range > w.rangeM) return false;
      const shape = playerShape();
      const lift =
        aim === 'rigging'
          ? shape
            ? (shape.freeboardM + shape.deckM + shape.topM) / 2
            : 9
          : (shape?.freeboardM ?? 1.5) * 0.6;
      bearing = sol.bearing;
      elevation = sol.elevation + Math.atan2(lift, Math.max(range, 1));
      ammo = aim === 'rigging' ? 'ammo.chain' : 'ammo.round';
      at = { x: pt.position.x, z: pt.position.z };
    }
    if (elevation === undefined) return false;
    const r = combat.fireFrom(e, CUTTER_GUN, ammo, bearing, elevation, 'bow');
    return r.ok ? at : false;
  };

  const witnessOf = (e: Entity): Witness => ({
    id: lawIdOf(e),
    kind: 'cutter',
    name: e.id === TUG_ID ? law.defs.actors.tug.name : law.defs.actors.cutter.name,
    identification: 'person',
  });

  /** The search of the hold: what's found is confiscated, and each kind is its crime. */
  const search = (e: Entity, tier: number): boolean => {
    const region = deps.region();
    const now = ctx.state.environment.clock.gameSeconds;
    const cargo = ctx.state.player.cargo;
    const found: { good: string; qty: number; kind: 'hot' | 'contraband' }[] = [];
    for (let i = cargo.length - 1; i >= 0; i--) {
      const stack = cargo[i];
      if (!stack) continue;
      const kind = offerKind(deps.economy, stack);
      if (!kind) continue;
      const p = searchChance(deps.economy, stack, tier, region, now, deps.searchMul());
      if (ctx.rng.next() >= p) continue;
      found.push({ good: stack.good, qty: stack.qty, kind });
      cargo.splice(i, 1);
    }
    ctx.events.emit('HoldSearched', { by: lawIdOf(e), region: region ?? '', found });
    if (region && law.defs.regionById.has(region)) {
      for (const kind of new Set(found.map((f) => f.kind))) {
        law.commit({
          crime: kind === 'contraband' ? 'crime.contraband' : 'crime.hot_goods',
          region,
          witnesses: [witnessOf(e)],
        });
      }
    }
    const goods = found.map(
      (f) => `${f.qty} CU of ${deps.economy.goods.get(f.good)?.name ?? f.good}`,
    );
    deps.notice(
      found.length > 0
        ? `The boarding officer found ${goods.join(' and ')}, and took it.`
        : 'The boarding officer turned out the hold and found nothing.',
    );
    return found.length > 0;
  };

  /** What heaving to or running from this hail comes to, from the hold and the law now. */
  const forecastFor = (
    e: Entity,
    intent: CutterIntent,
    arrest: boolean,
    tier: number,
  ): HailForecast => {
    const region = deps.region();
    const now = ctx.state.environment.clock.gameSeconds;
    const cargo = ctx.state.player.cargo;
    const jail = gameJail();
    const heat = Math.max(
      region ? (ctx.state.wanted[region]?.heat ?? 0) : 0,
      tierDef(law.defs, tier).minHeat,
    );
    const lots: ForecastLot[] = [];
    for (const stack of cargo) {
      const kind = offerKind(deps.economy, stack);
      if (!kind) continue;
      lots.push({
        name: deps.economy.goods.get(stack.good)?.name ?? stack.good,
        qty: stack.qty,
        kind,
        chance: searchChance(deps.economy, stack, tier, region, now, deps.searchMul()),
      });
    }
    // A find files at once (the cutter is the witness): each kind is its crime's heat.
    const kinds = [...new Set(lots.map((l) => l.kind))].map(
      (k) =>
        law.defs.crimes.get(k === 'contraband' ? 'crime.contraband' : 'crime.hot_goods')?.heat ?? 0,
    );
    const wantedAt = (h: number) => wantedTier(law.defs, h) >= PURSUES_FROM_TIER;
    const least = kinds.length > 0 ? Math.min(...kinds) : 0;
    const most = kinds.reduce((a, b) => a + b, 0);
    const arrestOnFind =
      kinds.length === 0
        ? 'none'
        : wantedAt(heat + least)
          ? 'any'
          : wantedAt(heat + most)
            ? 'all'
            : 'none';
    const after =
      arrestOnFind === 'none'
        ? undefined
        : captureOutcome(law.defs, jail, heat + (arrestOnFind === 'any' ? least : most));
    const purse = ctx.state.player.purse;
    const takesAt = (o: CaptureOutcome, hold: readonly CargoStack[]): CaptureTakes => {
      const t = captureTakes(jail, o.tier, hold, purse, deps.economy);
      return {
        cargoCU: t.cargo.reduce((n, s) => n + s.qty, 0),
        wholeHold: t.cargo.length === hold.length,
        cashCents: t.cashCents,
        purseCents: purse,
      };
    };
    const captureNow = captureOutcome(law.defs, jail, heat);
    return hailForecast({
      by: e.id ?? '',
      name: e.id === TUG_ID ? 'The tug' : 'The Morrill',
      intent,
      arrest,
      tierName: tierDef(law.defs, tier).name,
      lots,
      captureNow,
      takes: takesAt(captureNow, cargo),
      arrestOnFind,
      captureAfterFind: after,
      // Arrested after a find, the lots she found are gone already: say what's left to take.
      takesAfterFind:
        after &&
        takesAt(
          after,
          cargo.filter((s) => !offerKind(deps.economy, s)),
        ),
    });
  };

  const act = (t: Tracked, a: CutterAction, tier: number): void => {
    const by = lawIdOf(t.entity);
    const name = t.entity.id === TUG_ID ? 'The tug' : 'The Morrill';
    switch (a.type) {
      case 'pursuit':
        t.locked = a.locked;
        ctx.events.emit('PursuitChanged', { pursued: a.locked, by });
        break;
      case 'hail':
        ctx.events.emit('CutterHailed', { by, intent: a.intent, arrest: a.arrest });
        deps.forecast?.(forecastFor(t.entity, a.intent, a.arrest, tier));
        deps.notice(
          a.arrest
            ? `${name}: "You're under arrest. Lie to and stand by to be boarded."`
            : a.intent === 'inspect'
              ? `${name} hails: "Heave to for inspection!"`
              : `${name} hails: "Heave to, in the name of the United States!"`,
        );
        break;
      case 'warningShot': {
        // Her bow gun on piece A's ballistics: the round falls where it falls.
        const laid = t.entity.id === TUG_ID ? false : layGun(t.entity, 'warning');
        if (laid) {
          ctx.events.emit('CutterFired', { by, kind: 'warning', hit: false, at: laid });
          deps.notice(`${name} fires a shot across your bow. Heave to, or she'll fire on you.`);
          break;
        }
        // Across the bow: a column of water a few lengths ahead of her.
        const pt = deps.player.transform;
        let at: { x: number; z: number } | undefined;
        if (pt && t.entity.id !== TUG_ID) {
          const ahead = 70 + 30 * ctx.rng.next();
          at = {
            x: pt.position.x + Math.sin(pt.heading) * ahead,
            z: pt.position.z - Math.cos(pt.heading) * ahead,
          };
        }
        ctx.events.emit('CutterFired', { by, kind: 'warning', hit: false, ...(at ? { at } : {}) });
        if (at) deps.splash?.(at.x, at.z);
        deps.notice(
          t.entity.id === TUG_ID
            ? 'A deputy fires a rifle over your bow. Heave to!'
            : `${name} fires a shot across your bow. Heave to, or she'll fire on you.`,
        );
        break;
      }
      case 'fire': {
        // The tug has no gun, only her deputies' rifles: they can't shoot a mast away.
        if (t.entity.id === TUG_ID) {
          ctx.events.emit('CutterFired', { by, kind: 'rigging', hit: a.hit });
          deps.notice("The deputies' rifles crack from the tug's deck.");
          break;
        }
        // Her bow gun on piece A's ballistics: chain at the rigging, or round shot at your
        // hull once you've fired on her. Whether it strikes is the shot's own business.
        const laid = layGun(t.entity, a.aim);
        if (laid) {
          ctx.events.emit('CutterFired', { by, kind: 'rigging', hit: false, aim: a.aim });
          if (a.aim === 'hull' && t.brain.shots <= 1) {
            deps.notice(`${name} runs out her gun and fires on your hull to sink you!`);
          }
          break;
        }
        if (a.aim === 'hull') break;
        const pt = deps.player.transform;
        if (!a.hit) {
          // A miss throws up water close aboard.
          let at: { x: number; z: number } | undefined;
          if (pt) {
            const ang = ctx.rng.next() * Math.PI * 2;
            const off = 25 + 35 * ctx.rng.next();
            at = { x: pt.position.x + Math.cos(ang) * off, z: pt.position.z + Math.sin(ang) * off };
          }
          ctx.events.emit('CutterFired', {
            by,
            kind: 'rigging',
            hit: false,
            ...(at ? { at } : {}),
          });
          if (at) deps.splash?.(at.x, at.z);
        } else {
          const at = pt ? { x: pt.position.x, z: pt.position.z } : undefined;
          ctx.events.emit('CutterFired', { by, kind: 'rigging', hit: true, ...(at ? { at } : {}) });
          damageRigging(hazards.state, a.riggingShare * hazards.cls.riggingHP);
          deps.notice('A shot tears through your rigging!');
        }
        break;
      }
      case 'inspect': {
        const found = search(t.entity, tier);
        for (const next of afterInspection(t.brain, found, tierNow(), PURSUES_FROM_TIER)) {
          if (next.type === 'release') {
            deps.forecast?.(undefined);
            deps.notice(`${name} lets you go on your way.`);
          } else act(t, next, tier);
        }
        break;
      }
      case 'release':
        break;
      case 'capture':
        captured = true;
        deps.forecast?.(undefined);
        ctx.events.emit('PlayerCaptured', {
          by,
          region: deps.region() ?? '',
          how: a.how,
          at: deps.chartAt(),
        });
        deps.notice(
          a.how === 'surrender'
            ? `You heave to under ${name}'s gun and surrender.`
            : `${name}'s boarding party takes your ship.`,
        );
        break;
      case 'gaveUp':
        deps.forecast?.(undefined);
        if (a.why === 'hideout' && !deps.refuge?.() && deps.hole?.()) {
          // No hideout built: a hole in the rocks that only you know, and she loses you.
          deps.notice(`${name} loses you among the rocks of ${deps.hole()}.`);
          break;
        } else if (a.why === 'hideout') {
          const hideout = deps.refuge?.() ?? '';
          deps.notice(`${name} breaks off: you're home.`);
          ctx.events.emit('PursuitEndedAtHideout', { hideout, by });
          // She watched you go in: the place is known (06 §5.4, 09 §8).
          const h = hideout ? ctx.state.hideouts?.[hideout] : undefined;
          if (a.sawIt && h && !recentlySpotted(h, ctx.state.environment.clock.gameSeconds))
            ctx.events.emit('HideoutSpotted', { hideout, by });
          break;
        }
        deps.notice(
          a.why === 'shallows'
            ? `${name} won't risk her keel in the shallows: she stands off and gives it up.`
            : a.why === 'outrun'
              ? `${name} is falling astern: she gives up the chase.`
              : `${name} has lost you.`,
        );
        break;
    }
  };

  const zoneHelm = (e: Entity): SteeredShip | undefined => {
    const record = SHIP_RECORDS.find((r) => r.id === e.npc?.classId);
    const t = e.transform;
    if (!record || !t) return undefined;
    const speedKn = e.npc?.speedKn ?? 0;
    const helm = createHelm(record, t.heading, serviceSpeedKn(record));
    helm.deepDraft = record.id === CUTTER_CLASS_ID;
    helm.speedKn = speedKn;
    return {
      x: t.position.x,
      z: t.position.z,
      vx: e.velocity?.x ?? 0,
      vz: e.velocity?.z ?? 0,
      heading: t.heading,
      lengthM: record.lengthM * record.displayScale,
      helm,
    };
  };

  const traffic: Traffic = { x: 0, z: 0, vx: 0, vz: 0, lengthM: 30 };
  const playerTraffic = (dt: number): Traffic | undefined => {
    const t = deps.player.transform;
    if (!t) return undefined;
    const prev = deps.player.previousTransform ?? t;
    traffic.x = t.position.x;
    traffic.z = t.position.z;
    traffic.vx = (t.position.x - prev.position.x) / Math.max(dt, 1e-6);
    traffic.vz = (t.position.z - prev.position.z) / Math.max(dt, 1e-6);
    return traffic;
  };

  return {
    step(dt) {
      const p = deps.player.transform?.position;
      if (!p || dt <= 0) return;
      const arena = deps.arena();
      const ships: Entity[] = arena ? arena.ships.map((s) => s.entity) : [...deps.zoneShips()];
      const tier = tierNow();
      const seen = new Set<string>();
      for (const e of ships) {
        if (!e.id || !isLawShip(e) || !e.transform) continue;
        seen.add(e.id);
        let t = tracked.get(e.id);
        const watcher = detection.watchers.find((w) => w.observer.id === e.id);
        const t0 = tracked.get(e.id);
        const graced = !!t0 && t0.graceS > 0;
        if (t0) t0.graceS = Math.max(0, t0.graceS - dt);
        const looked = watcher?.awareness ?? 'unaware';
        const awareness =
          graced && (looked === 'unaware' || looked === 'watching') ? 'spotted' : looked;
        const identified = !!watcher?.meter.identified;
        if (!t) {
          const sense = {
            tier,
            inspectsFromTier: law.defs.actors.cutter.inspectsFromTier,
            pursuesFromTier: PURSUES_FROM_TIER,
            // Forced on the chart, she has already seen you.
            awareness: arena?.hunting ? ('spotted' as const) : awareness,
            identified,
          };
          const intent = arena?.hunting ? intentFor(sense) : undefined;
          t = {
            entity: e,
            brain: createCutterBrain(intent ? { hunting: true, intent } : undefined),
            graceS: intent ? CHART_SIGHT_GRACE_S : 0,
            locked: false,
          };
          tracked.set(e.id, t);
        }
        const d = Math.hypot(e.transform.position.x - p.x, e.transform.position.z - p.z);
        const rigging01 = hazards.state.rigging / Math.max(hazards.cls.riggingHP, 1);
        const actions = stepCutter(
          t.brain,
          {
            tier,
            inspectsFromTier: law.defs.actors.cutter.inspectsFromTier,
            pursuesFromTier: PURSUES_FROM_TIER,
            awareness,
            identified,
            player: { x: p.x, z: p.z },
            distanceM: d,
            playerKn: deps.playerKn(),
            playerShoal: playerShoal(p.x, p.z),
            rigging01,
            ...(e.id === TUG_ID ? { boardsUnderKn: TUG_BOARDS_UNDER_KN } : {}),
            ...(!arena && (deps.refuge?.() || deps.hole?.()) ? { refuge: true } : {}),
          },
          dt,
          () => ctx.rng.next(),
          CUTTER_RULES,
        );
        for (const a of actions) act(t, a, tier);

        // Her helm: the arena's, or (in a zone, once she's after you) one of our own.
        const orders = cutterOrders(t.brain);
        const arenaSteer = arena?.ships.find((s) => s.entity === e)?.steer;
        if (arenaSteer) {
          arenaSteer.helm.orders = orders;
          arenaSteer.helm.hunting = orders.mode !== 'course';
        } else if (!t.steer && orders.mode !== 'course') {
          const held = deps.hold(e.id);
          const steer = held ? zoneHelm(held) : undefined;
          if (steer) t.steer = steer;
        }
        if (t.steer) {
          t.steer.helm.orders = orders;
          t.steer.helm.hunting = orders.mode !== 'course';
        }
      }

      // Zone ships off their timetables: steer them here (the arena steers its own).
      const steered = [...tracked.values()].filter((t) => t.steer && seen.has(t.entity.id ?? ''));
      if (!arena && steered.length > 0) {
        const land = deps.zoneLand();
        const player = playerTraffic(dt);
        for (const t of steered) {
          const s = t.steer as SteeredShip;
          const tr = t.entity.transform;
          if (!tr) continue;
          s.x = tr.position.x;
          s.z = tr.position.z;
          s.heading = tr.heading;
        }
        if (land)
          steerShips(
            steered.map((t) => t.steer as SteeredShip),
            player,
            land,
            dt,
          );
        for (const t of steered) {
          const s = t.steer as SteeredShip;
          const e = t.entity;
          if (e.transform) e.transform.heading = s.heading;
          if (e.velocity) {
            e.velocity.x = s.vx;
            e.velocity.z = s.vz;
          }
          if (e.npc) e.npc.speedKn = s.helm.speedKn;
        }
      }
      for (const [id, t] of tracked) {
        if (seen.has(id)) continue;
        if (t.locked) ctx.events.emit('PursuitChanged', { pursued: false, by: lawIdOf(t.entity) });
        if (t.brain.hails > 0) deps.forecast?.(undefined);
        tracked.delete(id);
      }
    },
    get locked() {
      for (const t of tracked.values()) if (t.brain.locked) return true;
      return false;
    },
    get captured() {
      return captured;
    },
    brains() {
      return [...tracked.entries()].map(([id, t]) => ({
        id,
        phase: t.brain.phase,
        intent: t.brain.intent,
        hails: t.brain.hails,
        shots: t.brain.shots,
      }));
    },
    firedOn(entityId) {
      let t = tracked.get(entityId);
      if (!t) {
        const arena = deps.arena();
        const ships: Entity[] = arena ? arena.ships.map((s) => s.entity) : [...deps.zoneShips()];
        const e = ships.find((x) => x.id === entityId && isLawShip(x));
        if (!e) return false;
        t = {
          entity: e,
          brain: createCutterBrain({ hunting: true, intent: 'pursue' }),
          graceS: CHART_SIGHT_GRACE_S,
          locked: false,
        };
        tracked.set(entityId, t);
      }
      turnHostile(t.brain);
      return true;
    },
    hostile(entityId) {
      return !!tracked.get(entityId)?.brain.hostile;
    },
    reset() {
      for (const t of tracked.values()) {
        if (t.locked) ctx.events.emit('PursuitChanged', { pursued: false, by: lawIdOf(t.entity) });
      }
      tracked.clear();
      captured = false;
      deps.forecast?.(undefined);
    },
    steeredLand() {
      if (deps.arena()) return [];
      return [...tracked.values()]
        .filter((t) => t.steer && t.entity.transform)
        .map((t) => {
          const record = SHIP_RECORDS.find((r) => r.id === t.entity.npc?.classId);
          return {
            entity: t.entity,
            steer: t.steer as SteeredShip,
            draftM: record?.draftFullM ?? cutterDraft,
          };
        });
    },
  };
}
