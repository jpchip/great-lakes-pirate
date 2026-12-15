import { open, body, shot } from './lib.mjs';
const { browser, page, errors } = await open('/?debug&play&encounter=cutter&cutter=hunt&hour=12');
const T = (id) => page.getByTestId(id);
const txt = async (id) =>
  (await T(id).count()) ? (await T(id).first().innerText()).replace(/\s+/g, ' ') : '-';
await page.waitForFunction(() => document.body.dataset.zone === 'arena', null, { timeout: 120000 });
await page.waitForTimeout(5000);
await shot(page, '60-cutter-start');
for (let i = 0; i < 3; i++) await page.keyboard.press('KeyW');
let n = 0;
for (let i = 0; i < 30; i++) {
  await page.waitForTimeout(4000);
  const b = await body(page);
  const caps = await page.evaluate(() =>
    JSON.stringify(window.__glpTargets.captains().map((c) => c.id + ':' + c.phase)),
  );
  if (i % 3 == 0)
    console.log(
      i * 4 + 's',
      b.chase,
      b.mode,
      b.zone,
      '|',
      await txt('hud-status').then((s) => s.slice(0, 80)),
      '|law',
      await txt('hud-law'),
      '|',
      caps,
      '|',
      await txt('hud-hull'),
    );
  if (i === 6) await shot(page, '61-cutter-chase');
  if (
    (await T('capture-screen').count()) ||
    (await T('jail-screen').count()) ||
    b.mode === 'jail'
  ) {
    console.log('CAPTURED mode', b.mode);
    break;
  }
}
await shot(page, '62-cutter-later');
console.log('body', JSON.stringify(await body(page)).slice(0, 300));
console.log(errors.slice(0, 5));
await browser.close();
