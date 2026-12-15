import { open, body, shot } from './lib.mjs';
const { browser, page, errors } = await open('/?play&debug&newrun=deckhand&seed=ice1');
const T = (id) => page.getByTestId(id);
const txt = async (id) =>
  (await T(id).count()) ? (await T(id).first().innerText()).replace(/\s+/g, ' ') : '-';
const ev = (f) => page.evaluate(f);
await page.waitForFunction(() => '__glpFoot' in window && '__glpCold' in window, null, {
  timeout: 90000,
});
await page.waitForTimeout(8000);
if (await T('intro-close').count()) await T('intro-close').click();
await page.waitForFunction(() => window.__glpFoot.dock('bayfield_city'), null, { timeout: 60000 });
await ev(() => window.__glpIce.skipTo('1901-02-05'));
await page.waitForTimeout(3000);
console.log('road', JSON.stringify(await ev(() => window.__glpCold.road())).slice(0, 200));
if (
  (await T('port-screen').count()) &&
  (await T('port-close')
    .isVisible()
    .catch(() => false))
)
  await T('port-close').click();
await ev(() => void window.__glpFoot.land());
await page.waitForTimeout(4000);
await ev(() => window.__glpCold.toRoad());
await page.waitForTimeout(2500);
await shot(page, '150-on-the-ice');
console.log(
  'cold',
  JSON.stringify(await ev(() => window.__glpCold.state?.() || 'n/a')).slice(0, 200),
);
await ev(() => window.__glpCold.toShip(1));
await page.waitForTimeout(1500);
const pr = () => ev(() => window.__glpFoot.state().prompt);
console.log('prompt', await pr());
await ev(() => window.__glpFoot.interact());
await page.waitForTimeout(1500);
console.log('prompt', await pr());
await ev(() => window.__glpFoot.interact());
await page.waitForTimeout(1500);
await shot(page, '151-sled-picker');
console.log('picker:', (await txt('sled-dialog')).slice(0, 400));
await T('sled-fill').click();
await page.waitForTimeout(500);
await T('sled-close').click();
await page.waitForTimeout(800);
await page.keyboard.down('KeyW');
await page.waitForTimeout(3000);
await page.keyboard.up('KeyW');
await shot(page, '152-hauling');
for (const t of [0.25, 0.5, 0.75, 0.99]) {
  await ev(() => 0);
  await page.evaluate((a) => window.__glpCold.walk(a), t);
  await page.waitForTimeout(500);
}
await page.waitForTimeout(2000);
console.log('at post prompt', await pr());
await shot(page, '153-trading-post');
const p0 = await ev(() => window.__glpCold.purse());
await ev(() => window.__glpFoot.interact());
await page.waitForTimeout(1500);
console.log('purse', p0, '->', await ev(() => window.__glpCold.purse()));
console.log(errors.slice(0, 5));
await browser.close();
