import type { NightSchooner } from '../../data/schemas/night-schooner';
import { ChartProjection, chartToZone, type Zone, type ZoneFrame } from '../core/coords';
import type { GameContext } from '../modes/context';
import { nightOf } from '../sim/economy/smuggler';
import { addToHold, holdFree } from '../sim/economy/hold';
import { approach, nightSchooner, schoonerDue } from '../sim/economy/night-schooner';
import { SHIP_RECORDS } from '../sim/sailing/ships';
import { cloneTransform, type Entity } from './ecs';
import type { GameEconomy } from './economy';
import type { GameEvents } from './events';
import { createNpcShipEntity } from './npc-ships';

/**
 * The dark schooner in East Bay in play (plan 11 §18.4). On her nights she lies to her anchor
 * with no lamps lit; a lit lantern close by sends her off, and a ship alongside, dark and
 * slow, can speak her mate (F). The scene is an event played in place. Buying the barrels
 * is a smuggler's deal in the law's eyes; asking who they were for charts the island
 * smuggler's anchorage. The rules are pure, in `sim/economy/night-schooner.ts`.
 */

/** Her entity id in the world. */
export const NIGHT_SCHOONER_ENTITY_ID = 'npc.night_schooner';

export interface NightSchoonerControl {
  readonly def: NightSchooner;
  /** Her hull is in the zone now. */
  readonly present: boolean;
  setZone(zone: { id: string; frame: ZoneFrame } | undefined): void;
  /** Brings her in on her nights, sends her off at dawn or when spooked. */
  step(player: { x: number; z: number }): void;
  isHer(entityId: string | undefined): boolean;
  /** F alongside: opens her scene, or says why not. */
  speak(player: { x: number; z: number }, speedKn: number): string | undefined;
  /** HUD chip for her, once the dark hull is in sight. */
  chip(player: { x: number; z: number }, speedKn: number): string | undefined;
  /** Why a scene choice can't be taken now (the hold is full), if it can't. */
  gate(event: string, choice: string): string | undefined;
  /** Dev: where she lies in the loaded zone. */
  readonly anchorage: Zone | undefined;
  dispose(): void;
}

export interface NightSchoonerOptions {
  ctx: GameContext;
  economy: GameEconomy;
  events: Pick<GameEvents, 'fire' | 'scene'>;
  /** The deal is a crime: the law is told (the caller names the witnesses). */
  commitDeal(region: string): void;
  /** Asking charts the island smuggler's anchorage. */
  chartTug(source: string): void;
  notice(text: string): void;
  def?: NightSchooner;
}

const projection = new ChartProjection();

export function attachNightSchooner(opts: NightSchoonerOptions): NightSchoonerControl {
  const { ctx, economy } = opts;
  const def = opts.def ?? nightSchooner();
  const now = (): number => ctx.state.environment.clock.gameSeconds;
  const flags = (): readonly string[] => ctx.state.events?.flags ?? [];
  const record = SHIP_RECORDS.find((r) => r.id === def.classId);
  if (!record) throw new Error(`No ship class ${def.classId}`);

  let anchorage: Zone | undefined;
  let entity: Entity | undefined;
  /** The night she slipped her cable, so she stays gone till the next of her nights. */
  let spookedNight: number | undefined;
  let noticed = false;

  const hide = (): void => {
    if (entity) ctx.world.remove(entity);
    entity = undefined;
  };
  const showBoat = (): void => {
    if (entity || !anchorage) return;
    const heading = (def.anchorage.headingDeg * Math.PI) / 180;
    entity = createNpcShipEntity(record, anchorage.x, anchorage.z, heading, 0);
    entity.id = NIGHT_SCHOONER_ENTITY_ID;
    if (entity.npc) entity.npc.dark = true;
    if (entity.transform) entity.previousTransform = cloneTransform(entity.transform);
    ctx.world.add(entity);
  };
  const distance = (p: { x: number; z: number }): number =>
    anchorage ? Math.hypot(p.x - anchorage.x, p.z - anchorage.z) : Infinity;
  const lit = (): boolean => ctx.state.player.lantern?.lit === true;

  const offResolved = ctx.events.on('EventResolved', (e) => {
    if (e.id !== def.event && e.id !== def.followEvent) return;
    if (e.choice === def.buyChoice) {
      addToHold(ctx.state.player.cargo, {
        good: def.cargo.good,
        qty: def.cargo.cu,
        paidCents: def.cargo.costCents,
      });
      economy.syncLoad();
      opts.commitDeal(def.anchorage.region);
    } else if (e.choice === def.askChoice) {
      opts.chartTug('schooner');
    }
  });
  // She weighs once the scene is put away, whatever was chosen.
  const offClosed = ctx.events.on('EventSceneClosed', (e) => {
    if (e.id === def.event && e.choice === def.askChoice) {
      // He answers, then offers the barrels again.
      const r = opts.events.fire(def.followEvent, undefined, { here: def.anchorage.name });
      if (typeof r !== 'string') return;
    }
    if (e.id !== def.event && e.id !== def.followEvent) return;
    hide();
    // Sheered off: she's gone for the night, and comes back on her next.
    spookedNight = nightOf(now());
  });

  return {
    def,
    get present() {
      return !!entity;
    },
    get anchorage() {
      return anchorage;
    },
    setZone(zone) {
      hide();
      noticed = false;
      anchorage =
        zone && zone.id === def.anchorage.zone
          ? chartToZone(projection.geoToChart(def.anchorage.at), zone.frame)
          : undefined;
    },
    step(player) {
      if (!anchorage) return;
      const t = now();
      const night = nightOf(t);
      if (!schoonerDue(def, t, flags())) {
        if (entity && !opts.events.scene()) hide();
        noticed = false;
        return;
      }
      if (spookedNight === night) return;
      if (!entity) showBoat();
      const a = approach(def, distance(player), 0, lit());
      if (a === 'spooked') {
        spookedNight = night;
        hide();
        noticed = false;
        opts.notice('A dark hull slips her cable and is gone into the night');
      } else if (a !== 'far' && !noticed) {
        noticed = true;
        opts.notice('A dark hull lies inshore. No lights.');
      }
    },
    isHer: (id) => id === NIGHT_SCHOONER_ENTITY_ID,
    speak(player, speedKn) {
      if (!entity) return 'Nothing there but dark water.';
      if (opts.events.scene()) return undefined;
      const a = approach(def, distance(player), speedKn, lit());
      if (a !== 'alongside') {
        return lit() && distance(player) <= def.noticeM
          ? 'Your lantern is lit: nobody answers a lit ship'
          : 'Come alongside the dark hull slowly, and douse your light';
      }
      const r = opts.events.fire(def.event, undefined, { here: def.anchorage.name });
      return typeof r === 'string' ? r : undefined;
    },
    chip(player, speedKn) {
      if (!entity) return undefined;
      const a = approach(def, distance(player), speedKn, lit());
      if (a === 'alongside') return 'F speak the dark schooner';
      if (a === 'near' || a === 'seen')
        return 'The dark schooner: come alongside slowly, lantern doused';
      return undefined;
    },
    gate(event, choice) {
      if ((event !== def.event && event !== def.followEvent) || choice !== def.buyChoice) {
        return undefined;
      }
      const free = holdFree(ctx.state.player.cargo, economy.capacity);
      return free < def.cargo.cu ? `No room in the hold for ${def.cargo.cu} CU` : undefined;
    },
    dispose() {
      offResolved();
      offClosed();
      hide();
    },
  };
}
