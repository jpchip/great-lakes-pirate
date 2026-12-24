import { z } from 'zod';
import { idOf } from './common';

/**
 * The hired crew (plan 05 §28; decided 2026-12-20). From the T2 a captain may hire a crew of
 * green, seasoned or veteran hands: optional, paid a wage a hand a game day and fed
 * provisions, and gone if either lapses. What a grade is worth is one row of numbers, and
 * `solo` is what you get with no crew at all (a T1, or a T2 or T3 that never hired one).
 */

/** What a crew (or none) does to the ship's work. Multipliers on today's value unless noted. */
export const crewEffectSchema = z.object({
  /** On the hull's sail-change time. */
  sailChangeMul: z.number().positive(),
  /** On the boarding party's strength. */
  boardingMul: z.number().positive(),
  /** Air for a dive, minutes. */
  diveAirMin: z.number().positive(),
  /** On the yard's repair hours. */
  yardRepairHoursMul: z.number().positive(),
  /** What a kit at sea gives back (share of a pool), and the most kits can mend it to. */
  kitShare: z.number().min(0).max(1),
  kitCap: z.number().min(0).max(1),
  /** On how far contacts, shoals and lights are seen. */
  lookoutMul: z.number().positive(),
  /** The share of the night's lost sight the lookouts win back: 0 (none) to 1 (as by day). */
  lookoutNight: z.number().min(0).max(1),
  /** Chance a search or a rival hears of your smuggling from the crew, 0 to 1. */
  leakChance: z.number().min(0).max(1),
  /** On the speed and rigging damage lost to carrying canvas in a gale. */
  galeStrainMul: z.number().positive(),
  /** On the time hideout and slipway work takes (from the hull's own factor). */
  workTimeMul: z.number().positive(),
});
export type CrewEffect = z.infer<typeof crewEffectSchema>;

export const crewGradeSchema = crewEffectSchema.extend({
  name: z.string().min(1),
  /** Cents a hand a game day. */
  wagePerHandCents: z.number().int().positive(),
  /** What it costs to sign one hand, cents. */
  signingFeeCents: z.number().int().positive(),
});
export type CrewGradeDef = z.infer<typeof crewGradeSchema>;

const gradeNumbers = z.object({
  green: z.number().min(0).max(1),
  seasoned: z.number().min(0).max(1),
  veteran: z.number().min(0).max(1),
});

/** A hand's perk: a line for the roster, and numbers the readers pick up (plan 05 §28.5). */
export const perkSchema = z.object({
  name: z.string().min(1),
  line: z.string().min(1),
  effect: z.record(z.string(), z.number()),
});
export type PerkDef = z.infer<typeof perkSchema>;

/** One saloon's pool of hands for hire. */
export const poolSchema = z.object({
  slots: z.tuple([z.number().int().min(1), z.number().int().min(1)]),
  /** Staggers the refresh day between ports. */
  offsetDays: z.number().min(0),
  /** Weights by grade; 0 means none of that grade drinks here. */
  grades: z.object({
    green: z.number().min(0),
    seasoned: z.number().min(0),
    veteran: z.number().min(0),
  }),
  backgrounds: z.array(z.string().min(1)).min(1),
  /** Perk weights, by perk id. */
  perks: z.record(z.string(), z.number().positive()),
});
export type PoolDef = z.infer<typeof poolSchema>;

export const crewFileSchema = z
  .object({
    /** The store the crew eats: one unit feeds one hand for a game day. */
    provisionsStore: idOf('store'),
    /** Hands by hull tier. */
    hands: z.record(z.string(), z.number().int().positive()),
    /** A crew leaves after this many game days of unpaid wages or empty larders. */
    leaveAfterDays: z.number().positive(),
    /** The warning starts at this many game days. */
    warnAfterDays: z.number().positive(),
    /** A crew that walked off leaves a bad name at the port you left: rehiring there costs more. */
    rehireRepDays: z.number().positive(),
    rehireRepMultiplier: z.number().min(1),
    /** A fresh or free crew starts with this many game days of rations. */
    startingRationDays: z.number().positive(),
    /** The share of wages a winter retainer costs (plan 05 §28.3). */
    retainerShare: z.number().min(0).max(1),
    /** Pools refresh this often, game days (plan 05 §28.5). */
    poolRefreshDays: z.number().positive(),
    /** Game days of experience to reach a grade (cumulative), and what earns it. */
    xp: z.object({
      seasoned: z.number().positive(),
      veteran: z.number().positive(),
      perDay: z.number().nonnegative(),
      perFight: z.number().nonnegative(),
      perStorm: z.number().nonnegative(),
    }),
    /** Chance a new hand of a grade carries a perk, and a second one. */
    perkChance: gradeNumbers,
    secondPerkChance: gradeNumbers,
    /** Chance a level-up adds a perk. */
    levelPerkChance: z.number().min(0).max(1),
    names: z.array(z.string().min(1)).min(8),
    perks: z.record(z.string(), perkSchema),
    /** Most (or least, when negative) a stack of perks may add up to, by effect key. */
    perkCaps: z.record(z.string(), z.number()),
    /** Where a dock rat's tip may come from: one good at one port, rolled with the hand. */
    dockRat: z.object({ ports: z.array(idOf('port')).min(1), goods: z.array(idOf('good')).min(1) }),
    pools: z.record(idOf('port'), poolSchema),
    solo: crewEffectSchema,
    grades: z.object({
      green: crewGradeSchema,
      seasoned: crewGradeSchema,
      veteran: crewGradeSchema,
    }),
  })
  .superRefine((f, ctx) => {
    for (const [port, pool] of Object.entries(f.pools)) {
      if (pool.slots[0] > pool.slots[1])
        ctx.addIssue({ code: 'custom', message: `${port}: slots min exceeds max` });
      const g = pool.grades;
      if (g.green + g.seasoned + g.veteran <= 0)
        ctx.addIssue({ code: 'custom', message: `${port}: no grade weights` });
      for (const id of Object.keys(pool.perks))
        if (!f.perks[id]) ctx.addIssue({ code: 'custom', message: `${port}: unknown perk ${id}` });
    }
  });
export type CrewFile = z.infer<typeof crewFileSchema>;
