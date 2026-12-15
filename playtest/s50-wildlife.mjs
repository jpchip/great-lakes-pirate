import { open, body, shot } from './lib.mjs';
const { browser, page, errors } = await open('/?play&debug&newrun=poacher&seed=seed7');
const T = (id) => page.getByTestId(id);
await page.waitForFunction(() => '__glpIslands' in window && '__glpWildlife' in window, null, {
  timeout: 90000,
});
await page.waitForTimeout(6000);
if (await T('intro-close').count()) await T('intro-close').click();
if (await T('port-close').count())
  await T('port-close')
    .click()
    .catch(() => {});
await page.evaluate(() => window.__glpFoot.hour(10));
await page.waitForTimeout(500);
console.log('land', await page.evaluate(() => window.__glpIslands.land('island.stockton')));
await page.waitForTimeout(6000);
const here = () => page.evaluate(() => window.__glpWildlife.here?.() || null);
const pr = () => page.evaluate(() => window.__glpFoot.state().prompt);
const h0 = await here();
console.log('here keys', h0 ? Object.keys(h0).join(',') : null, 'animals', h0?.animals?.length);
await shot(page, '220-island-arrival');
await page.evaluate(() => window.__glpWildlife.toSign(0));
await page.waitForTimeout(1500);
console.log('sign prompt', await pr());
await shot(page, '221-sign');
const id = await page.evaluate(() => window.__glpWildlife.spawn('animal.deer', 14));
let shots = 0;
for (let k = 0; k < 6; k++) {
  const st = (await here()).animals.find((a) => a.id === id)?.state;
  if (st === 'dead' || st === 'wounded') break;
  await page.evaluate((d) => {
    const w = window.__glpWildlife;
    w.near(d, 14);
    w.face(d);
    w.shoot(d);
  }, id);
  shots++;
  await page.waitForTimeout(2700);
}
await page.waitForTimeout(3000);
console.log(
  'deer state after',
  shots,
  'shots',
  (await here()).animals.find((a) => a.id === id)?.state,
);
await shot(page, '222-deer-shot');
await page.evaluate((d) => window.__glpWildlife.near(d), id);
await page.waitForTimeout(1500);
console.log('prompt', await pr());
await page.keyboard.down('KeyF');
await page.waitForTimeout(6500);
await page.keyboard.up('KeyF');
await page.waitForTimeout(1000);
console.log('after dressing', await pr());
await shot(page, '223-dressed');
await page.evaluate(() => window.__glpFoot.interact());
await page.waitForTimeout(1500);
console.log('carrying', JSON.stringify((await here()).carrying));
const boat = await page.evaluate(() => window.__glpFoot.state().boat);
await page.evaluate((b) => window.__glpFoot.teleport(b.x, b.z), boat);
await page.waitForTimeout(1500);
console.log('at boat', await pr());
await page.evaluate(() => window.__glpFoot.interact());
await page.waitForTimeout(1500);
console.log(
  'venison aboard',
  JSON.stringify(
    await page.evaluate(() => window.__glpCold.cargo().filter((c) => c.good === 'good.venison')),
  ),
);
const bear = await page.evaluate(() => window.__glpWildlife.spawn('animal.bear', 18));
for (let i = 0; i < 6; i++) {
  await page.waitForTimeout(2000);
  const a = (await here()).animals.find((a) => a.id === bear);
  console.log(
    'bear',
    a?.state,
    'dist',
    a?.dist?.toFixed?.(1) ?? '',
    await page.evaluate(() => document.querySelector('[data-testid=foot-banner]')?.innerText || ''),
  );
  if (i === 1) await shot(page, '224-bear');
}
console.log(errors.slice(0, 5));
await browser.close();
