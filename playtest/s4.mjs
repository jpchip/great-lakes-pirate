import { open, body, shot, hud } from './lib.mjs';
const { browser, page, errors } = await open('/?debug&newrun=deckhand&seed=pt1');
const T = (id) => page.getByTestId(id);
const vis = () =>
  page.evaluate(() =>
    [...document.querySelectorAll('[data-testid]')]
      .filter((e) => e.offsetParent)
      .map((e) => e.dataset.testid)
      .join(' '),
  );
await page.waitForTimeout(12000);
console.log(await vis());
if (await T('intro-close').count()) await T('intro-close').click();
await page.waitForTimeout(1000);
await page.keyboard.press('KeyP');
await page.waitForTimeout(1500);
await shot(page, '04-port-open');
console.log('PORT', await vis());
console.log(
  await page.evaluate(() =>
    document.querySelector('[data-testid^="port"]')?.innerText.slice(0, 900),
  ),
);
console.log('errors', errors);
await browser.close();
