import { open, body, shot } from './lib.mjs';
const { browser, page, errors } = await open('/?debug&play&encounter=tug');
const T = (id) => page.getByTestId(id);
const txt = async (id) =>
  (await T(id).count()) ? (await T(id).first().innerText()).replace(/\s+/g, ' ') : '-';
await page.waitForFunction(() => '__glpBoarding' in window && '__glpCombat' in window, null, {
  timeout: 90000,
});
await page.waitForFunction(() => document.body.dataset.arena === 'ship', null, { timeout: 90000 });
await page.waitForTimeout(5000);
await shot(page, '30-boarding-start');
console.log(
  'board unarmed',
  JSON.stringify(
    await page.evaluate(() => {
      window.__glpBoarding.lay('dev.tug');
      return window.__glpBoarding.board();
    }),
  ),
);
await page.evaluate(() => {
  window.__glpCombat.arm('weapon.swivel', 'bow');
  window.__glpCombat.powder(4);
});
let ph = '';
const t0 = Date.now();
for (let i = 0; i < 20 && ph !== 'struck'; i++) {
  await page.evaluate(() => {
    const h = window.__glpBoarding.astern('dev.tug', 150) ?? 0;
    window.__glpCombat.fire(h + 20, 250, 'ammo.warning');
  });
  await page.waitForTimeout(7000);
  ph = await page.evaluate(
    () => window.__glpTargets.captains().find((c) => c.id === 'dev.tug')?.phase ?? '',
  );
  console.log(Math.round((Date.now() - t0) / 1000) + 's phase', ph, await txt('hud-status'));
}
await shot(page, '31-tug-struck');
const op = await page.evaluate(() => {
  window.__glpBoarding.lay('dev.tug');
  return window.__glpBoarding.board();
});
console.log('board', JSON.stringify(op));
await page.waitForTimeout(1500);
console.log(
  'stage',
  await T('boarding-screen')
    .getAttribute('data-stage')
    .catch(() => null),
);
await shot(page, '32-boarding-loot');
console.log((await txt('boarding-screen')).slice(0, 500));
await T('loot-take-cash').click();
await page.waitForTimeout(800);
console.log('after cash', (await txt('boarding-screen')).match(/Purse \$[\d.]+/)?.[0]);
await T('loot-done').click();
await page.waitForTimeout(1200);
console.log(
  'stage',
  await T('boarding-screen')
    .getAttribute('data-stage')
    .catch(() => null),
);
await shot(page, '33-aftermath');
console.log((await txt('boarding-screen')).slice(0, 400));
await T('aftermath-letGo')
  .click()
  .catch((e) => console.log('no letGo'));
await page.waitForTimeout(1500);
console.log(
  'screen left',
  await T('boarding-screen').count(),
  await txt('hud-status'),
  await txt('hud-law'),
);
await shot(page, '34-after-boarding');
console.log(errors);
await browser.close();
