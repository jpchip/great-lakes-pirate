import { open, body, shot, hud } from './lib.mjs';
const { browser, page, errors } = await open('/');
await page.waitForTimeout(8000);
await page.getByTestId('menu-new-run').click();
await page.waitForTimeout(1500);
await shot(page, '02-new-run-screen');
const dump = async () =>
  page.evaluate(() =>
    [...document.querySelectorAll('[data-testid]')]
      .filter((e) => e.offsetParent)
      .map((e) => e.dataset.testid + ' | ' + e.textContent.trim().replace(/\s+/g, ' ').slice(0, 90))
      .join('\n'),
  );
console.log(await dump());
await browser.close();
