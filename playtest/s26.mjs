import { open, body, shot } from './lib.mjs';
const { browser, page, errors } = await open(
  '/?play&debug&newrun=deckhand&seed=pt1&docked=bayfield',
);
const T = (id) => page.getByTestId(id);
const txt = async (id) =>
  (await T(id).count()) ? (await T(id).first().innerText()).replace(/\s+/g, ' ') : '-';
await page.waitForFunction(() => '__glpContracts' in window, null, { timeout: 90000 });
await page.waitForTimeout(8000);
if (await T('intro-close').count()) await T('intro-close').click();
const p0 = await page.evaluate(() => window.__glpEconomy.purse());
await T('port-tab-freight').click();
await page.waitForTimeout(1000);
console.log((await txt('offers-table')).slice(0, 400));
await page.getByRole('button', { name: 'Take' }).first().click();
await page.waitForTimeout(1500);
const c = await page.evaluate(() =>
  window.__glpContracts.state().active.map((a) => ({
    to: a.to,
    good: a.good,
    qty: a.qty,
    pay: a.payCents,
    dep: a.depositCents,
  })),
);
console.log(JSON.stringify(c), 'purse', await txt('port-purse'));
const to = c[0].to;
console.log('p0', p0, 'offer-vs-state check');
console.log('purse pre', await page.evaluate(() => window.__glpEconomy.purse()));
console.log(
  'arrive early?',
  JSON.stringify(await page.evaluate((t) => window.__glpContracts.arrive(t), to)).slice(0, 1500),
);
// open destination port screen
await page.evaluate((t) => window.__glpPort.open(t.replace('port.', '')), to);
await page.waitForTimeout(1500);
console.log(
  'opened',
  await page.evaluate(() => window.__glpPort.docked()),
  await txt('port-title'),
);
console.log(
  'arrive at dest',
  JSON.stringify(await page.evaluate((t) => window.__glpContracts.arrive(t), to)).slice(0, 400),
);
console.log(
  'purse post (economy)',
  await page.evaluate(() => window.__glpEconomy.purse()),
  'standing',
  JSON.stringify(await page.evaluate(() => window.__glpContracts.standing())),
);
await page.waitForTimeout(1000);
console.log('purse', await txt('port-purse'), '| hold', (await txt('port-hold')).slice(0, 100));
await shot(page, '80-delivery');
console.log(errors);
await browser.close();
