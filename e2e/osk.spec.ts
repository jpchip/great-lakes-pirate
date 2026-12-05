import { expect, test } from '@playwright/test';

/** The pad's A on a text field opens an on-screen keyboard (stubbed pad, main menu). */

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

test('A on the captain name opens a keyboard that types, backspaces and closes', async ({
  page,
}) => {
  await page.goto('/?renderer=null');
  await page.getByTestId('menu-new-run').click();
  const name = page.getByTestId('create-name');
  await expect(name).toBeVisible();
  await name.fill('Jo');
  await name.focus();
  await tap(page, 0); // A
  const osk = page.getByTestId('osk');
  await expect(osk).toBeVisible();
  // Focus starts on "a".
  await expect.poll(() => page.evaluate(() => document.activeElement?.textContent)).toBe('a');
  await tap(page, 0);
  await expect(name).toHaveValue('Joa');
  await tap(page, 2); // X: backspace
  await expect(name).toHaveValue('Jo');
  await tap(page, 3); // Y: space
  await expect(name).toHaveValue('Jo ');
  await tap(page, 1); // B: done
  await expect(osk).toHaveCount(0);
  await expect(name).toBeFocused();
});
