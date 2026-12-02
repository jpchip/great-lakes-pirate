import { expect, test, type Page } from '@playwright/test';

/**
 * The stash opened on foot at a hideout's shelves or strongbox: nothing ship-side on its
 * footer (no Go ashore, Cast off or lying at anchor), and the way out is back on foot.
 * Reached from the ship, the footer is as it was.
 */

interface P3 {
  x: number;
  y: number;
  z: number;
}

interface Hooks {
  __glpFoot: {
    teleport(x: number, z: number, y?: number): void;
    interact(): void;
    state(): { prompt: string | undefined };
  };
  __glpLife: { strongbox(id?: string): (P3 & { hideout: string }) | undefined };
  __glpStash: { open(id?: string): void; close(): void };
}

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  return errors;
}

test('stash on foot: no ship-side buttons, Esc and F go back on foot', async ({ page }) => {
  test.setTimeout(180_000);
  const errors = collectErrors(page);
  await page.goto('/?renderer=null&debug&play&newrun=deckhand&ashore=stockton');
  await expect(page.locator('body')).toHaveAttribute('data-ashore', 'foot', { timeout: 90_000 });
  if (await page.getByTestId('port-screen').count()) await page.keyboard.press('Escape');

  const box = await page.evaluate(() => (window as unknown as Hooks).__glpLife.strongbox());
  expect(box?.hideout).toBe('hideout.stockton');
  if (!box) return;
  let found = false;
  for (const [ox, oz] of [
    [0.6, 0],
    [-0.6, 0],
    [0, 0.6],
    [0, -0.6],
    [0.8, 0.8],
    [-0.8, 0.8],
    [0.8, -0.8],
    [-0.8, -0.8],
  ] as const) {
    await page.evaluate(([x, z]) => (window as unknown as Hooks).__glpFoot.teleport(x, z), [
      box.x + ox,
      box.z + oz,
    ] as const);
    await page.waitForTimeout(300);
    const at = await page.evaluate(() => (window as unknown as Hooks).__glpFoot.state().prompt);
    if (at === 'Open the stash' || at === 'Open the stores') {
      found = true;
      break;
    }
  }
  expect(found).toBe(true);

  const stash = page.getByTestId('stash-screen');
  await page.evaluate(() => (window as unknown as Hooks).__glpFoot.interact());
  await expect(stash).toBeVisible();
  await expect(stash.getByTestId('stash-go-ashore')).toHaveCount(0);
  await expect(stash.getByTestId('stash-cast-off')).toHaveCount(0);
  await expect(stash.getByTestId('lie-buttons')).toHaveCount(0);
  await expect(stash.getByTestId('stash-close')).toHaveText('Back on foot (Esc)');

  // F opened it, so F shuts it again (it doesn't cast off from the shed).
  await page.keyboard.press('KeyF');
  await expect(stash).toHaveCount(0);
  await expect(page.locator('body')).toHaveAttribute('data-ashore', 'foot');

  // Esc shuts it too.
  await page.evaluate(() => (window as unknown as Hooks).__glpFoot.interact());
  await expect(stash).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(stash).toHaveCount(0);
  await expect(page.locator('body')).toHaveAttribute('data-ashore', 'foot');

  expect(errors).toEqual([]);
});
