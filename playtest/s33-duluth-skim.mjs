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
for (let shift = 1; shift <= 8; shift++) {
  await go(-90, 43.5);
  const p = await pr();
  await page.evaluate(() => window.__glpFoot.interact());
  await page.waitForTimeout(2000);
  if (!(await T('tally-sign').count())) {
    console.log(
      'shift',
      shift,
      'no sheet; prompt',
      JSON.stringify(p),
      'text',
      (await txt('warehouse')).slice(-300),
    );
    await shot(page, '122-no-sheet-' + shift);
    break;
  }
  await T('tally-skim-0')
    .click()
    .catch(() => {});
  await T('tally-skim-1')
    .click()
    .catch(() => {});
  await T('tally-sign').click();
  await page.waitForTimeout(2000);
  const t = await txt('warehouse');
  console.log(
    'shift',
    shift,
    '|',
    t
      .replace(/^.*?pays \$[\d.]+ a week\./, '')
      .replace(/ Mr\. Brandt has.*/, '')
      .slice(0, 330),
  );
  console.log(
    '   hand',
    await hand(),
    'purse',
    await page.evaluate(() => window.__glpJobs.purse()),
  );
  if (shift === 1 || shift >= 3) await shot(page, '121-skim-shift' + shift);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(800);
  await page.evaluate(() => window.__glpFoot.hour(33));
  await page.waitForTimeout(2500);
}
await page.evaluate(() => window.__glpPort.open('duluth')).catch(() => {});
await page.waitForTimeout(1500);
console.log(
  'law state',
  JSON.stringify(await page.evaluate(() => window.__glpLaw.state())).slice(0, 500),
);
if (await T('port-tab-harbor').count()) {
  await T('port-tab-harbor').click();
  await page.waitForTimeout(1200);
  console.log('harbor tab:', (await txt('port-screen')).slice(0, 600));
  await shot(page, '123-harbor-after-firing');
}
console.log(errors.slice(0, 5));
await browser.close();
process.exit(0);
