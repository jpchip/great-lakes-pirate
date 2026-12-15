import { open, body, shot } from './lib.mjs';
const { browser, page, errors } = await open('/?play&debug&newrun=deckhand&seed=pk1');
const T = (id) => page.getByTestId(id);
const txt = async (id) =>
  (await T(id).count()) ? (await T(id).first().innerText()).replace(/\s+/g, ' ') : '-';
await page.waitForFunction(() => '__glpPoker' in window && '__glpFoot' in window, null, {
  timeout: 90000,
});
await page.waitForTimeout(8000);
if (await T('intro-close').count()) await T('intro-close').click();
await page.evaluate(() => {
  window.__glpFoot.hour(21);
  window.__glpPoker.give(50000);
  window.__glpEvents.fire('event.poker_night', 'port.washburn');
  window.__glpEvents.fire('event.poker_night', 'port.washburn');
  window.__glpPort.open('port.washburn');
});
await page.waitForTimeout(2000);
await T('port-tab-saloon').click();
await page.waitForTimeout(800);
console.log('hint', await txt('cards-hint'));
await T('port-tab-cards').click();
await page.waitForTimeout(800);
await shot(page, '140-poker-idle');
console.log('offer', await txt('card-offer'));
await T('card-stake')
  .selectOption('cash')
  .catch((e) => console.log('stake opts', e.message.slice(0, 80)));
const purse0 = await page.evaluate(() => window.__glpEconomy.purse());
await T('card-deal').click();
await page.waitForTimeout(1500);
await shot(page, '141-poker-dealt');
console.log(
  'hand cards',
  await T('card-hand').locator('.playing-card').count(),
  'phase',
  await T('card-table').getAttribute('data-phase'),
);
console.log('table text', (await txt('card-table')).slice(0, 400));
for (let i = 0; i < 12; i++) {
  const ph = await T('card-table').getAttribute('data-phase');
  if (['done', 'over', 'caught'].includes(ph)) break;
  if (ph === 'draw') await T('card-draw').click();
  else if (await T('card-call').isVisible()) await T('card-call').click();
  else await T('card-check').click();
  await page.waitForTimeout(700);
}
await shot(page, '142-poker-end');
console.log(
  'phase',
  await T('card-table').getAttribute('data-phase'),
  '| log',
  (await txt('card-log')).slice(-300),
);
console.log(
  'purse',
  purse0,
  '->',
  await page.evaluate(() => window.__glpEconomy.purse()),
  JSON.stringify(await page.evaluate(() => window.__glpPoker.state())).slice(0, 300),
);
console.log(errors.slice(0, 5));
await browser.close();
