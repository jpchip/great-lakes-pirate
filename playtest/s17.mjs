import { open, body, shot } from './lib.mjs';
const { browser, page, errors } = await open('/?play&debug&newrun=deckhand&docked=bayfield');
const T = (id) => page.getByTestId(id);
const txt = async (id) =>
  (await T(id).count()) ? (await T(id).first().innerText()).replace(/\s+/g, ' ') : '-';
await page.waitForFunction(() => '__glpContracts' in window, null, { timeout: 90000 });
await page.waitForTimeout(8000);
if (await T('intro-close').count()) await T('intro-close').click();
await T('port-tab-freight').click();
await page.waitForTimeout(1500);
await shot(page, '25-freight-board');
const ids = await page.evaluate(() =>
  [...document.querySelectorAll('[data-testid]')]
    .filter((e) => e.offsetParent && /contract|offer|freight/.test(e.dataset.testid))
    .map((e) => e.dataset.testid),
);
console.log(ids.join(' '));
console.log((await txt('port-screen')).slice(0, 700));
const acc = ids.find((i) => /accept/.test(i));
if (acc) {
  await T(acc).click();
  await page.waitForTimeout(1500);
  await shot(page, '26-accepted');
  console.log(
    'state',
    JSON.stringify(await page.evaluate(() => window.__glpContracts.state())).slice(0, 500),
  );
  console.log((await txt('port-screen')).slice(0, 500));
}
console.log(errors);
await browser.close();
