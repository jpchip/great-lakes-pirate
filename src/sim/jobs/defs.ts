import jobsJson from '../../../data/jobs.json';
import lootJson from '../../../data/loot_tables.json';
import {
  lootTablesFileSchema,
  type LootTable,
  type LootTablesFile,
} from '../../../data/schemas/heist';
import {
  jobsFileSchema,
  type JobDef,
  type JobsFile,
  type JobsRules,
} from '../../../data/schemas/jobs';

/** The winter jobs' static definitions (plan 18 §8.1), validated and indexed once. */
export interface JobsDefs {
  rules: JobsRules;
  jobs: readonly JobDef[];
  byId: ReadonlyMap<string, JobDef>;
  byPort: ReadonlyMap<string, readonly JobDef[]>;
  tables: ReadonlyMap<string, LootTable>;
  /** Game days a stocking lasts (the heist's restock period). */
  stockingDays: number;
}

export function compileJobs(file: JobsFile, loot: LootTablesFile): JobsDefs {
  const { jobs, ...rules } = file;
  const tables = new Map(loot.tables.map((t) => [t.id, t]));
  const byPort = new Map<string, JobDef[]>();
  for (const j of jobs) {
    for (const id of j.manifest.tables) {
      const t = tables.get(id);
      if (!t) throw new Error(`${j.id}: unknown loot table ${id}`);
      if (t.crates.length === 0) throw new Error(`${j.id}: loot table ${id} has no crates`);
    }
    byPort.set(j.port, [...(byPort.get(j.port) ?? []), j]);
  }
  return {
    rules,
    jobs,
    byId: new Map(jobs.map((j) => [j.id, j])),
    byPort,
    tables,
    stockingDays: loot.restockDays,
  };
}

let cached: JobsDefs | undefined;
export function gameJobs(): JobsDefs {
  return (cached ??= compileJobs(
    jobsFileSchema.parse(jobsJson),
    lootTablesFileSchema.parse(lootJson),
  ));
}

export function jobDef(defs: JobsDefs, id: string): JobDef {
  const j = defs.byId.get(id);
  if (!j) throw new Error(`Unknown job ${id}`);
  return j;
}

export function jobsAt(defs: JobsDefs, port: string): readonly JobDef[] {
  return defs.byPort.get(port) ?? [];
}
