import { z } from 'zod';
import { idOf } from './common';
import { geoSchema } from './zones';

/**
 * Odd little encounters in quiet corners of the map (`oddities.json`): a place with
 * nothing in it, a sky it waits for, and what it does when you are there. Today there is
 * one: the creature of the Cat Island cove, on a full-moon night.
 */
export const oddityRulesSchema = z.object({
  /** The moon's lit fraction, at least. */
  minIllumination: z.number().min(0).max(1),
  /** The sun this far below the horizon, degrees (negative). */
  sunBelowDeg: z.number().max(0),
  /** The moon this far above the horizon, degrees. */
  moonAboveDeg: z.number(),
  /** Cloud cover at most (you have to see the moon), 0-1. */
  cloudMax: z.number().min(0).max(1),
  /** Rain at most, 0-1. */
  rainMax: z.number().min(0).max(1),
  /** Real seconds sitting still on the oars before he surfaces. */
  waitS: z.number().positive(),
  /** Slower than this, m/s, counts as sitting still. */
  stillMs: z.number().positive(),
  /** Game days the funk lasts. */
  funkDays: z.number().positive(),
  /** The funk deepens with each meeting, up to this level. */
  maxLevel: z.number().int().positive(),
  /** Rowing pull multiplier at each level (the one thing it does). */
  rowMul: z.array(z.number().positive()).min(1),
  /** Gull-call multiplier at each level. */
  gullMul: z.array(z.number().positive()).min(1),
  /** Gulls drawn circling you at each level (at most 8). */
  gulls: z.array(z.number().int().min(0).max(8)).min(1),
  /** Labels for each level. */
  labels: z.array(z.string().min(1)).min(1),
});

export const oddityDefSchema = z.object({
  id: idOf('oddity'),
  name: z.string().min(1),
  zone: idOf('zone'),
  island: idOf('island'),
  /** The middle of the spot. */
  at: geoSchema,
  /** How far from the middle both the anchor and the boat may be, real meters. */
  radiusM: z.number().positive(),
  /** The scene played, and the paper item run after. */
  event: idOf('event'),
  /** The scene on a later meeting. */
  againEvent: idOf('event'),
  paperEvent: idOf('event'),
});
export type OddityDef = z.infer<typeof oddityDefSchema>;

export const oddityFileSchema = z
  .object({
    rules: oddityRulesSchema,
    oddities: z.array(oddityDefSchema).min(1),
  })
  .superRefine((file, ctx) => {
    const ids = new Set<string>();
    for (const o of file.oddities) {
      if (ids.has(o.id)) ctx.addIssue({ code: 'custom', message: `duplicate ${o.id}` });
      ids.add(o.id);
    }
    const n = file.rules.maxLevel;
    for (const key of ['rowMul', 'gullMul', 'gulls', 'labels'] as const) {
      if (file.rules[key].length < n) {
        ctx.addIssue({ code: 'custom', message: `${key} needs an entry per level (${n})` });
      }
    }
  });
export type OddityFile = z.infer<typeof oddityFileSchema>;
