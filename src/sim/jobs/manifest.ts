import { Rng } from '../../core/rng';
import type { JobsDefs } from './defs';
import { jobDef } from './defs';

export interface ManifestLine {
  table: string;
  good: string;
  /** What the bill says. */
  billed: number;
  /** What is really there (the teamster's mistake makes it differ). */
  actual: number;
}
export interface Manifest {
  job: string;
  day: number;
  lines: ManifestLine[];
}

/** This week's bill of lading: pure in (seed, job, game day). Goods may repeat across lines. */
export function rollManifest(defs: JobsDefs, seed: string, jobId: string, day: number): Manifest {
  const job = jobDef(defs, jobId);
  const m = job.manifest;
  const rng = Rng.fromSeed(`${seed}|job|${jobId}|${day}`);
  const n = rng.int(m.lines[0], m.lines[1]);
  const lines: ManifestLine[] = [];
  for (let i = 0; i < n; i++) {
    const table = rng.pick(m.tables);
    const t = defs.tables.get(table);
    if (!t) throw new Error(`Unknown loot table ${table}`);
    const good = rng.pick(t.crates).good;
    const billed = rng.int(m.billed[0], m.billed[1]);
    const off = rng.chance(m.offChance)
      ? (rng.chance(0.5) ? -1 : 1) * rng.int(m.off[0], m.off[1])
      : 0;
    lines.push({ table, good, billed, actual: Math.max(1, billed + off) });
  }
  return { job: jobId, day, lines };
}

export interface TallyEntry {
  count: number;
  /**
   * "Set a crate aside." Judged on the count entered: the floor's count before the crate went
   * (a plain skim), or, where the floor held more than the bill, what is left after it (a
   * covered skim: the count then still matches the bill, so nobody is short).
   */
  skim?: boolean;
}
export type TallyRefusal = 'lines' | 'tooManySkims' | 'emptyLine';
export interface TallyScore {
  right: number;
  wrong: number;
  perfect: boolean;
  /** Off lines you counted right: the teamster's error, caught. */
  caught: number;
  skims: { line: number; good: string; billed: number; short: boolean; covered: boolean }[];
}

/** Scores a tally sheet; a skimmed line is judged on the count entered. */
export function scoreTally(
  m: Manifest,
  entries: readonly TallyEntry[],
  skimLimit: number,
): { ok: true; score: TallyScore } | { ok: false; reason: TallyRefusal } {
  if (entries.length !== m.lines.length) return { ok: false, reason: 'lines' };
  const skimmed = entries.filter((e) => e.skim).length;
  if (skimmed > skimLimit) return { ok: false, reason: 'tooManySkims' };
  const score: TallyScore = { right: 0, wrong: 0, perfect: false, caught: 0, skims: [] };
  for (let i = 0; i < m.lines.length; i++) {
    const line = m.lines[i];
    const e = entries[i];
    if (!line || !e) return { ok: false, reason: 'lines' };
    if (e.skim && e.count < 1) return { ok: false, reason: 'emptyLine' };
    // A crate pocketed off a surplus line, with the count left at what remains: covered.
    const covered = !!e.skim && line.actual > line.billed && e.count === line.actual - 1;
    const target = covered ? line.actual - 1 : line.actual;
    const right = e.count === target;
    if (right) {
      score.right++;
      if (target !== line.billed) score.caught++;
    } else score.wrong++;
    if (e.skim) {
      score.skims.push({
        line: i,
        good: line.good,
        billed: line.billed,
        short: right && line.actual < line.billed,
        covered: right && covered,
      });
    }
  }
  score.perfect = score.wrong === 0;
  return { ok: true, score };
}
