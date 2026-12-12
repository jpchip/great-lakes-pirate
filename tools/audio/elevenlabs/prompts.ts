import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** One GENERATION-PROMPTS.md entry (sound effects only; music section excluded). */
export type PromptEntry = {
  /** e.g. foot/bars */
  id: string;
  category: string;
  /** Base name from the heading (foot/bars → bars). */
  stem: string;
  /** Output file stems (step-dirt → step-dirt-1, step-dirt-2). */
  files: string[];
  loop: boolean;
  durationS: number;
  prompt: string;
  /** For a sound with no raw folder yet: how Apply should scaffold its sound.json. */
  wiring?: Wiring;
};

export type Wiring = {
  id: string;
  kind: 'oneshot' | 'loop';
  bus: string;
  bundle: string;
};

const HEADING = /^### `([^`]+)`(?: \(loop\))?/;
const FILES_LINE = /^Files: (.+?) · current length /;
const FILES_LINE_MUSIC = /^current length /;
const DURATION = /current length (\d+(?:\.\d+)?) s/;
const WIRING_LINE = /^Wiring: id `([^`]+)` · (oneshot|loop) · bus (\w+) · bundle `([^`]+)`/;
const PROMPT_LINE = /^> (.+)$/;

const MIN_DUR = 0.5;
const MAX_DUR = 30;

export function clampDuration(seconds: number): number {
  return Math.min(MAX_DUR, Math.max(MIN_DUR, seconds));
}

/** Parse sound-effect prompts from markdown; stops before the musical-pieces section. */
export function parseGenerationPrompts(markdown: string): PromptEntry[] {
  const cut = markdown.indexOf('## Musical pieces');
  const body = cut >= 0 ? markdown.slice(0, cut) : markdown;
  const lines = body.split('\n');
  const entries: PromptEntry[] = [];

  let current:
    | (Omit<PromptEntry, 'prompt' | 'durationS' | 'files'> & {
        files?: string[];
        durationS?: number;
        prompt?: string;
        wiring?: Wiring;
      })
    | null = null;

  const flush = (): void => {
    if (!current?.prompt || current.durationS === undefined || !current.files?.length) return;
    entries.push({
      id: current.id,
      category: current.category,
      stem: current.stem,
      files: current.files,
      loop: current.loop,
      durationS: clampDuration(current.durationS),
      prompt: current.prompt,
      ...(current.wiring ? { wiring: current.wiring } : {}),
    });
  };

  for (const line of lines) {
    const heading = HEADING.exec(line);
    if (heading) {
      flush();
      const raw = heading[1] ?? '';
      const loop = /\(loop\)/.test(line);
      const slash = raw.indexOf('/');
      const category = slash >= 0 ? raw.slice(0, slash) : raw;
      const stem = slash >= 0 ? raw.slice(slash + 1) : raw;
      current = { id: raw, category, stem, loop };
      continue;
    }
    if (!current) continue;

    const filesMatch = FILES_LINE.exec(line);
    if (filesMatch) {
      const list = filesMatch[1] ?? '';
      current.files = list.split(',').map((s) => s.trim().replace(/`/g, ''));
      const dur = DURATION.exec(line);
      if (dur) current.durationS = Number(dur[1]);
      continue;
    }

    if (FILES_LINE_MUSIC.test(line)) {
      const dur = DURATION.exec(line);
      if (dur) current.durationS = Number(dur[1]);
      if (!current.files) current.files = [current.stem];
      continue;
    }

    const wiringMatch = WIRING_LINE.exec(line);
    if (wiringMatch) {
      current.wiring = {
        id: wiringMatch[1] ?? '',
        kind: wiringMatch[2] === 'loop' ? 'loop' : 'oneshot',
        bus: wiringMatch[3] ?? 'sfx',
        bundle: wiringMatch[4] ?? '',
      };
      continue;
    }

    const promptMatch = PROMPT_LINE.exec(line);
    if (promptMatch) {
      current.prompt = promptMatch[1] ?? '';
    }
  }
  flush();
  return entries;
}

/** How many ElevenLabs takes to request for this entry. */
export function takeCount(entry: PromptEntry): number {
  return entry.files.length > 1 ? 4 : 3;
}

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
export const PROMPTS_PATH = join(ROOT, 'public', 'assets', 'audio', 'GENERATION-PROMPTS.md');

export function loadPromptEntries(): PromptEntry[] {
  return parseGenerationPrompts(readFileSync(PROMPTS_PATH, 'utf8'));
}
