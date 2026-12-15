import { open, body, shot } from './lib.mjs';
const { browser, page, errors } = await open('/?debug');
const T = (id) => page.getByTestId(id);
await page.waitForTimeout(8000);
await T('menu-new-run').click();
await page.waitForTimeout(600);
await T('background-ex_navy').click();
await page.waitForTimeout(400);
await T('create-start').click();
await page.waitForTimeout(12000);
const b = await body(page);
console.log(b.zone, b.ashore, b.mode);
console.log(
  'vis',
  await page.evaluate(() =>
    [...document.querySelectorAll('[data-testid]')]
      .filter((e) => e.offsetParent)
      .map((e) => e.dataset.testid)
      .filter((x) => !x.startsWith('buy') && !x.startsWith('sell') && !x.startsWith('market-row'))
      .join(' '),
  ),
);
await shot(page, '09-exnavy-start');
if (await T('intro-close').count()) {
  await T('intro-close').click();
  await page.waitForTimeout(1500);
  await shot(page, '10-exnavy-after-intro');
  console.log('port after intro', await T('port-screen').count(), (await body(page)).ashore);
}
console.log(errors);
await browser.close();
