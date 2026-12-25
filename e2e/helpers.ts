import { expect, type Page } from '@playwright/test';

/**
 * A new captain starts alongside the starting pier with the port screen opening on the first
 * tick, and the sim waits behind it. A test that docks elsewhere with `__glpPort.dock` has to
 * let that start finish first: docked from under an opening port screen, the ship's docking
 * manoeuvre may never run (a slow browser opens the screen later, so it only sometimes did).
 */
export async function clearStartingPort(page: Page): Promise<void> {
  const body = page.locator('body');
  const opened = await page
    .waitForFunction(
      () => {
        const p = document.body.dataset['port'];
        return p !== undefined && p !== 'closed';
      },
      undefined,
      { timeout: 20_000 },
    )
    .then(() => true)
    .catch(() => false);
  if (!opened) return;
  await page.getByTestId('port-close').click();
  await expect(body).toHaveAttribute('data-port', 'closed');
}
