import { expect, test, type Page } from '@playwright/test';

/**
 * A crate carried is drawn in the arms, and one set down stands on the ground. WebGL, so
 * local only; `SHOTS=<dir>` writes the screenshots.
 */

interface P3 {
  x: number;
  y: number;
  z: number;
}
interface Hooks {
  __glpFoot: {
    land(): Promise<string | undefined>;
    dock(key: string): boolean;
    hour(h: number): void;
    suspect(on: boolean | undefined): void;
    restockBurglar(): void;
    teleportLocal(x: number, z: number, headingDeg?: number): boolean;
    cameraLocal(from?: P3, to?: P3): void;
    heist(): {
      carrying: { good: string } | undefined;
      dropped: (P3 & { good: string; heading: number })[];
      doors: { id: string; x: number; z: number; locked: boolean }[];
      containers: { mark: string; x: number; z: number }[];
    };
  };
}

const shots = process.env['SHOTS'];
async function shot(page: Page, name: string): Promise<void> {
  // The game canvas alone: the dev panels and HUD chatter stay out of the shots.
  if (shots)
    await page
      .locator('canvas')
      .first()
      .screenshot({ path: `${shots}/${name}.png` });
}
const heist = (page: Page) => page.evaluate(() => (window as unknown as Hooks).__glpFoot.heist());
const go = (page: Page, x: number, z: number, h?: number) =>
  page.evaluate(
    ([a, b, c]) => (window as unknown as Hooks).__glpFoot.teleportLocal(a ?? 0, b ?? 0, c),
    [x, z, h] as [number, number, number | undefined],
  );
const cam = (page: Page, from?: P3, to?: P3) =>
  page.evaluate(([f, t]) => (window as unknown as Hooks).__glpFoot.cameraLocal(f, t), [
    from,
    to,
  ] as [P3 | undefined, P3 | undefined]);

test('a crate lifted shows in the arms; set down, it stands on the ground', async ({ page }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/?debug&play&harbor=duluth');
  await page.waitForFunction(() => '__glpFoot' in window);
  await expect
    .poll(() =>
      page.evaluate(() => {
        const f = (window as unknown as Hooks).__glpFoot;
        f.hour(23);
        return f.dock('duluth_city');
      }),
    )
    .toBe(true);
  await page.evaluate(() => (window as unknown as Hooks).__glpFoot.land());
  await expect(page.locator('body')).toHaveAttribute('data-ashore', 'foot');
  await page.evaluate(() => {
    const f = (window as unknown as Hooks).__glpFoot;
    f.suspect(false);
    f.restockBurglar();
    f.hour(13);
  });
  await page.addStyleTag({ content: '.lil-gui, pre { display: none !important }' });
  const h = await heist(page);
  const door = h.doors.find((d) => d.id === 'transit_warehouse.door0');
  const prompt = page.getByTestId('foot-tools').getByTestId('foot-prompt');
  // Day: the door's unlocked, so go straight to the crates.
  const box = h.containers.find((c) => c.mark === 'loot.transit_0');
  expect(door).toBeDefined();
  expect(await go(page, (box?.x ?? 0) + 0.6, box?.z ?? 0)).toBe(true);
  if ((await prompt.textContent())?.includes('Go through')) {
    await page.keyboard.down('KeyF');
    await expect(prompt).not.toContainText('Go through', { timeout: 15_000 });
    await page.keyboard.up('KeyF');
  }
  await expect(prompt).toContainText('Lift a crate of');
  await page.keyboard.down('KeyF');
  await expect
    .poll(async () => (await heist(page)).carrying?.good, { timeout: 10_000 })
    .toBeTruthy();
  await page.keyboard.up('KeyF');

  // Out on the tracks' side of the warehouse door, facing north, away from the wall; the
  // camera stands off to the east, looking along the carrier's side.
  const at = { x: door?.x ?? 0, z: (door?.z ?? 0) - 4 };
  await go(page, at.x, at.z, 0);
  await page.waitForTimeout(500);
  await cam(page, { x: at.x + 3.2, y: 1.3, z: at.z }, { x: at.x, y: 1.1, z: at.z });
  await page.waitForTimeout(800);
  await shot(page, '1-crate-in-arms-idle');
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(700);
  await cam(page, { x: at.x + 3.2, y: 1.3, z: at.z - 1.4 }, { x: at.x, y: 1.1, z: at.z - 1.4 });
  await page.waitForTimeout(300);
  await shot(page, '2-crate-in-arms-walking');
  await page.keyboard.up('KeyW');

  // Set it down.
  await expect(prompt).toContainText('Put the crate down');
  await page.keyboard.press('KeyF');
  await expect.poll(async () => (await heist(page)).dropped.length).toBe(1);
  const d = (await heist(page)).dropped[0] as P3 & { heading: number };
  await cam(page, { x: d.x - 2.2, y: 1.8, z: d.z + 2.2 }, { x: d.x, y: 0.5, z: d.z });
  await page.waitForTimeout(800);
  await shot(page, '3-crate-set-down');

  // Night, under the lamps.
  await page.evaluate(() => (window as unknown as Hooks).__glpFoot.hour(23));
  await page.waitForTimeout(1200);
  await shot(page, '4-crate-set-down-night');

  // Lifted again: gone from the ground, back in the arms.
  await cam(page);
  await expect(prompt).toContainText('Pick up the');
  await page.keyboard.down('KeyF');
  await expect.poll(async () => (await heist(page)).dropped.length, { timeout: 10_000 }).toBe(0);
  await page.keyboard.up('KeyF');
  expect((await heist(page)).carrying).toBeDefined();
  await page.waitForTimeout(500);
  await shot(page, '5-lifted-again');
  expect(errors).toEqual([]);
});
