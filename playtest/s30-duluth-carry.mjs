import { open, body, shot } from './lib.mjs';
const { browser, page, errors } = await open(
  '/?play&debug&newrun=deckhand&date=1901-01-15&hour=9&harbor=duluth',
);
const T = (id) => page.getByTestId(id);
const txt = async (id) =>
  (await T(id).count()) ? (await T(id).first().innerText()).replace(/\s+/g, ' ') : '-';
await page.waitForFunction(() => '__glpFoot' in window && '__glpJobs' in window, null, {
  timeout: 90000,
});
await page.waitForTimeout(8000);
if (await T('intro-close').count()) await T('intro-close').click();
console.log(
  'docked',
  await page.evaluate(() => window.__glpPort.docked()),
  (await body(page)).zone,
);
if (
  (await T('port-screen').count()) &&
  (await T('port-close')
    .isVisible()
    .catch(() => false))
)
  await T('port-close').click();
console.log(
  'dock',
  await page.evaluate(() => window.__glpPort.dock('duluth') || window.__glpPort.dock('')),
);
await page.waitForTimeout(8000);
if (
  (await T('port-screen').count()) &&
  (await T('port-close')
    .isVisible()
    .catch(() => false))
)
  await T('port-close').click();
await page.waitForTimeout(1500);
console.log('land', JSON.stringify(await page.evaluate(() => window.__glpFoot.land())));
await page.waitForFunction(() => document.body.dataset.ashore === 'foot', null, { timeout: 90000 });
await page.waitForTimeout(4000);
const pr = () =>
  page.evaluate(() => ({
    p: window.__glpFoot.state().prompt,
    o: window.__glpFoot.tools().offer,
    h: window.__glpFoot.heist().prompt,
  }));
await page.evaluate(() => window.__glpFoot.teleportLocal(-90, 43.5, 0));
await page.waitForTimeout(3000);
console.log('at foreman', JSON.stringify(await pr()));
await shot(page, '100-duluth-foreman');
await page.evaluate(() => window.__glpFoot.interact());
await page.waitForTimeout(2500);
console.log(
  'vis',
  await page.evaluate(() =>
    [...document.querySelectorAll('[data-testid]')]
      .filter((e) => e.offsetParent)
      .map((e) => e.dataset.testid)
      .filter((x) => /tally|warehouse|job|foot|carry/.test(x))
      .join(' '),
  ),
);
await shot(page, '101-tally-on-foot');
console.log('sheet', (await txt('warehouse')).slice(0, 400));
await T('tally-sign').click();
await page.waitForTimeout(2500);
await shot(page, '102-signed-on-foot');
console.log('after sign', (await txt('warehouse')).slice(0, 500));
console.log('state', JSON.stringify(await pr()), await body(page).then((b) => b.ashore));
await page.keyboard.press('Escape');
await page.waitForTimeout(1200);
const go = async (x, z, h) => {
  await page.evaluate(([x, z, h]) => window.__glpFoot.teleportLocal(x, z, h), [x, z, h]);
  await page.waitForTimeout(1800);
};
console.log('closed', await T('tally-sheet').count(), JSON.stringify(await pr()));
for (let c = 1; c <= 4; c++) {
  await go(-86, 42.2, 0);
  console.log(c, 'at pickup', JSON.stringify(await pr()));
  if (c === 1) await shot(page, '103-pickup');
  await page.keyboard.down('KeyF');
  await page.waitForTimeout(3500);
  await page.keyboard.up('KeyF');
  await page.waitForTimeout(1000);
  console.log(
    c,
    'after F',
    JSON.stringify(await pr()),
    'carrying',
    JSON.stringify(await page.evaluate(() => window.__glpFoot.heist().carrying)),
  );
  if (c === 1) await shot(page, '104-carrying');
  await go(-83, 50.2, 0);
  console.log(c, 'at stack', JSON.stringify(await pr()));
  await page.keyboard.down('KeyF');
  await page.waitForTimeout(3500);
  await page.keyboard.up('KeyF');
  await page.waitForTimeout(1000);
  console.log(c, 'after stack', JSON.stringify(await pr()));
}
await shot(page, '105-after-four');
console.log(
  'purse',
  await page.evaluate(() => window.__glpJobs.purse()),
  'clock',
  await txt('hud-clock'),
);
console.log(errors);
await browser.close();
