import { open, body, shot } from './lib.mjs';
const { browser, page, errors } = await open('/?debug&play&encounter=tug&ship=t1');
const T = (id) => page.getByTestId(id);
const txt = async (id) =>
  (await T(id).count()) ? (await T(id).first().innerText()).replace(/\s+/g, ' ') : '-';
await page.waitForFunction(() => '__glpCombat' in window, null, { timeout: 90000 });
await page.waitForFunction(() => document.body.dataset.zone === 'arena', null, { timeout: 90000 });
await page.waitForTimeout(6000);
await shot(page, '13-combat-arena');
await page.evaluate(() => {
  const c = window.__glpCombat;
  c.arm('weapon.swivel', 'bow');
  c.powder(6);
});
for (let i = 0; i < 10; i++) {
  await page.keyboard.press('Tab');
  await page.waitForTimeout(700);
  if (
    await T('aim-hud')
      .isVisible()
      .catch(() => false)
  )
    break;
}
console.log(
  'aim hud',
  await T('aim-hud')
    .isVisible()
    .catch(() => false),
  await txt('aim-title'),
);
await page.evaluate(() => window.__glpCombat.aimAtShip('dev.tug'));
await page.waitForTimeout(1500);
await shot(page, '14-aim-laid');
for (let n = 0; n < 4; n++) {
  const r = await page.evaluate(() => window.__glpCombat.aimFire());
  await page.waitForTimeout(1200);
  console.log('fire', JSON.stringify(r), await txt('aim-status'));
  await page.waitForTimeout(6500);
  await page.evaluate(() => window.__glpCombat.aimAtShip('dev.tug')).catch(() => {});
}
await shot(page, '15-after-volleys');
console.log(
  'ships',
  JSON.stringify(await page.evaluate(() => window.__glpCombat.ships?.())).slice(0, 400),
);
console.log(
  'cap',
  JSON.stringify(
    await page.evaluate(() =>
      window.__glpTargets.captains().map((c) => ({ id: c.id, phase: c.phase })),
    ),
  ),
);
console.log(
  'status',
  await txt('hud-status'),
  '| body',
  JSON.stringify((await body(page)).combatCue),
  (await body(page)).chase,
);
console.log(errors.slice(0, 5));
await browser.close();
