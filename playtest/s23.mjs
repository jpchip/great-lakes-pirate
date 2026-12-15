import { open, body, shot } from './lib.mjs';
const { browser, page, errors } = await open(
  '/?play&debug&newrun=deckhand&date=1901-01-15&hour=9&docked=bayfield',
);
const T = (id) => page.getByTestId(id);
const txt = async (id) =>
  (await T(id).count()) ? (await T(id).first().innerText()).replace(/\s+/g, ' ') : '-';
await page.waitForFunction(() => '__glpJobs' in window, null, { timeout: 90000 });
await page.waitForTimeout(8000);
if (await T('intro-close').count()) await T('intro-close').click();
console.log(
  'tabs',
  await page.evaluate(() =>
    [...document.querySelectorAll('[data-testid^="port-tab-"]')]
      .map((e) => e.dataset.testid.slice(9))
      .join(' '),
  ),
);
await shot(page, '70-winter-port');
const tab = T('port-tab-warehouse');
if (await tab.count()) {
  await tab.click();
  await page.waitForTimeout(1500);
  await shot(page, '71-warehouse');
  console.log((await txt('port-screen')).slice(0, 900));
  console.log(
    await page.evaluate(() =>
      [...document.querySelectorAll('[data-testid]')]
        .filter((e) => e.offsetParent && /job|ware|shift|sign|count/.test(e.dataset.testid))
        .map((e) => e.dataset.testid)
        .join(' '),
    ),
  );

  await T('tally-sign').click();
  await page.waitForTimeout(2000);
  await shot(page, '72-signed');
  console.log('after sign:', (await txt('port-screen')).slice(0, 700));
  console.log(
    'clock',
    await txt('hud-clock'),
    '| standing',
    JSON.stringify(await page.evaluate(() => window.__glpContracts.standing())).slice(0, 200),
  );
  const again = T('tally-sign');
  console.log('second sign possible', await again.count());
} else console.log('no warehouse tab; port text:', (await txt('port-screen')).slice(0, 500));
console.log(errors.slice(0, 5));
await browser.close();
