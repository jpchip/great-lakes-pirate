import { expect, test } from '@playwright/test';

/** Remapping a controller button from the Settings Controls tab, with a stubbed pad. */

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

test('a controller button is rebound from the Controls tab and can be reset', async ({ page }) => {
  await page.goto('/?renderer=null');
  await page.getByTestId('menu-settings').click();
  await page.getByTestId('tab-controls').click();
  await page.getByTestId('controls-controller').click();
  const jump = page.getByTestId('padbind-onFoot-Jump');
  await expect(jump).toHaveText('A');
  await jump.click();
  await expect(jump).toHaveText('Press a button…');
  // Nothing held when listening starts, so the first new press binds: Y (button 3).
  await page.waitForTimeout(100);
  await page.evaluate(() => window.__pad.buttons.add(3));
  await expect(jump).toHaveText('Y');
  await page.evaluate(() => window.__pad.buttons.delete(3));
  // Y was on Build; it's unbound now.
  await expect(page.getByTestId('padbind-onFoot-Build')).toHaveText('Unbound');
  await page.getByRole('button', { name: 'Reset controller to defaults' }).click();
  await expect(jump).toHaveText('A');
  await expect(page.getByTestId('padbind-onFoot-Build')).toHaveText('Y');
});

test('Menu cancels a pad capture without binding it', async ({ page }) => {
  await page.goto('/?renderer=null');
  await page.getByTestId('menu-settings').click();
  await page.getByTestId('tab-controls').click();
  await page.getByTestId('controls-controller').click();
  const jump = page.getByTestId('padbind-onFoot-Jump');
  await jump.click();
  await page.waitForTimeout(100);
  await page.evaluate(() => window.__pad.buttons.add(9));
  await expect(jump).toHaveText('A');
  await page.evaluate(() => window.__pad.buttons.delete(9));
});
