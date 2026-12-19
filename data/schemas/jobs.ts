import { z } from 'zod';
import { idOf } from './common';
import { WITNESS_KINDS } from './law';

/**
 * Winter warehouse jobs (plan 18; `jobs.json`): honest work at a company warehouse while a
 * harbor is frozen in. A shift is a tally sheet and a skip in time; the work teaches the
 * rounds, the stock and the latch, and skimming earns the foreman's suspicion and a report
 * to the law that lands at ice-out. Every number here is a first draft (⚑ in the plan).
 */

export const SUSPICION_WORDS = ['trusted', 'counting', 'docked', 'letGo'] as const;
export type SuspicionWord = (typeof SUSPICION_WORDS)[number];

const int = z.number().int();
const nn = int.nonnegative();
const intRange = z
  .tuple([int, int])
  .refine(([a, b]) => a <= b, { message: 'range is [min, max] with min <= max' });
const monthDay = z.object({
  /** 0-based, as in `ice.json`. */
  month: int.min(0).max(11),
  day: int.min(1).max(31),
});

export const jobDefSchema = z.object({
  id: idOf('job'),
  name: z.string().min(1),
  port: idOf('port'),
  district: idOf('district'),
  /** The company that employs you; absent: port Standing only, no grudge. */
  employer: idOf('company').optional(),
  foreman: z.object({ name: z.string().min(1) }),
  /** Layout building ids the job covers. */
  buildings: z.array(z.string().regex(/^[a-z0-9_]+$/)).min(1),
  /** The watchman posts whose rounds you learn. */
  posts: z.array(z.string().regex(/^post\./)).min(1),
  /** The foreman's counter mark, outside the door. */
  mark: z.string().regex(/^shop\.[a-z0-9_]+$/),
  /** The side door the bolt is slipped on (`<building>.door<n>`). */
  doorForLatch: z.string().regex(/^[a-z0-9_]+\.door\d+$/),
  cacheMark: z
    .string()
    .regex(/^job\.cache\.[a-z0-9_]+$/)
    .optional(),
  pickupMark: z
    .string()
    .regex(/^job\.pickup\.[a-z0-9_]+$/)
    .optional(),
  stackMark: z
    .string()
    .regex(/^job\.stack\.[a-z0-9_]+$/)
    .optional(),
  wageCents: int.positive(),
  /** Most lines you can skim in a shift. */
  skimPerShift: int.min(0).max(3),
  perk: z.object({ background: idOf('background'), cents: nn }).optional(),
  manifest: z.object({
    tables: z.array(idOf('loot')).min(1),
    lines: intRange,
    billed: intRange,
    /** Chance a line is off from its bill (the teamster's mistake). */
    offChance: z.number().min(0).max(1),
    /** How far off, either way. */
    off: intRange,
  }),
});
export type JobDef = z.infer<typeof jobDefSchema>;

export const jobsFileSchema = z
  .object({
    /** Game hours: a shift starts in [startFrom, startUntil], ends at endAt; the warehouse locks at locksAt. */
    hours: z.object({
      startFrom: z.number(),
      startUntil: z.number(),
      endAt: z.number(),
      locksAt: z.number(),
    }),
    pay: z.object({
      perfectCents: nn,
      teamsterCents: nn,
      wrongLineCents: nn,
      raise: z.object({ afterHonest: int.positive(), cents: nn }),
      carryCrateCents: nn,
    }),
    /** The on-foot carry stage (plan 18 section 5.2 step 6). */
    carry: z
      .object({
        crates: int.positive(),
        /** Seconds F is held at the side door to slip the bolt. */
        boltS: z.number().positive(),
        /** Walking this far from the side door while the bolt waits ends the stage. */
        leaveM: z.number().positive(),
      })
      .default({ crates: 4, boltS: 1.5, leaveM: 6 }),
    standing: z.object({ company: nn, port: nn, portEvery: int.positive(), companyCap: nn }),
    knowledge: z.object({
      rounds: int.positive(),
      stock: int.positive(),
      /** A carried shift counts for this many. */
      carriedWeight: int.positive(),
      /** Game days after the window closes that it still holds. */
      expireDays: nn,
    }),
    suspicion: z.object({
      words: z
        .array(
          z.object({ word: z.enum(SUSPICION_WORDS), min: z.number(), text: z.string().min(1) }),
        )
        .min(1),
      skim: z.number().nonnegative(),
      furtherSkim: z.number().nonnegative(),
      smallLine: z.object({ billedAtMost: int, add: z.number().nonnegative() }),
      shortMul: z.number().min(0).max(1),
      countingMul: z.number().min(1),
      dockedWageMul: z.number().min(0).max(1),
      burglary: z.number().nonnegative(),
      latchExtra: z.number().nonnegative(),
      honestDrop: z.number().nonnegative(),
      teamsterDrop: z.number().nonnegative(),
      surplus: z.object({ skim: z.number().nonnegative(), recountMul: z.number().min(0).max(1) }),
      recountDivisor: z.number().positive(),
      reportAt: z.number().positive(),
      fireAt: z.number().positive(),
      hushBelow: z.number().positive(),
      namesYouAt: z.number().positive(),
    }),
    lost: z.object({
      heat: z.number().min(0).max(1),
      claimDays: nn,
      foundSuspicion: z.number().nonnegative(),
    }),
    consequences: z.object({
      crime: idOf('crime'),
      witnessKind: z.enum(WITNESS_KINDS),
      fire: z.object({ grudge: z.number().nonnegative(), standing: z.number().max(0) }),
      makeGood: z.object({ mul: z.number().positive(), drop: z.number().nonnegative() }),
      refuse: z.object({
        wantedTier: int.positive(),
        grudge: z.number().positive(),
        /** Feud stages (`FEUD_STAGES`) at which a feuding company won't hire you. */
        feudStages: z.array(z.string()),
      }),
    }),
    batchWageMul: z.number().min(0).max(1),
    /** Dec 20 – Mar 31 when the harbor never closes. */
    mildWinter: z.object({ from: monthDay, to: monthDay }).optional(),
    jobs: z.array(jobDefSchema).min(1),
  })
  .superRefine((f, ctx) => {
    const bad = (message: string) => ctx.addIssue({ code: 'custom', message });
    const ids = new Set<string>();
    const marks = new Set<string>();
    for (const j of f.jobs) {
      if (ids.has(j.id)) bad(`duplicate job ${j.id}`);
      ids.add(j.id);
      if (marks.has(j.mark)) bad(`${j.id}: mark ${j.mark} used twice`);
      marks.add(j.mark);
      if (!j.buildings.includes(j.doorForLatch.split('.')[0] ?? '')) {
        bad(`${j.id}: doorForLatch ${j.doorForLatch} is not on one of its buildings`);
      }
      if (j.skimPerShift > j.manifest.lines[0])
        bad(`${j.id}: skimPerShift exceeds the fewest lines`);
    }
    const h = f.hours;
    if (!(h.startFrom <= h.startUntil && h.startUntil < h.endAt && h.endAt <= h.locksAt)) {
      bad('hours must run startFrom <= startUntil < endAt <= locksAt');
    }
    const w = f.suspicion.words;
    if (w[0]?.min !== 0) bad('suspicion words must start at 0');
    for (let i = 1; i < w.length; i++) {
      if ((w[i]?.min ?? 0) <= (w[i - 1]?.min ?? 0)) bad('suspicion words must ascend');
    }
  });
export type JobsFile = z.infer<typeof jobsFileSchema>;
/** Everything in the file but the jobs themselves. */
export type JobsRules = Omit<JobsFile, 'jobs'>;
