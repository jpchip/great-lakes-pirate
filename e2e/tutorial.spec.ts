import { expect, test, type Page } from '@playwright/test';

/**
 * The tutorial (plan 13 §5.1): the main menu's lesson list, a lesson opened in a world of
 * its own that leaves the saved run as it was, its card ticking steps off as you play,
 * and the way back to the list.
 */

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  return errors;
}

const body = (page: Page) => page.locator('body');

test('a lesson from the menu leaves the saved run alone, and Lessons goes back to the list', async ({
  page,
}) => {
  test.setTimeout(180_000);
  const errors = collectErrors(page);
  // A run in the save first.
  await page.goto('/?renderer=null&newrun=fisherman');
  await expect(body(page)).toHaveAttribute('data-save', 'created', { timeout: 60_000 });
  const runId = await body(page).getAttribute('data-run-id');
  expect(runId).toBeTruthy();

  await page.goto('/?renderer=null');
  await expect(page.getByTestId('saved-run')).toBeVisible({ timeout: 60_000 });
  await page.getByTestId('menu-tutorial').click();
  const list = page.getByTestId('tutorial-menu');
  await expect(list).toBeVisible();
  for (const id of ['sailing', 'rowboat', 'combat', 'hideout']) {
    await expect(page.getByTestId(`tutorial-lesson-${id}`)).toBeVisible();
  }
  await page.getByTestId('tutorial-start-sailing').click();

  await expect(body(page)).toHaveAttribute('data-save', 'tutorial', { timeout: 60_000 });
  await expect(body(page)).toHaveAttribute('data-tutorial', 'sailing');
  const card = page.getByTestId('tutorial-card');
  await expect(card).toBeVisible();
  await expect(page.getByTestId('tutorial-step')).toContainText('Make sail');
  await expect(page.getByTestId('tutorial-count')).toHaveText('1/6');
  // The lesson's card stands in for the First Week.
  await expect(page.getByTestId('first-week-tracker')).toHaveCount(0);

  // W sets sail; she gathers way and the step ticks off, with the buoy's bearing next.
  for (let i = 0; i < 3; i++) await page.keyboard.press('KeyW');
  await expect(page.getByTestId('tutorial-count')).toHaveText('2/6', { timeout: 30_000 });
  await expect(page.getByTestId('tutorial-mark')).toContainText(/\d+ m, (W|NW|SW)/);
  await expect(page.getByTestId('tutorial-done')).toContainText('Make sail');

  // The pause menu offers the lesson's way out, not the run's.
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('settings-menu')).toBeVisible();
  await expect(page.getByTestId('settings-abandon')).toHaveCount(0);
  await expect(page.getByTestId('settings-export')).toHaveCount(0);
  await page.getByTestId('settings-tutorial-leave').click();

  // Back on the menu's lesson list, with the run in the save as it was.
  await expect(page.getByTestId('tutorial-menu')).toBeVisible({ timeout: 60_000 });
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('saved-run')).toBeVisible();
  await page.getByTestId('menu-continue').click();
  await expect(body(page)).toHaveAttribute('data-save', 'loaded', { timeout: 60_000 });
  expect(await body(page).getAttribute('data-run-id')).toBe(runId);
  expect(errors).toEqual([]);
});

test('the rowboat lesson: into the boat with G, and Restart opens it afresh', async ({ page }) => {
  test.setTimeout(180_000);
  const errors = collectErrors(page);
  await page.goto('/?renderer=null&debug&tutorial=rowboat');
  await expect(body(page)).toHaveAttribute('data-tutorial-step', 'boat', { timeout: 60_000 });
  // Anchored off Hermit Island once the zone's in.
  await expect
    .poll(
      () =>
        page.evaluate(
          () =>
            (
              window as unknown as {
                __glpTutorial: { probe(): { ship: { anchored: boolean } } };
              }
            ).__glpTutorial.probe().ship.anchored,
        ),
      { timeout: 60_000 },
    )
    .toBe(true);
  await page.keyboard.press('KeyG');
  await expect(body(page)).toHaveAttribute('data-ashore', 'boat', { timeout: 30_000 });
  await expect(body(page)).toHaveAttribute('data-tutorial-step', 'row');
  await expect(page.getByTestId('tutorial-mark')).toContainText(/\d+ m/);

  await page.getByTestId('tutorial-restart').click();
  await expect(body(page)).toHaveAttribute('data-tutorial-step', 'boat', { timeout: 60_000 });
  await expect(body(page)).toHaveAttribute('data-ashore', 'aboard');
  expect(errors).toEqual([]);
});
