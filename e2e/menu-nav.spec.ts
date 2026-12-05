import { expect, test } from '@playwright/test';

/**
 * Menu navigation without a mouse (plan 13 §9): arrow keys and a stubbed controller move
 * through the main menu. The null renderer keeps it DOM-only, as CI has no GPU.
 */

declare global {
  interface Window {
    __pad: { buttons: Set<number>; axes: number[] };
  }
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const state = { buttons: new Set<number>(), axes: [0, 0, 0, 0] };
    window.__pad = state;
    navigator.getGamepads = () =>
      [
        {
          id: 'Stub pad',
          mapping: 'standard',
          connected: true,
          index: 0,
          buttons: Array.from({ length: 17 }, (_, i) => ({
            pressed: state.buttons.has(i),
            touched: state.buttons.has(i),
            value: state.buttons.has(i) ? 1 : 0,
          })),
          axes: state.axes,
          timestamp: performance.now(),
        },
      ] as unknown as (Gamepad | null)[];
  });
});

async function tap(page: import('@playwright/test').Page, button: number): Promise<void> {
  await page.evaluate((b) => window.__pad.buttons.add(b), button);
  await page.waitForTimeout(80);
  await page.evaluate((b) => window.__pad.buttons.delete(b), button);
  await page.waitForTimeout(80);
}

test('the main menu opens with a control focused and arrow keys move focus', async ({ page }) => {
  await page.goto('/?renderer=null');
  const menu = page.getByTestId('front-menu');
  await expect(menu).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.activeElement?.tagName)).toBe('BUTTON');
  const first = await page.evaluate(() => document.activeElement?.textContent);
  await page.keyboard.press('ArrowDown');
  const second = await page.evaluate(() => document.activeElement?.textContent);
  expect(second).not.toBe(first);
  await page.keyboard.press('ArrowUp');
  expect(await page.evaluate(() => document.activeElement?.textContent)).toBe(first);
});

test('the pad opens Settings, changes tab, and B steps back to the title', async ({ page }) => {
  await page.goto('/?renderer=null');
  await expect(page.getByTestId('menu-settings')).toBeVisible();
  await page.getByTestId('menu-settings').focus();
  await tap(page, 0); // A
  await expect(page.getByTestId('tab-graphics')).toBeVisible();
  await tap(page, 5); // RB
  await expect(page.getByTestId('tab-camera')).toHaveClass(/active/);
  await tap(page, 4); // LB
  await expect(page.getByTestId('tab-graphics')).toHaveClass(/active/);
  await tap(page, 1); // B
  await expect(page.getByTestId('menu-settings')).toBeVisible();
  await expect(page.getByTestId('tab-graphics')).toHaveCount(0);
});
