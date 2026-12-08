import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPromptEntries, type PromptEntry } from './prompts.ts';

export type EntryStatus = 'pending' | 'generated' | 'accepted' | 'kept' | 'redo';

export type StateEntry = {
  status: EntryStatus;
  takes?: number;
  generatedAt?: string;
  /** Per output file: take index (1-based) or "current". */
  choices?: Record<string, number | 'current'>;
  needsBuild?: boolean;
  prompt?: string;
};

export type GenerationState = {
  version: 1;
  entries: Record<string, StateEntry>;
};

const DIR = dirname(fileURLToPath(import.meta.url));
export const STATE_PATH = join(DIR, 'state.json');
export const CACHE_ROOT = join(DIR, '..', '.cache', 'elevenlabs');

const ROOT = join(DIR, '..', '..', '..');
export const PUBLIC_AUDIO = join(ROOT, 'public', 'assets', 'audio');
export const RAW_AUDIO = join(ROOT, 'raw-assets', 'audio');

export function emptyState(): GenerationState {
  return { version: 1, entries: {} };
}

export function loadState(): GenerationState {
  if (!existsSync(STATE_PATH)) return mergePromptsIntoState(emptyState());
  const parsed = JSON.parse(readFileSync(STATE_PATH, 'utf8')) as GenerationState;
  if (!parsed.entries) parsed.entries = {};
  return mergePromptsIntoState(parsed);
}

export function mergePromptsIntoState(state: GenerationState): GenerationState {
  for (const entry of loadPromptEntries()) {
    if (!state.entries[entry.id]) {
      state.entries[entry.id] = { status: 'pending' };
    }
  }
  return state;
}

export function saveState(state: GenerationState): void {
  writeFileSync(STATE_PATH, JSON.stringify(state, null, 2) + '\n');
}

export function cacheDirForEntry(id: string): string {
  return join(CACHE_ROOT, ...id.split('/'));
}

export function shouldGenerate(entry: StateEntry, redoFlag: boolean): boolean {
  if (redoFlag) return true;
  return entry.status === 'pending' || entry.status === 'redo';
}

export function listTakeFiles(id: string): string[] {
  const dir = cacheDirForEntry(id);
  if (!existsSync(dir)) return [];
  return readdirMp3(dir);
}

function readdirMp3(dir: string): string[] {
  return readdirSync(dir)
    .filter((f) => /^take-\d+\.mp3$/.test(f))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

export function ensureCacheDir(id: string): string {
  const dir = cacheDirForEntry(id);
  mkdirSync(dir, { recursive: true });
  return dir;
}

export function entrySummary(state: GenerationState): Record<EntryStatus, number> {
  const counts: Record<EntryStatus, number> = {
    pending: 0,
    generated: 0,
    accepted: 0,
    kept: 0,
    redo: 0,
  };
  for (const e of Object.values(state.entries)) {
    counts[e.status] += 1;
  }
  return counts;
}

export function filterEntries(
  prompts: PromptEntry[],
  state: GenerationState,
  onlyId?: string,
): PromptEntry[] {
  let list = prompts;
  if (onlyId) list = list.filter((p) => p.id === onlyId);
  return list;
}
