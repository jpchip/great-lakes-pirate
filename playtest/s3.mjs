import { open, body, shot, hud } from './lib.mjs';
const { browser, page, errors } = await open('/');
await page.waitForTimeout(8000);
await page.getByTestId('menu-new-run').click();
await page.waitForTimeout(800);
await page.getByTestId('create-start').click();
const dump = async () =>
  page.evaluate(() =>
    [...document.querySelectorAll('[data-testid]')]
      .filter((e) => e.offsetParent)
      .map(
        (e) => e.dataset.testid + ' | ' + e.textContent.trim().replace(/\s+/g, ' ').slice(0, 110),
      )
      .join('\n'),
  );
for (let i = 0; i < 6; i++) {
  await page.waitForTimeout(4000);
  await shot(page, '03-intro-' + i);
  console.log('---', i, JSON.stringify(await body(page)).slice(0, 400));
  console.log(await dump());
}
console.log('errors', errors);
await browser.close();
