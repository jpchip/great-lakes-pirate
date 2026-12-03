import { z } from 'zod';
import { idOf } from './common';
import { UPGRADE_CATEGORIES } from './upgrades';

/**
 * Ship classes (plan 02 §12, plan 01 §8). Authored in data units: speeds in game knots
 * (fields end in `Kn`), angles in degrees, times in seconds, lengths in meters. The
 * sailing loader (sim/sailing/ship-class) converts them to SI for the sim.
 */

/** A curve as `[x, y]` points with strictly increasing x; sampled with a smooth spline. */
export const curveSchema = z
  .array(z.tuple([z.number(), z.number()]))
  .min(2)
  .refine(
    (pts) => pts.every((p, i) => i === 0 || p[0] > (pts[i - 1] as [number, number])[0]),
    'Curve x values must strictly increase',
  );

/** Hull sampling for cheap buoyancy (plan 02 §5.1; gameplay/buoyancy), in drawn meters (after `displayScale`). */
const buoyancySchema = z.object({
  /** Bow-to-stern sample span, meters. */
  length: z.number().positive(),
  /** Port-to-starboard sample span, meters. */
  beam: z.number().positive(),
  heavePeriod: z.number().positive(),
  pitchPeriod: z.number().positive(),
  rollPeriod: z.number().positive(),
  damping: z.number().positive(),
});

/**
 * A traffic class's crew and will (plan 07 §5, §8; Phase 6 piece C). `sim/targets/morale`
 * reads it: the meter starts at `moraleBase` and the captain strikes, runs or holds on by
 * it; `flee` is how readily she runs rather than holds her course (0 never, 1 at the first
 * sign of a pirate). Companies never arm their ships (plan 05 §8.2): only the law is armed.
 */
export const combatSchema = z.object({
  /** Hands aboard (plan 07 §8's ranges; the manifest card shows it). */
  crew: z.number().int().positive(),
  armed: z.boolean(),
  /** A class the player can rob (the cutter isn't: she has her own captain). */
  target: z.boolean(),
  /** The morale meter's start, 0–100, before Fame, guns and the situation. */
  moraleBase: z.number().min(0).max(100),
  flee: z.number().min(0).max(1),
  /** Her best speed running from a pirate, knots: a steamer's forced draught. */
  flankKn: z.number().positive().optional(),
  /** The cash box aboard, integer cents, low and high (piece D's looting reads it). */
  cashCents: z.tuple([z.number().int().nonnegative(), z.number().int().nonnegative()]),
});
export type ShipCombat = z.infer<typeof combatSchema>;

const shipBase = {
  id: idOf('ship'),
  name: z.string().min(1),
  /** Who sails it: the player's classes, or traffic (plan 03 §6, Phase 3 piece H). */
  role: z.enum(['player', 'npc']).default('player'),
  /** Player tier (plan 02 §10); traffic classes have none. */
  tier: z.number().int().min(1).max(3).optional(),
  lengthM: z.number().positive(),
  /** Render scale for this class (plan 03 §3.5); 1 for the player's schooners, 0.85 for big freighters. */
  displayScale: z.number().positive(),
  /** Seconds to reach 63% of a higher target speed. */
  accelTau: z.number().positive(),
  /** Seconds to lose 63% of the way to a lower target speed (coasting). */
  decelTau: z.number().positive(),
  /** Turn rate by speed: `[speedKn, degrees per second]` at full rudder (plan 02 §4). */
  turnRateCurve: curveSchema,
  draftEmptyM: z.number().positive(),
  draftFullM: z.number().positive(),
  /** Hold space in cargo units, CU (plan 05 §3, §16.5): T1 20, T2 ~45, T3 ~90. */
  cargoCapacity: z.number().nonnegative(),
  hullHP: z.number().positive(),
  riggingHP: z.number().positive(),
  /** Anchor rode: the deepest water the ship can anchor in, meters (plan 02 §7). */
  anchorRodeM: z.number().positive(),
  buoyancy: buoyancySchema,
  /** How conspicuous the ship is (plan 06). */
  visibilityProfile: z.enum(['low', 'medium', 'high']),
  /**
   * Lookout range as a multiple of the base range (plan 03 §5.2, S8 finding): smoke and
   * size carry further, a low tug less far. The chart's lookout and traffic read it.
   */
  conspicuity: z.number().positive().default(1),
  /**
   * What the ship sounds in fog and when meeting (plan 15 §4.3; Phase 3 piece J): a steam
   * whistle or a sailing vessel's fog horn, and how far it carries, zone meters.
   */
  whistle: z
    .object({
      soundId: z.string().min(1),
      kind: z.enum(['steam', 'horn']),
      rangeM: z.number().positive(),
    })
    .optional(),
  modelId: z.string().min(1),
  /** Lower-detail model ids, nearest first. */
  LODs: z.array(z.string().min(1)),
  /** What a shipyard asks for her new, integer cents (plan 10 §2; player classes). */
  priceCents: z.number().int().positive().optional(),
  /** Only these ports' yards build her; every yard when absent (plan 10 §2). */
  yards: z.array(idOf('port')).min(1).optional(),
  /** Upgrade slots by category (plan 10 §4; player classes). */
  slots: z.record(z.enum(UPGRADE_CATEGORIES), z.number().int().nonnegative()).optional(),
  /** Her crew and will under the guns (plan 07 §5, §8; Phase 6 piece C); traffic classes. */
  combat: combatSchema.optional(),
};

export const sailShipSchema = z.object({
  ...shipBase,
  propulsion: z.literal('sail'),
  hullMaxSpeedKn: z.number().positive(),
  /** Polar curve: `[true wind angle off the bow in degrees, speed factor]` (plan 02 §3.3). */
  polar: curveSchema,
  /** Seconds per sail-level step (plan 02 §3.2; slow for the solo T1). */
  sailChangeTimeS: z.number().positive(),
  /** Long oars for calms (plan 02 §3.6). */
  sweeps: z.boolean(),
  /** Rowing speed with the sweeps out. */
  sweepsKn: z.number().nonnegative(),
  /** Turn rate at full rudder under sweeps alone, degrees per second. */
  sweepsTurnDegS: z.number().nonnegative(),
  /**
   * Speed multiplier at Full in light and moderate airs (topsails; Phase 9 piece G), fading
   * to none between 14 and 18 knots. Set by a fitted upgrade, never in ships.json.
   */
  lightAirMul: z.number().positive().optional(),
});

export const steamShipSchema = z.object({
  ...shipBase,
  propulsion: z.literal('steam'),
  /** Constant engine speed, independent of the wind (plan 02 §10.1). */
  engineSpeedKn: z.number().positive(),
});

export const shipSchema = z
  .discriminatedUnion('propulsion', [sailShipSchema, steamShipSchema])
  .refine((s) => s.draftFullM >= s.draftEmptyM, 'draftFullM must be at least draftEmptyM')
  .refine(
    (s) => (s.role === 'player') === (s.tier !== undefined),
    'Player classes, and only they, have a tier',
  )
  .refine(
    (s) => (s.role === 'player') === (s.priceCents !== undefined && s.slots !== undefined),
    'Player classes, and only they, have a price and upgrade slots',
  )
  .refine(
    (s) => (s.role === 'npc') === (s.combat !== undefined),
    'Traffic classes, and only they, have combat stats',
  )
  .refine(
    (s) => !s.combat || s.combat.cashCents[0] <= s.combat.cashCents[1],
    'cashCents runs low to high',
  )
  .refine(
    (s) => !s.whistle || (s.whistle.kind === 'steam') === (s.propulsion === 'steam'),
    'Steamers blow a steam whistle; sailing vessels a fog horn',
  );

export const shipsFileSchema = z.array(shipSchema);
export type ShipRecord = z.infer<typeof shipSchema>;
export type SailShipRecord = z.infer<typeof sailShipSchema>;
export type SteamShipRecord = z.infer<typeof steamShipSchema>;
