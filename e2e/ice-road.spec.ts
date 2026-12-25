import { expect, test, type Page } from '@playwright/test';
import { clearStartingPort } from './helpers';

/**
 * Phase 9 piece M (plan 11 §18.3 criterion 11): on the ice and in the cold. Frozen in at
 * Bayfield's city dock in February, the captain goes down onto the ice road, puts the hand
 * sled down by the ship, loads it from the hold, hauls it across to La Pointe and sells the
 * load at the trading post; walking leaves prints in the snow; thin ice cracks, groans and
 * gives way, and holding F hauls you out soaked; at no warmth left, health goes.
 */

interface ColdState {
  warmth: number;
  wet: number;
  stage: string;
  onIce: boolean;
  thin: string;
  climbLeftS: number | undefined;
  sled: { cu: number; hitched: boolean } | undefined;
  prints: number;
  road: number | undefined;
}

interface Hooks {
  __glpFoot: {
    dock(key: string): boolean;
    land(): Promise<string | undefined>;
    refusal(): string | undefined;
    interact(): void;
    state(): {
      active: boolean;
      prompt: string | undefined;
      swimming: boolean;
      grounded: boolean;
      surface: string;
      at: { x: number; y: number; z: number };
    };
    save(): Promise<void>;
  };
  __glpIce: { skipTo(iso: string): string };
  __glpCold: {
    state(): ColdState;
    road(): { open: boolean; marked: boolean; lengthM: number; markers: number } | undefined;
    toRoad(): Promise<string | undefined>;
    toShip(side?: number): void;
    walk(t: number, offM?: number): boolean;
    thin(cm?: number): void;
    warmth(v: number, wet?: number): void;
    purse(): number;
    health(): number;
  };
}

/** Runs `fn` in the page with the hooks (a plain function: it's sent as its source). */
const hooks = <T>(page: Page, fn: (w: Hooks) => T): Promise<Awaited<T>> =>
  page.evaluate(`(${fn.toString()})(window)`) as Promise<Awaited<T>>;
const cold = (page: Page) => hooks(page, (w) => w.__glpCold.state());
const prompt = (page: Page) => hooks(page, (w) => w.__glpFoot.state().prompt);

test('the ice road: a sled of the hold to La Pointe, tracks, thin ice and the cold', async ({
  page,
}) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?renderer=null&debug&play&newrun=deckhand');
  await page.waitForFunction(() => '__glpFoot' in window && '__glpCold' in window);
  await expect
    .poll(() => hooks(page, (w) => w.__glpFoot.dock('bayfield_city')), { timeout: 60_000 })
    .toBe(true);
  await hooks(page, (w) => w.__glpIce.skipTo('1901-02-05'));
  const road = await hooks(page, (w) => w.__glpCold.road());
  expect(road?.open).toBe(true);
  expect(road?.marked).toBe(true);
  expect(road?.markers).toBeGreaterThan(5);

  await hooks(page, (w) => void w.__glpFoot.land());
  await expect.poll(() => hooks(page, (w) => w.__glpFoot.state().active)).toBe(true);
  expect(await hooks(page, (w) => w.__glpCold.toRoad())).toBeUndefined();
  await expect.poll(async () => (await cold(page)).onIce).toBe(true);

  // The hand sled down beside her, and loaded from the hold.
  await hooks(page, (w) => w.__glpCold.toShip(1));
  await expect.poll(() => prompt(page)).toBe('Put the hand sled down on the ice');
  await hooks(page, (w) => w.__glpFoot.interact());
  await expect.poll(() => prompt(page)).toMatch(/^Load the sled from the hold/);
  await hooks(page, (w) => w.__glpFoot.interact());
  // The picker: fill her with the most valuable, and done.
  await page.getByTestId('sled-fill').click();
  await expect.poll(async () => (await cold(page)).sled?.cu).toBe(3);
  await page.getByTestId('sled-close').click();
  await expect(page.getByTestId('sled-dialog')).toHaveCount(0);

  // Walking on the snow-covered ice leaves prints, and the cold bites.
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(2500);
  await page.keyboard.up('KeyW');
  const walked = await cold(page);
  expect(walked.prints).toBeGreaterThan(0);
  expect(walked.warmth).toBeLessThan(100);

  // Across to La Pointe, and the load sold at the trading post.
  const purse = await hooks(page, (w) => w.__glpCold.purse());
  for (const t of [0.25, 0.5, 0.75, 0.99]) {
    await page.evaluate((at) => (window as unknown as Hooks).__glpCold.walk(at), t);
    await page.waitForTimeout(200);
  }
  await expect.poll(() => prompt(page)).toBe("Sell the sled's load at La Pointe's trading post");
  await hooks(page, (w) => w.__glpFoot.interact());
  await expect.poll(async () => (await cold(page)).sled?.cu).toBe(0);
  expect(await hooks(page, (w) => w.__glpCold.purse())).toBeGreaterThan(purse);

  // Thin ice off the road: it cracks, groans and gives way; F hauls you out, soaked.
  await page.evaluate(() => (window as unknown as Hooks).__glpCold.walk(0.5, 30));
  await hooks(page, (w) => w.__glpCold.thin(6));
  await page.keyboard.down('KeyW');
  await expect
    .poll(async () => (await cold(page)).climbLeftS, { timeout: 30_000 })
    .toBeGreaterThan(0);
  await page.keyboard.up('KeyW');
  await expect(page.getByTestId('foot-banner')).toContainText('Through the ice');
  await page.keyboard.down('KeyF');
  await expect.poll(async () => (await cold(page)).climbLeftS, { timeout: 15_000 }).toBeUndefined();
  await page.keyboard.up('KeyF');
  await hooks(page, (w) => w.__glpCold.thin(undefined));
  const out = await cold(page);
  expect(out.wet).toBeGreaterThan(0.9);
  expect(await hooks(page, (w) => w.__glpFoot.state().swimming)).toBe(false);

  // No warmth left: the warning shows and health goes.
  const health = await hooks(page, (w) => w.__glpCold.health());
  await hooks(page, (w) => w.__glpCold.warmth(0, 1));
  await expect(page.getByTestId('foot-warmth')).toBeVisible();
  await expect.poll(() => hooks(page, (w) => w.__glpCold.health())).toBeLessThan(health);
  expect(errors).toEqual([]);
});

test('a reload out on the ice wakes you on the ice, not in the water off the dock', async ({
  page,
}) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?renderer=null&debug&play&newrun=deckhand');
  await page.waitForFunction(() => '__glpFoot' in window && '__glpCold' in window);
  await expect
    .poll(() => hooks(page, (w) => w.__glpFoot.dock('bayfield_city')), { timeout: 60_000 })
    .toBe(true);
  await hooks(page, (w) => w.__glpIce.skipTo('1901-02-05'));
  expect((await hooks(page, (w) => w.__glpCold.road()))?.marked).toBe(true);
  await hooks(page, (w) => void w.__glpFoot.land());
  await expect.poll(() => hooks(page, (w) => w.__glpFoot.state().active)).toBe(true);
  expect(await hooks(page, (w) => w.__glpCold.toRoad())).toBeUndefined();
  await expect.poll(async () => (await cold(page)).onIce).toBe(true);
  await page.evaluate(() => (window as unknown as Hooks).__glpCold.walk(0.3));
  await page.waitForTimeout(300);
  await hooks(page, (w) => w.__glpFoot.save());

  // Back to the run as Continue finds it (without the new-run flag the first load had).
  await page.goto('/?renderer=null&debug&play');
  await page.waitForFunction(() => '__glpFoot' in window && '__glpCold' in window);
  await expect(page.locator('body')).toHaveAttribute('data-start', 'ashore');
  await expect.poll(() => hooks(page, (w) => w.__glpFoot.state().active)).toBe(true);
  await expect.poll(async () => (await cold(page)).onIce, { timeout: 30_000 }).toBe(true);
  expect(await hooks(page, (w) => w.__glpFoot.state().swimming)).toBe(false);
  expect((await cold(page)).road).toBeDefined();
  expect(errors).toEqual([]);
});

test('the ladder up from the road lands you at the dock your ship lies at, to go aboard', async ({
  page,
}) => {
  test.setTimeout(180_000);
  await page.goto('/?renderer=null&debug&play&newrun=deckhand');
  await page.waitForFunction(() => '__glpFoot' in window && '__glpCold' in window);
  // The new captain's own start (port screen at the starting pier) comes first.
  await clearStartingPort(page);
  // Tie up as F would, and again whenever the traffic's berthing has cast her off (the hook
  // is instant, so repeating it is harmless): she must be moored before the ice comes.
  await expect
    .poll(
      () =>
        hooks(page, (w) => {
          const docked = w.__glpFoot.dock('bayfield_fish');
          return docked ? w.__glpFoot.refusal() : 'not in the zone yet';
        }),
      { timeout: 120_000 },
    )
    .toBeUndefined();
  await hooks(page, (w) => w.__glpIce.skipTo('1901-02-05'));
  await expect.poll(async () => (await hooks(page, (w) => w.__glpCold.road()))?.marked).toBe(true);
  await hooks(page, (w) => void w.__glpFoot.land());
  await expect.poll(() => hooks(page, (w) => w.__glpFoot.state().active)).toBe(true);
  expect(await hooks(page, (w) => w.__glpCold.toRoad())).toBeUndefined();
  await expect.poll(async () => (await cold(page)).onIce).toBe(true);
  // Back at the Bayfield end of the road, up the ladder: onto her dock, not the city dock.
  await hooks(page, (w) => w.__glpCold.walk(0));
  await expect.poll(() => prompt(page)).toBe('Up the ladder into Bayfield');
  await hooks(page, (w) => w.__glpFoot.interact());
  await expect.poll(async () => (await cold(page)).onIce).toBe(false);
  expect(await hooks(page, (w) => w.__glpFoot.state().swimming)).toBe(false);
  // On the fish pier (about -40, -71 in the district), not the city dock 125 m away.
  const at = await hooks(page, (w) => w.__glpFoot.state().at);
  expect(Math.hypot(at.x + 40, at.z + 71)).toBeLessThan(15);
});

test("no hand sled offered on Stockton's pier in May, with open water and no ice road", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await page.goto('/?renderer=null&debug&play&newrun=deckhand');
  await page.waitForFunction(() => '__glpPort' in window && '__glpCold' in window);
  // The new captain's own start (port screen at the starting pier) comes first.
  await clearStartingPort(page);
  await expect
    .poll(
      () =>
        page.evaluate(() =>
          (window as unknown as { __glpPort: { dock(k: string): boolean } }).__glpPort.dock(
            'stockton_landing',
          ),
        ),
      { timeout: 60_000 },
    )
    .toBe(true);
  await hooks(page, (w) => w.__glpIce.skipTo('1901-05-07'));
  // `__glpPort.dock` starts the docking manoeuvre (mooring 'docking'), which finishes as
  // frames run; a slow browser takes a while. Docking again would restart it, so wait.
  // If the button doesn't come, the failure says why she can't go ashore.
  await expect
    .poll(() => hooks(page, (w) => w.__glpFoot.refusal()), { timeout: 120_000 })
    .toBeUndefined();
  await page.getByTestId('stash-go-ashore').click();
  await expect(page.locator('body')).toHaveAttribute('data-ashore', 'foot', { timeout: 30_000 });
  // On the pier at her gangway, and a few steps along it each way beside her: nowhere to
  // put the sled down.
  await expect
    .poll(async () => (await hooks(page, (w) => w.__glpFoot.state())).grounded)
    .toBe(true);
  const at = (await hooks(page, (w) => w.__glpFoot.state())).at;
  const seen: (string | undefined)[] = [];
  for (const [dx, dz] of [
    [0, 0],
    [2, 0],
    [-2, 0],
    [0, 2],
    [0, -2],
    [3, 3],
    [-3, -3],
    [3, -3],
    [-3, 3],
  ]) {
    await page.evaluate(
      ([x, y, z]: number[]) =>
        (
          window as unknown as { __glpFoot: { teleport(x: number, z: number, y?: number): void } }
        ).__glpFoot.teleport(x as number, z as number, y),
      [at.x + (dx ?? 0), at.y + 0.05, at.z + (dz ?? 0)],
    );
    await page.waitForTimeout(300);
    const s = await hooks(page, (w) => w.__glpFoot.state());
    seen.push(`${s.prompt} ${s.surface} ${s.swimming}`);
  }
  expect(seen.filter((p) => p?.startsWith('Put the hand sled'))).toEqual([]);
});
