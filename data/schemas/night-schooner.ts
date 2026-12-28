import { z } from 'zod';
import { idOf } from './common';

/**
 * The dark schooner in East Bay (plan 11 §18.4): the boat behind Ole Johnson's line on Sand
 * Island, "A schooner lay off East Bay a week back, at night, no lights." A one-off: she
 * lies at anchor with no lamps on some nights, and sells one lot of whiskey cheap to
 * whoever comes alongside dark and slow. Nothing on the chart, in the saloons or in the
 * journal tells of her: talk with Ole is the only way to hear of her.
 */
export const nightSchoonerSchema = z
  .object({
    id: idOf('schooner'),
    boatName: z.string().min(1),
    /** The ship class she's drawn as (ships.json, an NPC class). */
    classId: idOf('ship'),
    anchorage: z.object({
      name: z.string().min(1),
      zone: idOf('zone'),
      region: idOf('region'),
      at: z.object({ lat: z.number(), lon: z.number() }),
      /** Which way her bow lies at anchor, degrees clockwise from north. */
      headingDeg: z.number(),
    }),
    /** She lies there when the sun is this far below the horizon. */
    darkSunDeg: z.number().max(0),
    /** She's there one night in `everyNights`: nights where `nightOf % everyNights === phase`. */
    everyNights: z.number().int().min(2),
    phase: z.number().int().min(0),
    /** You see her hull from this far, meters. */
    noticeM: z.number().positive(),
    /** A lit lantern this close sends her off for the night, meters. */
    spookM: z.number().positive(),
    /** What the mate sells, and what it costs: one lot, once. */
    cargo: z.object({
      good: idOf('good'),
      cu: z.number().int().positive(),
      costCents: z.number().int().positive(),
    }),
    /** The scene that plays alongside (events.json). */
    event: idOf('event'),
    /** What plays after you ask: the mate answers, and the barrels are offered again. */
    followEvent: idOf('event'),
    /** The choice that buys the barrels, and the one that asks who they're for. */
    buyChoice: z.string().min(1),
    askChoice: z.string().min(1),
    /** Flags (set by the scene's outcomes) after which she never comes again. */
    doneFlags: z.array(z.string().min(1)).min(1),
    /** Her tug's smuggler id, charted when you ask. */
    tug: idOf('smuggler'),
  })
  .refine((d) => d.phase < d.everyNights, { message: 'phase must be below everyNights' });

export type NightSchooner = z.infer<typeof nightSchoonerSchema>;
