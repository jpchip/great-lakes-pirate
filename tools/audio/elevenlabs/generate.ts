#!/usr/bin/env node
import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ElevenLabsClient } from '@elevenlabs/elevenlabs-js';
import { ELEVENLABS_MAX_PROMPT_CHARS, ELEVENLABS_MODEL } from './constants.ts';
import { loadPromptEntries, takeCount, type PromptEntry } from './prompts.ts';
import { streamToBuffer } from './stream.ts';
import {
  cacheDirForEntry,
  ensureCacheDir,
  entrySummary,
  loadState,
  saveState,
  shouldGenerate,
} from './state.ts';

const CONCURRENCY = 2;
const MAX_RETRIES = 5;

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function parseArgs(argv: string[]): {
  dryRun: boolean;
  only?: string;
  redo?: string;
} {
  const dryRun = argv.includes('--dry-run');
  const onlyIdx = argv.indexOf('--only');
  const redoIdx = argv.indexOf('--redo');
  const opts: { dryRun: boolean; only?: string; redo?: string } = { dryRun };
  if (onlyIdx >= 0) {
    const id = argv[onlyIdx + 1];
    if (id) opts.only = id;
  }
  if (redoIdx >= 0) {
    const id = argv[redoIdx + 1];
    if (id) opts.redo = id;
  }
  return opts;
}

async function generateTake(
  client: ElevenLabsClient,
  entry: PromptEntry,
  takeIndex: number,
): Promise<void> {
  const dir = ensureCacheDir(entry.id);
  const out = join(dir, `take-${takeIndex}.mp3`);
  let lastErr: unknown;
  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      const response = await client.textToSoundEffects.convert({
        text: entry.prompt,
        modelId: ELEVENLABS_MODEL,
        durationSeconds: entry.durationS,
        promptInfluence: 0.5,
        loop: entry.loop,
        outputFormat: 'mp3_44100_128',
      });
      const body = await response;
      const buf = await streamToBuffer(body);
      writeFileSync(out, buf);
      return;
    } catch (e) {
      lastErr = e;
      const msg = e instanceof Error ? e.message : String(e);
      if (msg.includes('429') || msg.toLowerCase().includes('rate')) {
        await sleep(2000 * (attempt + 1));
        continue;
      }
      if (attempt < MAX_RETRIES - 1) await sleep(1000);
    }
  }
  throw lastErr;
}

async function runPool<T>(items: (() => Promise<T>)[], limit: number): Promise<T[]> {
  const results: T[] = [];
  let i = 0;
  async function worker(): Promise<void> {
    for (;;) {
      const idx = i++;
      if (idx >= items.length) return;
      results[idx] = await items[idx]!();
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
  return results;
}

async function generateEntry(client: ElevenLabsClient, entry: PromptEntry): Promise<void> {
  const n = takeCount(entry);
  const dir = ensureCacheDir(entry.id);
  for (let t = 1; t <= n; t++) {
    const path = join(dir, `take-${t}.mp3`);
    try {
      rmSync(path, { force: true });
    } catch {
      /* absent */
    }
  }
  const jobs = Array.from({ length: n }, (_, i) => () => generateTake(client, entry, i + 1));
  await runPool(jobs, CONCURRENCY);
}

async function main(): Promise<void> {
  const { dryRun, only, redo } = parseArgs(process.argv.slice(2));
  const prompts = loadPromptEntries();
  let state = loadState();

  if (redo) {
    if (!state.entries[redo]) {
      console.error(`elevenlabs: unknown id ${redo}`);
      process.exit(1);
    }
    state.entries[redo]!.status = 'redo';
    saveState(state);
  }

  let queue = prompts.filter((p) => {
    if (only && p.id !== only) return false;
    const st = state.entries[p.id];
    if (!st) return true;
    return shouldGenerate(st, redo === p.id);
  });

  if (queue.length === 0) {
    console.log('elevenlabs: nothing to generate');
    console.log(entrySummary(state));
    return;
  }

  if (dryRun) {
    let seconds = 0;
    let takes = 0;
    for (const e of queue) {
      const n = takeCount(e);
      takes += n;
      seconds += e.durationS * n;
    }
    console.log(
      `elevenlabs: dry-run ${queue.length} entries, ${takes} takes, ~${seconds.toFixed(0)} s of audio`,
    );
    for (const e of queue) console.log(`  ${e.id} (${takeCount(e)} takes × ${e.durationS}s)`);
    return;
  }

  if (!process.env['ELEVENLABS_API_KEY']) {
    console.error('elevenlabs: ELEVENLABS_API_KEY not set (use .env via --env-file-if-exists)');
    process.exit(1);
  }

  const client = new ElevenLabsClient();
  console.log(`elevenlabs: generating ${queue.length} entries…`);

  for (const entry of queue) {
    if (entry.prompt.length > ELEVENLABS_MAX_PROMPT_CHARS) {
      console.error(
        `  ${entry.id}: prompt is ${entry.prompt.length} chars (max ${ELEVENLABS_MAX_PROMPT_CHARS}); shorten the > line in GENERATION-PROMPTS.md`,
      );
      process.exitCode = 1;
      continue;
    }
    try {
      console.log(`  ${entry.id} …`);
      await generateEntry(client, entry);
      state = loadState();
      state.entries[entry.id] = {
        ...state.entries[entry.id],
        status: 'generated',
        takes: takeCount(entry),
        generatedAt: new Date().toISOString(),
        prompt: entry.prompt,
      };
      saveState(state);
    } catch (e) {
      console.error(`  ${entry.id} failed: ${e instanceof Error ? e.message : String(e)}`);
      process.exitCode = 1;
    }
  }

  console.log('elevenlabs: done');
  console.log(entrySummary(loadState()));
}

main();
