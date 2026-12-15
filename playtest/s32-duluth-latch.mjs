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
for (let shift = 1; shift <= 3; shift++) {
  if (shift === 3) {
  }
  await go(-90, 43.5);
  console.log('shift', shift, 'counter', JSON.stringify(await pr()));
  await page.evaluate(() => window.__glpFoot.interact());
  await page.waitForTimeout(2000);
  if (!(await T('tally-sign').count())) {
    console.log('no sheet');
    break;
  }
  await T('tally-sign').click();
  await page.waitForTimeout(2000);
  console.log('sheet:', (await txt('warehouse')).replace(/.*Trusted|.*Paid/, 'Paid').slice(0, 330));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(1000);
  const known = /know the rounds|slip the bolt/.test(await txt('warehouse'));
  for (let c = 1; c <= 4; c++) {
    await go(-86, 42.2);
    await hold();
    await go(-83, 50.2);
    if (c === 4 && shift >= 2) {
      console.log('last stack offer', JSON.stringify(await pr()));
    }
    await hold();
    if (c === 4) {
      console.log('after last crate', JSON.stringify(await pr()));
      await shot(page, '110-shift' + shift + '-last');
    }
  }
  console.log(
    'purse',
    await page.evaluate(() => window.__glpJobs.purse()),
    'hand',
    JSON.stringify(
      await page.evaluate(() => window.__glpJobs.state().hands?.['job.freight_house']),
    ).slice(0, 300),
  );
  if (shift >= 2) {
    // try the side door
    const d = doors.find((d) => /door3/.test(d.id));
    if (d) {
      await go(d.x, d.z + 1.2, 0);
      console.log(
        'at door3',
        JSON.stringify(await pr()),
        'locked',
        JSON.stringify(
          await page.evaluate(
            () => window.__glpFoot.heist().doors.find((x) => /door3/.test(x.id))?.locked,
          ),
        ),
      );
      await shot(page, '111-door3-shift' + shift);
    }
  }
  await page.evaluate(() => window.__glpFoot.hour(33));
  await page.waitForTimeout(2500);
}
await page.evaluate(() => window.__glpFoot.hour(-4));
await page.waitForTimeout(2500);
console.log(
  'day/hour',
  await txt('hud-clock'),
  'latchNight',
  await page.evaluate(() => window.__glpJobs.state().hands['job.freight_house'].latchNight),
);
console.log(
  'doors at 20:00 on a latched night',
  JSON.stringify(
    await page.evaluate(() =>
      window.__glpFoot
        .heist()
        .doors.filter((d) => /freight_house/.test(d.id))
        .map((d) => d.id.slice(-5) + ':' + d.locked),
    ),
  ),
);
await go(-81, 52.2, 0);
console.log('prompt at door3', JSON.stringify(await pr()));
await shot(page, '112-door3-night');
console.log(errors.slice(0, 5));
await browser.close();
