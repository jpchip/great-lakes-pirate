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
await page.evaluate(() => window.__glpPort.dock('duluth') || window.__glpPort.dock(''));
await page.waitForTimeout(8000);
if (
  (await T('port-screen').count()) &&
  (await T('port-close')
    .isVisible()
    .catch(() => false))
)
  await T('port-close').click();
await page.waitForTimeout(1500);
await page.evaluate(() => window.__glpFoot.land());
await page.waitForFunction(() => document.body.dataset.ashore === 'foot', null, { timeout: 90000 });
await page.waitForTimeout(4000);
const pr = () =>
  page.evaluate(() => ({ o: window.__glpFoot.tools().offer, p: window.__glpFoot.state().prompt }));
const go = async (x, z, h = 0) => {
  await page.evaluate(([x, z, h]) => window.__glpFoot.teleportLocal(x, z, h), [x, z, h]);
  await page.waitForTimeout(1800);
};
const hold = async (s = 3500) => {
  await page.keyboard.down('KeyF');
  await page.waitForTimeout(s);
  await page.keyboard.up('KeyF');
  await page.waitForTimeout(800);
};
const doors = await page.evaluate(() =>
  window.__glpFoot.heist().doors.filter((d) => /freight_house/.test(d.id)),
);
console.log('doors', JSON.stringify(doors));
const hand = () =>
  page.evaluate(() => {
    const h = window.__glpJobs.state().hands;
    return JSON.stringify(
      Object.fromEntries(
        Object.entries(h).map(([k, v]) => [
          k.slice(4),
          { sh: v.shifts, sk: v.skims, sus: v.suspicion, fired: v.fired },
        ]),
      ),
    );
  });
await go(-90, 43.5);
await page.evaluate(() => window.__glpFoot.interact());
await page.waitForTimeout(2000);
await T('tally-skim-0').click();
await T('tally-skim-1').click();
await T('tally-sign').click();
await page.waitForTimeout(2000);
console.log('FULL sheet text:', (await txt('warehouse')).slice(0, 900));
console.log(
  'hand before',
  await hand(),
  'purse',
  await page.evaluate(() => window.__glpJobs.purse()),
);
await page.keyboard.press('Escape');
await page.waitForTimeout(800);
const r = await page.evaluate(() => window.__glpJobs.makeGood('job.freight_house'));
console.log('makeGood ->', JSON.stringify(r));
console.log(
  'hand after',
  await hand(),
  'purse',
  await page.evaluate(() => window.__glpJobs.purse()),
);
await page.evaluate(() => window.__glpFoot.hour(33));
await page.waitForTimeout(2500);
await go(-90, 43.5);
const p = await pr();
console.log('next day counter', JSON.stringify(p));
await shot(page, '230-after-make-good');
console.log(errors.slice(0, 5));
await browser.close();
process.exit(0);
console.log(errors.slice(0, 5));
await browser.close();
process.exit(0);
