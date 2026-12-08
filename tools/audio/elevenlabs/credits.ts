import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ELEVENLABS_LICENSE, ELEVENLABS_TOOL } from './constants.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const CREDITS_PATH = join(ROOT, 'CREDITS.md');

const ELEVENLABS_ROW_MARKER = 'ElevenLabs Sound Effects API';

function oggPath(category: string, file: string): string {
  return `\`public/assets/audio/${category}/${file}.ogg\``;
}

/** Move accepted .ogg paths from synthesized rows into the ElevenLabs credits row. */
export function creditAcceptedSounds(paths: { category: string; file: string }[]): void {
  if (paths.length === 0) return;
  let md = readFileSync(CREDITS_PATH, 'utf8');
  const want = new Set(paths.map((p) => oggPath(p.category, p.file)));

  const lines = md.split('\n');
  const out: string[] = [];
  for (const line of lines) {
    if (!line.startsWith('| `public/assets/audio/')) {
      out.push(line);
      continue;
    }
    const stripped = removePathsFromRow(line, want);
    if (stripped) out.push(stripped);
  }
  md = out.join('\n');
  md = ensureElevenLabsRow(md, want);
  writeFileSync(CREDITS_PATH, md);
}

function removePathsFromRow(line: string, remove: Set<string>): string | null {
  const parts = line.split('|');
  if (parts.length < 5) return line;
  const col = parts[1] ?? '';
  const paths = [...col.matchAll(/`public\/assets\/audio\/[^`]+`/g)].map((m) => m[0]);
  const kept = paths.filter((p) => !remove.has(p));
  if (kept.length === paths.length) return line;
  if (kept.length === 0) return null;
  parts[1] = kept.join(', ');
  return parts.join('|');
}

function ensureElevenLabsRow(md: string, add: Set<string>): string {
  const lines = md.split('\n');
  let rowIdx = lines.findIndex((l) => l.includes(ELEVENLABS_ROW_MARKER));
  if (rowIdx < 0) {
    const insert = `|  | Generated with ${ELEVENLABS_TOOL}; processed by \`tools/audio/\` | Great Lakes Pirate contributors | ${ELEVENLABS_LICENSE} |`;
    const headerEnd = lines.findIndex((l) => l.startsWith('| `public/assets/audio/'));
    if (headerEnd >= 0) {
      lines.splice(headerEnd, 0, insert);
      rowIdx = headerEnd;
    } else {
      lines.push(insert);
      rowIdx = lines.length - 1;
    }
  }
  const parts = lines[rowIdx]?.split('|') ?? [];
  if (parts.length < 5) return lines.join('\n');
  const existing = new Set(
    [...(parts[1]?.matchAll(/`public\/assets\/audio\/[^`]+`/g) ?? [])].map((m) => m[0]),
  );
  for (const p of add) existing.add(p);
  parts[1] = ' ' + [...existing].sort().join(', ') + ' ';
  lines[rowIdx] = parts.join('|');
  return lines.join('\n');
}
