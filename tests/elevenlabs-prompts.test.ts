import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  clampDuration,
  parseGenerationPrompts,
  PROMPTS_PATH,
} from '../tools/audio/elevenlabs/prompts.ts';

describe('ElevenLabs GENERATION-PROMPTS parser', () => {
  const markdown = readFileSync(PROMPTS_PATH, 'utf8');
  const entries = parseGenerationPrompts(markdown);

  it('parses sound-effect entries only (excludes musical section)', () => {
    expect(entries).toHaveLength(132);
  });

  it('parses variant file lists', () => {
    const dirt = entries.find((e) => e.id === 'foot/step-dirt');
    expect(dirt?.files).toEqual(['step-dirt-1', 'step-dirt-2']);
  });

  it('reads loop flag from headings', () => {
    const crickets = entries.find((e) => e.id === 'foot/crickets');
    expect(crickets?.loop).toBe(true);
    expect(crickets?.files).toEqual(['crickets']);
  });

  it('clamps duration to the ElevenLabs API range', () => {
    expect(clampDuration(0.2)).toBe(0.5);
    expect(clampDuration(40)).toBe(30);
    expect(clampDuration(4)).toBe(4);
  });

  it('includes full prompt text', () => {
    const bars = entries.find((e) => e.id === 'foot/bars');
    expect(bars?.prompt).toMatch(/Cell bars rattled/);
    expect(bars?.durationS).toBeCloseTo(1.9, 1);
  });
});
