import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

/**
 * The leak test (plan 17 §4.4): load and unload zones 50 times in a row; the heap and the
 * GPU's geometry and texture counts must stay at where they were after the first ten laps,
 * within 10% (each ten-lap sample against the first). The zones are
 * the sailing water, a harbor, the docks' town and the Apostles, so every kind of zone
 * load is visited; the chart and arena round trips are `bench:transitions`.
 */

interface Hooks {
  __glpZones: {
    enter(id: string, entry?: string, fresh?: boolean): Promise<void>;
    gpu(): { geometries: number; textures: number } | undefined;
    gpuLive(label?: string): unknown;
  };
  gc?: () => void;
}

const ROUNDS = Number(process.env.ROUNDS ?? 50);
const TOLERANCE = 0.1;
const ROUTE: [string, string][] = [
  ['zone.twin_ports', 'east'],
  ['zone.two_harbors', 'east'],
  ['zone.apostles', 'west'],
];

async function heapMb(page: Page): Promise<number> {
  return page.evaluate(async () => {
    const w = window as unknown as Hooks;
    for (let i = 0; i < 3; i++) {
      w.gc?.();
      await new Promise((r) => setTimeout(r, 200));
    }
    const mem = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
    return mem ? mem.usedJSHeapSize / 2 ** 20 : NaN;
  });
}

type Gpu = { geometries: number; textures: number } | undefined;
const gpu = (page: Page): Promise<Gpu> =>
  page.evaluate(() => (window as unknown as Hooks).__glpZones.gpu());

test('50 zone loads and unloads give the memory back', async ({ page }) => {
  const quality = process.env.QUALITY ?? 'medium';
  const body = page.locator('body');
  await page.goto(`/?debug&quality=${quality}&zone=zone.apostles&spawn=-3350,-2450,270`);
  await expect(body).toHaveAttribute('data-mode', 'sailing', { timeout: 120_000 });
  await expect(body).toHaveAttribute('data-terrain', 'loaded', { timeout: 120_000 });

  const visit = async (id: string, entry: string): Promise<void> => {
    await page.evaluate(
      ({ zone, from }) => (window as unknown as Hooks).__glpZones.enter(zone, from, true),
      { zone: id, from: entry },
    );
    await expect(body).toHaveAttribute('data-zone-load', 'done', { timeout: 120_000 });
    await page.waitForTimeout(500);
  };

  // One lap first, so caches and shaders that are meant to stay are in the baseline.
  for (const [id, entry] of ROUTE) await visit(id, entry);
  await page.waitForTimeout(62_000); // the kept-for-a-minute zone lets go
  const heapStart = await heapMb(page);
  const gpuStart = await gpu(page);

  // Start the census of live GPU objects, so what lap's loads leave can be named.
  await page.evaluate(() => (window as unknown as Hooks).__glpZones.gpuLive('baseline'));
  const samples: { round: number; heapMb: number; gpu: Gpu }[] = [];
  for (let round = 1; round <= ROUNDS; round++) {
    await page.evaluate(
      (label) => (window as unknown as Hooks).__glpZones.gpuLive(label),
      `lap ${round}`,
    );
    for (const [id, entry] of ROUTE) await visit(id, entry);
    if (round % 10 === 0)
      samples.push({ round, heapMb: +(await heapMb(page)).toFixed(1), gpu: await gpu(page) });
  }
  await page.waitForTimeout(62_000);
  const heapEnd = await heapMb(page);
  const gpuEnd = await gpu(page);

  const results = {
    quality,
    rounds: ROUNDS,
    zonesLoaded: ROUNDS * ROUTE.length,
    heapMb: { start: +heapStart.toFixed(1), end: +heapEnd.toFixed(1), samples },
    gpu: { start: gpuStart, end: gpuEnd },
    // What is still live, by when it was made, size and origin; 'baseline' ones are expected.
    live: await page.evaluate(() => (window as unknown as Hooks).__glpZones.gpuLive()),
  };
  const text = JSON.stringify(results, null, 2);
  console.log(text);
  writeFileSync(join(import.meta.dirname, `last-run-${quality}.json`), text + '\n');

  // Like with like: every sample is taken straight after a lap's last load, in the same zone
  // and state, so each later one is held to the first (lap 10, once what is meant to stay has
  // loaded) within the plan's 10%. The start and end figures above come from the idle minute
  // before and after, when other things (ships, wakes) are on the water; they are for reading.
  // A leak of one geometry per load (60 per 10 laps) or one texture per load (30) fails this
  // by the second sample.
  expect(samples.length, 'ROUNDS must be 20 or more to compare laps').toBeGreaterThanOrEqual(2);
  const [first, ...later] = samples as [(typeof samples)[number], ...typeof samples];
  const within = (base: number): number => Math.ceil(base * (1 + TOLERANCE));
  for (const sample of later) {
    const at = `at lap ${sample.round} against lap ${first.round}`;
    if (Number.isFinite(first.heapMb)) {
      expect(sample.heapMb, `heap MB ${at}`).toBeLessThanOrEqual(first.heapMb * (1 + TOLERANCE));
    }
    if (first.gpu && sample.gpu) {
      expect(sample.gpu.geometries, `geometries ${at}`).toBeLessThanOrEqual(
        within(first.gpu.geometries),
      );
      expect(sample.gpu.textures, `textures ${at}`).toBeLessThanOrEqual(within(first.gpu.textures));
    }
  }
});
