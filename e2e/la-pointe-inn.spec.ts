import { expect, test } from '@playwright/test';

/**
 * La Pointe 1900: the Old Mission Inn is hollow and you can walk in at its door, and the
 * counter inside offers the saloon. Lands on Madeline, stands outside the door by day, walks
 * in and finds the counter's prompt.
 */

interface Inn {
  x: number;
  z: number;
  facing: number;
  depthM: number;
  counters: { x: number; z: number; text: string }[];
}
interface Hooks {
  __glpIslands: {
    land(id: string, k?: number): Promise<string | undefined>;
    building(name: string): Inn | undefined;
    here(): { island?: string; at: { x: number; z: number } };
  };
  __glpFoot: {
    hour(h: number): void;
    teleport(x: number, z: number, y?: number): void;
    state(): { prompt: string | undefined; at: { x: number; y: number; z: number } };
  };
}

test('walks into the Old Mission Inn and finds its bar', async ({ page }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?renderer=null&debug&play&newrun=deckhand');
  await page.waitForFunction(() => '__glpIslands' in window);
  await page.keyboard.press('Escape');
  await page.evaluate(() => (window as unknown as Hooks).__glpFoot.hour(11));
  const why = await page.evaluate(() =>
    (window as unknown as Hooks).__glpIslands.land('island.madeline'),
  );
  expect(why).toBeUndefined();
  await expect
    .poll(async () => page.evaluate(() => (window as unknown as Hooks).__glpIslands.here().island))
    .toBe('island.madeline');

  const inn = await page.evaluate(() =>
    (window as unknown as Hooks).__glpIslands.building('Old Mission Inn'),
  );
  expect(inn).toBeDefined();
  if (!inn) return;
  // Outside, 4 m in front of the door, facing the building.
  const out = inn.depthM / 2 + 4;
  const sx = inn.x + Math.sin(inn.facing) * out;
  const sz = inn.z - Math.cos(inn.facing) * out;
  await page.evaluate(
    ([x, z]) => (window as unknown as Hooks).__glpFoot.teleport(x as number, z as number),
    [sx, sz],
  );
  await page.waitForTimeout(800);
  // Walk in through the door: toward the building, which is its back-ward direction.
  const bearing = ((inn.facing + Math.PI) * 180) / Math.PI;
  await page.evaluate((b) => {
    (window as unknown as { __glpFoot: { face?: (deg: number) => void } }).__glpFoot.face?.(b);
  }, bearing);
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(3500);
  await page.keyboard.up('KeyW');
  const at = await page.evaluate(() => (window as unknown as Hooks).__glpFoot.state().at);
  // Past the front wall, i.e. inside it, along the door's axis.
  const into = (inn.x - at.x) * Math.sin(inn.facing) * -1 + (inn.z - at.z) * Math.cos(inn.facing);
  expect(into, 'walked past the front wall').toBeGreaterThan(-(inn.depthM / 2) + 1.2);

  // At the bar the prompt offers the saloon.
  const c = inn.counters[0];
  expect(c).toBeDefined();
  if (!c) return;
  await page.evaluate(
    ([x, z]) => (window as unknown as Hooks).__glpFoot.teleport(x as number, z as number),
    [c.x, c.z],
  );
  await expect
    .poll(async () => page.evaluate(() => (window as unknown as Hooks).__glpFoot.state().prompt))
    .toBe(c.text);
  expect(errors).toEqual([]);
});
