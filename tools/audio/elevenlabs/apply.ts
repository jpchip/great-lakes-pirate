import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ELEVENLABS_LICENSE, ELEVENLABS_TERMS_URL, ELEVENLABS_TOOL } from './constants.ts';
import { creditAcceptedSounds } from './credits.ts';
import {
  cacheDirForEntry,
  loadState,
  RAW_AUDIO,
  saveState,
  type GenerationState,
} from './state.ts';
import type { PromptEntry } from './prompts.ts';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const BUILD = join(ROOT, 'tools', 'audio', 'build.ts');

export type ApplyChoices = Record<string, number | 'current'>;

export type ApplyResult = {
  ok: boolean;
  built: string[];
  skipped: string[];
  errors: string[];
  needsBuild: boolean;
};

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function removeOtherSources(dir: string, keep: string): void {
  for (const name of readdirSync(dir)) {
    if (/^source\./i.test(name) && name !== keep) {
      unlinkSync(join(dir, name));
    }
  }
}

function installSource(
  category: string,
  file: string,
  takePath: string,
  prompt: string,
  entry?: PromptEntry,
): void {
  const dir = join(RAW_AUDIO, category, file);
  if (!existsSync(dir)) {
    // A sound that has no file yet: scaffold its folder from the entry's Wiring line.
    const wiring = entry?.wiring;
    if (!wiring) throw new Error(`missing raw folder ${category}/${file}`);
    mkdirSync(dir, { recursive: true });
    const hints: Record<string, unknown> = {
      id: wiring.id,
      name: file,
      description: entry.prompt.split(/\. [A-Z]/)[0] ?? file,
      kind: wiring.kind,
      bus: wiring.bus,
      ...(wiring.kind === 'loop' ? { loopCrossfadeS: 0 } : {}),
      bundles: [wiring.bundle],
      source: 'source.mp3',
    };
    writeFileSync(join(dir, 'sound.json'), JSON.stringify(hints, null, 2) + '\n');
  }
  const destName = 'source.mp3';
  copyFileSync(takePath, join(dir, destName));
  removeOtherSources(dir, destName);

  const soundPath = join(dir, 'sound.json');
  const sound = JSON.parse(readFileSync(soundPath, 'utf8')) as Record<string, unknown>;
  sound['source'] = destName;
  writeFileSync(soundPath, JSON.stringify(sound, null, 2) + '\n');

  writeFileSync(
    join(dir, 'provenance.json'),
    JSON.stringify(
      {
        source: 'ai',
        tool: ELEVENLABS_TOOL,
        author: 'Great Lakes Pirate contributors',
        reference: prompt,
        prompt,
        date: today(),
        license: ELEVENLABS_LICENSE,
        termsUrl: ELEVENLABS_TERMS_URL,
        attribution: 'Great Lakes Pirate contributors',
        modifications: [],
      },
      null,
      2,
    ) + '\n',
  );
}

function runBuild(dir: string): boolean {
  const run = spawnSync(process.execPath, [BUILD, dir], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 1 << 20,
  });
  if (run.status !== 0) {
    return false;
  }
  return true;
}

export function applyEntry(
  entry: PromptEntry,
  choices: ApplyChoices,
  prompt: string,
  state?: GenerationState,
): ApplyResult {
  const st = state ?? loadState();
  const cache = cacheDirForEntry(entry.id);
  const result: ApplyResult = { ok: true, built: [], skipped: [], errors: [], needsBuild: false };
  const credited: { category: string; file: string }[] = [];

  for (const file of entry.files) {
    const choice = choices[file] ?? 'current';
    if (choice === 'current') {
      result.skipped.push(file);
      continue;
    }
    const takePath = join(cache, `take-${choice}.mp3`);
    if (!existsSync(takePath)) {
      result.errors.push(`${file}: missing take-${choice}.mp3`);
      result.ok = false;
      continue;
    }
    try {
      installSource(entry.category, file, takePath, prompt, entry);
      const dir = join(RAW_AUDIO, entry.category, file);
      if (runBuild(dir)) {
        result.built.push(file);
        credited.push({ category: entry.category, file });
      } else {
        result.needsBuild = true;
        result.errors.push(`${file}: audio build failed (run npm run audio later)`);
        credited.push({ category: entry.category, file });
      }
    } catch (e) {
      result.ok = false;
      result.errors.push(`${file}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  if (credited.length > 0) {
    creditAcceptedSounds(credited);
  }

  const allCurrent = entry.files.every((f) => (choices[f] ?? 'current') === 'current');
  const next: (typeof st.entries)[string] = {
    ...st.entries[entry.id],
    status: allCurrent ? 'kept' : 'accepted',
    choices,
    prompt,
  };
  if (result.needsBuild) next.needsBuild = true;
  st.entries[entry.id] = next;
  saveState(st);
  return result;
}

export function markKept(id: string): void {
  const st = loadState();
  const entry = st.entries[id];
  if (!entry) return;
  entry.status = 'kept';
  saveState(st);
}

export function markRedo(id: string): void {
  const st = loadState();
  const entry = st.entries[id];
  if (!entry) return;
  entry.status = 'redo';
  saveState(st);
}
