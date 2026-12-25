import { expect, test } from '@playwright/test';

// A real reload keeps what was done since the last autosave: the page's own `pagehide` copy
// goes to localStorage synchronously and is taken up on the next load (core/save/pending.ts).
test('a reload straight after play comes back where the ship was', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  const body = page.locator('body');
  await page.goto('/?renderer=null&play');
  await expect(body).toHaveAttribute('data-start', 'spawn');
  await page.keyboard.press('KeyW');
  await page.keyboard.press('KeyW');
  await page.waitForTimeout(3000);

  // No synthetic `pagehide`, and no wait for an autosave.
  await page.reload();
  await expect(body).toHaveAttribute('data-save', 'loaded');
  await expect(body).toHaveAttribute('data-start', 'saved');
  expect(errors).toEqual([]);
});
