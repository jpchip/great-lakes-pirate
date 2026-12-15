import { open, body, shot } from './lib.mjs';
const { browser, page, errors } = await open('/?play&debug&newrun=deckhand&seed=jail1');
const T = (id) => page.getByTestId(id);
const txt = async (id) =>
  (await T(id).count()) ? (await T(id).first().innerText()).replace(/\s+/g, ' ') : '-';
await page.waitForFunction(() => '__glpCapture' in window, null, { timeout: 90000 });
await page.waitForTimeout(8000);
if (await T('intro-close').count()) await T('intro-close').click();
const vis = () =>
  page.evaluate(() =>
    [...document.querySelectorAll('[data-testid]')]
      .filter((e) => e.offsetParent)
      .map((e) => e.dataset.testid)
      .filter((x) => !/^(buy|sell|market|hud|port-tab)/.test(x))
      .join(' '),
  );
await page.evaluate(() => {
  window.__glpLaw.setTier('region.apostles', 3);
  window.__glpCapture.capture('region.apostles');
});
await page.waitForTimeout(5000);
console.log('vis', await vis());
console.log('jail:', (await txt('jail-screen')).slice(0, 900));
await shot(page, '130-jail-cell');
console.log(
  'state',
  JSON.stringify(await page.evaluate(() => window.__glpCapture.state())).slice(0, 400),
);
// leave via buttons
const btns = await page.evaluate(() =>
  [...document.querySelectorAll('[data-testid=jail-screen] button')].map(
    (b) => b.dataset.testid + ':' + b.innerText,
  ),
);
console.log('buttons', btns.join(' | '));
await T('jail-serve').click();
await page.waitForTimeout(4000);
console.log('after serve vis', await vis());
console.log('release:', (await txt('jail-screen')).slice(0, 700));
await shot(page, '131-released');
const b = await body(page);
console.log(
  'mode',
  b.mode,
  'ashore',
  b.ashore,
  'docked',
  await page.evaluate(() => window.__glpPort.docked()),
  'purse',
  await page.evaluate(() => window.__glpEconomy.purse()),
  await txt('hud-clock'),
);
if (await T('jail-screen').count()) {
  const bt = await page.evaluate(() =>
    [...document.querySelectorAll('[data-testid=jail-screen] button')].map(
      (b) => b.dataset.testid + ':' + b.innerText,
    ),
  );
  console.log('btns', bt.join(' | '));
}
console.log(errors.slice(0, 5));
await browser.close();
