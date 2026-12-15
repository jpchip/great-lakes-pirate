import { open, body, shot } from './lib.mjs';
const { browser, page, errors } = await open(
  '/?play&debug&newrun=fisherman&seed=feud1&harbor=bayfield',
);
const T = (id) => page.getByTestId(id);
const txt = async (id) =>
  (await T(id).count()) ? (await T(id).first().innerText()).replace(/\s+/g, ' ') : '-';
await page.waitForFunction(() => '__glpFeud' in window, null, { timeout: 90000 });
await page.waitForTimeout(8000);
if (await T('intro-close').count()) await T('intro-close').click();
const st = () => page.evaluate(() => JSON.stringify(window.__glpFeud.state()));
console.log('start', await st());
await page.evaluate(() => {
  const e = window.__glpEconomy;
  for (let i = 0; i < 3; i++) {
    e.buy('port.bayfield', 'good.salted_fish', 2);
    e.sell('port.bayfield', 'good.salted_fish', 2);
  }
});
console.log('after 3 fish sales', await st());
await page.evaluate(() => window.__glpEconomy.buy('port.bayfield', 'good.salted_fish', 4));
if (await T('port-close').count())
  await T('port-close')
    .click()
    .catch(() => {});
await page.keyboard.press('KeyF');
await page.waitForTimeout(5000);
await page.evaluate(() => window.__glpPort.dock('bayfield_city'));
await page.waitForTimeout(7000);
console.log('market tag', await txt('feud-good.salted_fish'));
await shot(page, '200-feud-undercut-market');
await T('port-tab-harbor').click();
await page.waitForTimeout(800);
const L = T('harbor-letter').filter({ hasText: 'Your fish' });
await L.locator('summary').click();
await page.waitForTimeout(500);
console.log('letter:', (await L.innerText()).replace(/\s+/g, ' ').slice(0, 700));
await shot(page, '201-feud-letter');
await page.evaluate(() => {
  const e = window.__glpEconomy;
  e.sell('port.bayfield', 'good.salted_fish', 2);
  e.sell('port.bayfield', 'good.salted_fish', 1);
});
console.log('after more sales', await st());
await T('port-tab-market').click();
await page.waitForTimeout(800);
console.log(
  'market tag',
  await txt('feud-good.salted_fish'),
  'sell disabled',
  await T('sell-good.salted_fish').isDisabled(),
);
await shot(page, '202-feud-turned-away');
await page.evaluate(() => {
  for (const c of ['crime.piracy', 'crime.piracy', 'crime.sinking'])
    window.__glpLaw.commit(c, 'region.chequamegon', 'none', 'ship', 'company.hollister_fish');
});
console.log('after robbing tugs', await st());
await T('port-tab-harbor').click();
await page.waitForTimeout(800);
console.log(
  'letters:',
  await page.evaluate(() =>
    [...document.querySelectorAll('[data-testid=harbor-letter]')]
      .map((e) => e.innerText.replace(/\s+/g, ' ').slice(0, 90))
      .join(' || '),
  ),
);
console.log(errors.slice(0, 5));
await browser.close();
