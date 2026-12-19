import { expect, test, type Page } from '@playwright/test';

/**
 * Old Grigg and the funk: anchor in the quiet cove on Cat Island, go over the side into the
 * rowboat on a full-moon night, sit still on the oars, and something surfaces and gives
 * you the funk. By day, nothing does.
 */

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  return errors;
}

interface Hooks {
  __glpFoot: {
    land(): Promise<string | undefined>;
    aboard(): unknown;
    anchor(): void;
    place(x: number, z: number, deg?: number): void;
  };
  __glpOddities: {
    bay(): { x: number; z: number } | undefined;
    chip(): string | undefined;
    gulls(): number;
    funk(level: number, days: number): void;
    clear(): void;
    state(): { grigg?: { visits: number; funk?: { level: number }; sweet?: boolean } };
  };
}

/** Anchored in the cove and over the side into the boat. */
async function rowOut(page: Page, query: string): Promise<void> {
  await page.goto(`/?renderer=null&debug&play&newrun=deckhand&weather=clear&${query}`);
  await page.waitForFunction(() => '__glpOddities' in window && '__glpFoot' in window);
  await expect(page.locator('body')).toHaveAttribute('data-terrain', 'loaded');
  await page.evaluate(() => {
    const w = window as unknown as Hooks;
    const bay = w.__glpOddities.bay();
    if (!bay) throw new Error('no cove');
    w.__glpFoot.place(bay.x, bay.z, 0);
    w.__glpFoot.anchor();
  });
  expect(await page.evaluate(() => (window as unknown as Hooks).__glpFoot.land())).toBeUndefined();
  await expect(page.locator('body')).toHaveAttribute('data-ashore', 'boat');
}

test('Old Grigg gives the funk on a full-moon night', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = collectErrors(page);
  await rowOut(page, 'day=0&hour=22');

  // Sitting still on the oars: after a while the scene plays.
  const scene = page.getByTestId('event-scene');
  await expect(scene).toBeVisible({ timeout: 60_000 });
  await expect(scene).toContainText('Old Grigg');
  // No place line over the title, and the body is in paragraphs.
  await expect(page.locator('.event-scene-place')).toHaveCount(0);
  expect(await page.locator('.event-scene-body').count()).toBeGreaterThan(1);
  await page.getByTestId('event-choice-flatter').click();
  await expect(page.getByTestId('event-scene-result')).toContainText('funk');
  await page.getByTestId('event-scene-close').click();
  await expect(scene).toBeHidden();

  const funk = await page.evaluate(() => {
    const o = (window as unknown as Hooks).__glpOddities;
    return { chip: o.chip(), state: o.state() };
  });
  expect(funk.chip).toContain('funk');
  // Three gulls circle you at level one.
  expect(await page.evaluate(() => (window as unknown as Hooks).__glpOddities.gulls())).toBe(3);
  expect(funk.state.grigg?.funk?.level).toBe(1);
  expect(funk.state.grigg?.sweet).toBe(true);

  // Back aboard, the funk is on the HUD.
  await page.evaluate(() => (window as unknown as Hooks).__glpFoot.aboard());
  await expect(page.getByTestId('hud-status').filter({ hasText: /funk \d+\/10/ })).toBeVisible();
  expect(errors).toEqual([]);
});

test('nothing surfaces by day', async ({ page }) => {
  test.setTimeout(90_000);
  await rowOut(page, 'day=0&hour=12');
  await page.waitForTimeout(25_000);
  await expect(page.getByTestId('event-scene')).toHaveCount(0);
  expect(
    await page.evaluate(() => (window as unknown as Hooks).__glpOddities.state().grigg),
  ).toBeUndefined();
});

test('more gulls as the funk deepens, and none when it is gone', async ({ page }) => {
  await page.goto('/?renderer=null&debug&play&newrun=deckhand');
  await page.waitForFunction(() => '__glpOddities' in window);
  const gulls = (): Promise<number> =>
    page.evaluate(() => (window as unknown as Hooks).__glpOddities.gulls());
  expect(await gulls()).toBe(0);
  await page.evaluate(() => (window as unknown as Hooks).__glpOddities.funk(3, 1));
  expect(await gulls()).toBe(8);
  await page.evaluate(() => (window as unknown as Hooks).__glpOddities.clear());
  expect(await gulls()).toBe(0);
});
