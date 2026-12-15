import { open, body, shot } from './lib.mjs';
const url = process.argv[2],
  tag = process.argv[3],
  steps = +process.argv[4] || 10;
const { browser, page, errors } = await open(url);
const T = (id) => page.getByTestId(id);
const txt = async (id) =>
  (await T(id).count()) ? (await T(id).first().innerText()).replace(/\s+/g, ' ') : '-';
await page.waitForFunction(() => '__glpPort' in window, null, { timeout: 60000 });
await page.waitForTimeout(8000);
if (await T('intro-close').count()) await T('intro-close').click();
const b = await body(page);
console.log('zone', b.zone, 'ashore', b.ashore);
const dk = await page.evaluate(() => window.__glpPort.dock(''));
console.log('dock()', dk);
await page.waitForTimeout(6000);
console.log(
  'docked',
  await page.evaluate(() => window.__glpPort.docked()),
  await txt('hud-status'),
);
await page.keyboard.press('Escape');
await page.waitForTimeout(500);
if (await T('port-screen').count())
  await T('port-close')
    .click()
    .catch(() => {});
await shot(page, tag + '-1-docked');
await page.keyboard.press('KeyF');
const seen = new Set();
for (let i = 0; i < steps; i++) {
  await page.waitForTimeout(3000);
  const st = await txt('hud-status'),
    sp = await txt('hud-speed');
  seen.add(st);
  console.log((i + 1) * 3 + 's', st, '|', sp, '|', await txt('hud-sail'));
}
await shot(page, tag + '-2-castoff');
await page.keyboard.press('KeyW');
await page.keyboard.press('KeyW');
await page.keyboard.press('KeyW');
for (let i = 0; i < 5; i++) {
  await page.waitForTimeout(4000);
  console.log('under way', await txt('hud-status'), '|', await txt('hud-speed'));
}
await shot(page, tag + '-3-underway');
console.log('errors', errors);
await browser.close();
