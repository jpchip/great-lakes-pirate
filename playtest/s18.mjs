import { open, body, shot } from './lib.mjs';
const { browser, page, errors } = await open('/?play&debug&newrun=deckhand&docked=bayfield');
const T = (id) => page.getByTestId(id);
const txt = async (id) =>
  (await T(id).count()) ? (await T(id).first().innerText()).replace(/\s+/g, ' ') : '-';
await page.waitForFunction(() => '__glpContracts' in window, null, { timeout: 90000 });
await page.waitForTimeout(8000);
if (await T('intro-close').count()) await T('intro-close').click();
await T('port-tab-freight').click();
await page.waitForTimeout(1000);
await page.getByRole('button', { name: 'Take' }).first().click();
await page.waitForTimeout(1500);
await shot(page, '26-accepted');
console.log((await txt('offers-table')).slice(0, 300));
console.log('purse', await txt('port-purse'), 'hold', (await txt('port-hold')).slice(0, 120));
console.log(
  'state',
  JSON.stringify(await page.evaluate(() => window.__glpContracts.state())).slice(0, 400),
);
console.log('first-week', await txt('first-week-tracker'));
// try deliver: open Superior port with hook
console.log(
  'arrive',
  JSON.stringify(await page.evaluate(() => window.__glpContracts.arrive('ashland'))).slice(0, 300),
);
await page.waitForTimeout(1000);
console.log(
  'purse after arrive',
  await txt('port-purse'),
  '| state',
  JSON.stringify(await page.evaluate(() => window.__glpContracts.state())).slice(0, 300),
);
await shot(page, '27-delivered');
console.log(errors);
await browser.close();
