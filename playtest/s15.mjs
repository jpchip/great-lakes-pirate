import { open, body, shot } from './lib.mjs';
const { browser, page, errors } = await open('/?debug&newrun=fisherman&seed=pt2');
const T = (id) => page.getByTestId(id);
const txt = async (id) =>
  (await T(id).count()) ? (await T(id).first().innerText()).replace(/\s+/g, ' ') : '-';
await page.waitForTimeout(10000);
if (await T('intro-close').count()) await T('intro-close').click();
await T('sell-good.fresh_fish')
  .click()
  .catch(() => {});
if (await T('port-screen').count())
  await T('port-close')
    .click()
    .catch(() => {});
await page.keyboard.press('KeyF');
await page.waitForTimeout(5000);
for (let i = 0; i < 3; i++) await page.keyboard.press('KeyW');
await page.waitForTimeout(8000);
const b0 = await body(page);
const c0 = await txt('hud-clock');
const s0 = await txt('hud-sail');
await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
await page.waitForTimeout(1500);
await page.goto('http://localhost:4173/?debug');
await page.waitForTimeout(10000);
const b1 = await body(page);
console.log('before', b0.save, b0.runId, c0, s0, '| menu after reload mode', b1.mode, b1.save);
console.log(
  'menu ids',
  await page.evaluate(() =>
    [...document.querySelectorAll('[data-testid]')]
      .filter((e) => e.offsetParent)
      .map((e) => e.dataset.testid)
      .join(' ')
      .slice(0, 200),
  ),
);
console.log(
  'vis',
  await page.evaluate(() =>
    [...document.querySelectorAll('[data-testid]')]
      .filter((e) => e.offsetParent)
      .map((e) => e.dataset.testid)
      .join(' ')
      .slice(0, 300),
  ),
);
await shot(page, '16-after-reload');
if (await T('menu-continue').count()) {
  await T('menu-continue').click();
  await page.waitForTimeout(8000);
  const b2 = await body(page);
  console.log(
    'continued',
    b2.mode,
    b2.save,
    b2.runId === b0.runId,
    await txt('hud-clock'),
    await txt('hud-sail'),
    await txt('hud-speed'),
  );
  await shot(page, '17-continued');
}
console.log(errors);
await browser.close();
