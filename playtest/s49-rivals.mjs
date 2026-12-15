import { open, body, shot } from './lib.mjs';
const { browser, page, errors } = await open('/?play&debug&newrun=deckhand&seed=riv1');
const T = (id) => page.getByTestId(id);
const txt = async (id) =>
  (await T(id).count()) ? (await T(id).first().innerText()).replace(/\s+/g, ' ') : '-';
await page.waitForFunction(() => '__glpRivals' in window, null, { timeout: 90000 });
await page.waitForTimeout(8000);
if (await T('intro-close').count()) await T('intro-close').click();
const id = await page.evaluate(() => window.__glpRivals.emerge());
console.log(
  'emerge',
  id,
  JSON.stringify(await page.evaluate(() => window.__glpRivals.list())).slice(0, 400),
);
console.log(
  'talk',
  JSON.stringify(
    await page.evaluate(() => window.__glpEvents.talk().flatMap((t) => t.lines)),
  ).slice(0, 600),
);
console.log('parley', await page.evaluate((i) => window.__glpRivals.parley(i), id));
console.log(
  'letters',
  JSON.stringify(
    await page.evaluate(() =>
      window.__glpEvents.letters().map((l) => ({ from: l.from, body: l.body.slice(0, 350) })),
    ),
  ).slice(0, 900),
);
console.log('raid', await page.evaluate((i) => window.__glpRivals.raid(i), id));
console.log(
  'contact',
  JSON.stringify(await page.evaluate((i) => window.__glpRivals.contact(i), id)),
);
console.log(
  'defeat',
  await page.evaluate((i) => window.__glpRivals.defeat(i), id),
  'leads',
  JSON.stringify(await page.evaluate(() => window.__glpDiscovery.leads())).slice(0, 300),
);
// the journal / ledger
await page.keyboard.press('KeyJ');
await page.waitForTimeout(1500);
await shot(page, '210-journal');
console.log(errors.slice(0, 5));
await browser.close();
