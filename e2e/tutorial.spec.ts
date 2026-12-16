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
  for (const id of ['sailing', 'rowboat', 'combat', 'hideout', 'stealth']) {
    await expect(page.getByTestId(`tutorial-lesson-${id}`)).toBeVisible();
  }
  await page.getByTestId('tutorial-start-sailing').click();

  await expect(body(page)).toHaveAttribute('data-save', 'tutorial', { timeout: 60_000 });
  await expect(body(page)).toHaveAttribute('data-tutorial', 'sailing');
  const card = page.getByTestId('tutorial-card');
  await expect(card).toBeVisible();
  await expect(page.getByTestId('tutorial-step')).toContainText('Make sail');
  await expect(page.getByTestId('tutorial-count')).toHaveText('1/8');
  // The lesson's card stands in for the First Week.
  await expect(page.getByTestId('first-week-tracker')).toHaveCount(0);

  // W sets sail; she gathers way and the step ticks off, with the buoy's bearing next.
  for (let i = 0; i < 3; i++) await page.keyboard.press('KeyW');
  await expect(page.getByTestId('tutorial-count')).toHaveText('2/8', { timeout: 30_000 });
  await expect(page.getByTestId('tutorial-mark')).toContainText(/\d+ m, (W|NW|SW)/);
  await expect(page.getByTestId('tutorial-done')).toContainText('Make sail');
  // An on-screen pointer says which way to the buoy.
  await expect(page.getByTestId('tutorial-pointer')).toContainText(/this way|buoy/i);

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

interface FootHooks {
  __glpFoot: {
    behindGuard(id: string, distM?: number): boolean;
    suspect(on: boolean | undefined): void;
    teleportLocal(x: number, z: number, headingDeg?: number): boolean;
    watch(): { guards: { id: string; x: number; z: number }[] };
  };
}

test('the burglary lesson: crouch, cosh the watchman, and being taken starts it over', async ({
  page,
}) => {
  test.setTimeout(180_000);
  const errors = collectErrors(page);
  await page.goto('/?renderer=null&debug&tutorial=stealth');
  await expect(body(page)).toHaveAttribute('data-ashore', 'foot', { timeout: 90_000 });
  await expect(body(page)).toHaveAttribute('data-tutorial-step', 'crouch');
  // Crouched in the dark of the pier at midnight.
  await page.keyboard.down('KeyC');
  await expect(body(page)).toHaveAttribute('data-tutorial-step', 'cosh', { timeout: 30_000 });
  await page.keyboard.up('KeyC');
  await page.keyboard.press('Digit1');
  await expect(body(page)).toHaveAttribute('data-tutorial-step', 'knock', { timeout: 30_000 });
  await expect(page.getByTestId('tutorial-mark')).toContainText(/\d+ m/);
  await page.evaluate(() =>
    (window as unknown as FootHooks).__glpFoot.behindGuard('watchman.hollister_warehouse', 1.4),
  );
  await expect(page.getByTestId('foot-tools').getByTestId('foot-prompt')).toContainText(
    'Knock out',
  );
  await page.keyboard.press('KeyF');
  await expect(body(page)).toHaveAttribute('data-tutorial-step', 'body', { timeout: 30_000 });

  // Caught in front of a constable: no lockup in a lesson, it starts over.
  await page.evaluate(() => {
    const f = (window as unknown as FootHooks).__glpFoot;
    const c = f.watch().guards.find((g) => g.id === 'constable.lockup');
    f.suspect(true);
    if (c) f.teleportLocal(c.x, c.z - 4, 180);
  });
  await expect(body(page)).toHaveAttribute('data-tutorial-step', 'crouch', { timeout: 120_000 });
  await expect(page.getByTestId('jail-screen')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('the sailing lesson: a ship that founders starts it over, not in the rowboat', async ({
  page,
}) => {
  test.setTimeout(180_000);
  const errors = collectErrors(page);
  await page.goto('/?renderer=null&debug&tutorial=sailing');
  await expect(body(page)).toHaveAttribute('data-tutorial-step', 'sail', { timeout: 90_000 });
  for (let i = 0; i < 3; i++) await page.keyboard.press('KeyW');
  await expect(body(page)).toHaveAttribute('data-tutorial-step', 'buoy', { timeout: 60_000 });
  // Holed to nothing, as a run onto the island's shore would.
  await page.evaluate(() =>
    (window as unknown as { __glpAbandon: { founder(): boolean } }).__glpAbandon.founder(),
  );
  // It says so and reloads the lesson: back at step one, aboard a fresh ship.
  await expect(
    page.getByTestId('hud-status').filter({ hasText: 'try that again' }).first(),
  ).toBeVisible();
  await expect(body(page)).toHaveAttribute('data-tutorial-step', 'sail', { timeout: 60_000 });
  await expect(body(page)).toHaveAttribute('data-ashore', 'aboard');
  await expect(page.getByTestId('jail-screen')).toHaveCount(0);
  expect(errors).toEqual([]);
});
