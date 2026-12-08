#!/usr/bin/env node
import { createReadStream, existsSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyEntry, markKept, markRedo } from './apply.ts';
import { loadPromptEntries, takeCount } from './prompts.ts';
import {
  cacheDirForEntry,
  entrySummary,
  listTakeFiles,
  loadState,
  PUBLIC_AUDIO,
  saveState,
} from './state.ts';

const DIR = join(fileURLToPath(import.meta.url), '..');
const HTML = join(DIR, 'review.html');
const PORT = Number(process.env['PORT'] ?? 3847);

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function json(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

function serveFile(res: ServerResponse, path: string, type: string): void {
  if (!existsSync(path)) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  res.writeHead(200, { 'Content-Type': type });
  createReadStream(path).pipe(res);
}

function apiEntries(): unknown {
  const prompts = loadPromptEntries();
  const state = loadState();
  const entries = prompts.map((p) => {
    const st = state.entries[p.id] ?? { status: 'pending' };
    const takes = st.takes ?? takeCount(p);
    const takeFiles = listTakeFiles(p.id);
    const takeUrls = takeFiles.map((f) => {
      const n = f.match(/^take-(\d+)\.mp3$/)?.[1];
      return `/audio/take/${encodeURIComponent(p.id)}/${n}`;
    });
    return {
      id: p.id,
      category: p.category,
      files: p.files,
      prompt: st.prompt ?? p.prompt,
      status: st.status,
      takes,
      takeUrls,
      choices: st.choices,
      loop: p.loop,
      durationS: p.durationS,
    };
  });
  return { entries, summary: entrySummary(state) };
}

async function handlePost(path: string, req: IncomingMessage, res: ServerResponse): Promise<void> {
  const body = JSON.parse(await readBody(req)) as {
    id?: string;
    choices?: Record<string, number | 'current'>;
  };
  if (!body.id) {
    json(res, 400, { error: 'missing id' });
    return;
  }
  const entry = loadPromptEntries().find((p) => p.id === body.id);
  if (!entry) {
    json(res, 404, { error: 'unknown id' });
    return;
  }
  const state = loadState();
  const prompt = state.entries[body.id]?.prompt ?? entry.prompt;

  if (path === '/api/keep') {
    markKept(body.id);
    json(res, 200, { message: 'Marked as kept' });
    return;
  }
  if (path === '/api/redo') {
    markRedo(body.id);
    json(res, 200, {
      message: 'Marked for regenerate — run npm run audio:eleven -- --redo ' + body.id,
    });
    return;
  }
  if (path === '/api/apply') {
    if (!body.choices) {
      json(res, 400, { error: 'missing choices' });
      return;
    }
    const result = applyEntry(entry, body.choices, prompt, state);
    const msg = [
      result.built.length ? `built: ${result.built.join(', ')}` : '',
      result.skipped.length ? `kept: ${result.skipped.join(', ')}` : '',
      ...result.errors,
    ]
      .filter(Boolean)
      .join(' · ');
    json(res, result.ok ? 200 : 500, {
      message: msg || 'Applied',
      ...result,
    });
    return;
  }
  json(res, 404, { error: 'not found' });
}

createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://127.0.0.1:${PORT}`);
  try {
    if (req.method === 'GET' && url.pathname === '/') {
      serveFile(res, HTML, 'text/html; charset=utf-8');
      return;
    }
    if (req.method === 'GET' && url.pathname === '/api/entries') {
      json(res, 200, apiEntries());
      return;
    }
    if (req.method === 'GET' && url.pathname.startsWith('/audio/current/')) {
      const rest = url.pathname.slice('/audio/current/'.length);
      const path = join(PUBLIC_AUDIO, rest);
      if (!path.startsWith(PUBLIC_AUDIO) || extname(path) !== '.ogg') {
        res.writeHead(400);
        res.end();
        return;
      }
      serveFile(res, path, 'audio/ogg');
      return;
    }
    if (req.method === 'GET' && url.pathname.startsWith('/audio/take/')) {
      const parts = url.pathname.split('/').filter(Boolean);
      const id = decodeURIComponent(parts[2] ?? '');
      const take = parts[3];
      if (!id || !take || !/^\d+$/.test(take)) {
        res.writeHead(400);
        res.end();
        return;
      }
      const path = join(cacheDirForEntry(id), `take-${take}.mp3`);
      serveFile(res, path, 'audio/mpeg');
      return;
    }
    if (req.method === 'POST' && url.pathname.startsWith('/api/')) {
      await handlePost(url.pathname, req, res);
      return;
    }
    res.writeHead(404);
    res.end('Not found');
  } catch (e) {
    json(res, 500, { error: e instanceof Error ? e.message : String(e) });
  }
}).listen(PORT, '127.0.0.1', () => {
  console.log(`audio review: http://127.0.0.1:${PORT}/`);
});

// Touch state file so merge runs on first open.
if (!existsSync(join(DIR, 'state.json'))) {
  saveState({ version: 1, entries: {} });
}
