import { open, body, shot } from './lib.mjs';
const { browser, page, errors } = await open(
  '/?play&debug&newrun=ex_navy&weather=calm&zone=zone.two_harbors',
);
await page.waitForFunction(() => '__glpPort' in window, null, { timeout: 60000 });
await page.waitForTimeout(8000);
console.log(
  await page.evaluate(() =>
    Object.keys(window)
      .filter((k) => k.startsWith('__glp'))
      .join(' '),
  ),
);
console.log((await body(page)).startPose, (await body(page)).start);
await shot(page, 'kedge-0-start');
await browser.close();
