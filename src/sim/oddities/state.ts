import { z } from 'zod';

/**
 * The oddities' saved slice (Old Grigg and the funk). Optional in the save: absent, nothing
 * has happened, so no version bump.
 */
export const odditiesStateSchema = z.object({
  grigg: z
    .object({
      /** Times he has surfaced for you. */
      visits: z.number().int().nonnegative(),
      /** The moon cycle of your last meeting: one meeting per full moon. */
      lastLunation: z.number().int().optional(),
      /** You told him he had lovely eyes. */
      sweet: z.boolean().optional(),
      /** The funk on you now. */
      funk: z
        .object({
          level: z.number().int().min(1),
          since: z.number(),
          until: z.number(),
        })
        .optional(),
    })
    .optional(),
});
export type OdditiesState = z.infer<typeof odditiesStateSchema>;
