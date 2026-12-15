import { open, body, shot, hud } from './lib.mjs';
const { browser, page, errors } = await open('/');
await page.waitForTimeout(12000);
console.log('menu body', await body(page));
await shot(page, '01-front-menu');
const ids = await page.evaluate(() =>
  [...document.querySelectorAll('[data-testid]')]
    .filter((e) => e.offsetParent)
    .map((e) => e.dataset.testid + ' | ' + e.textContent.trim().slice(0, 50)),
);
console.log(ids.join('\n'));
console.log('errors', errors);
await browser.close();
