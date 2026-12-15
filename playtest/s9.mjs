import { open, body, shot } from './lib.mjs';
const { browser, page, errors } = await open(
  '/?play&debug&newrun=ex_navy&weather=calm&zone=zone.two_harbors&site=north_shore',
);
const T = (id) => page.getByTestId(id);
await page.waitForFunction(() => '__glpFoot' in window, null, { timeout: 60000 });
await page.waitForTimeout(8000);
if (await T('intro-close').count()) await T('intro-close').click();
await shot(page, 'kedge-0-start');
const st = () =>
  page.evaluate(() => {
    const s = window.__glpFoot.state();
    return JSON.stringify({ a: s.active, boat: s.inBoat, p: s.prompt, at: s.at });
  });
console.log(await st(), (await body(page)).ashore, 'port?', await T('port-screen').count());
console.log(await page.evaluate(() => Object.keys(window.__glpFoot).join(' ')));
await browser.close();
