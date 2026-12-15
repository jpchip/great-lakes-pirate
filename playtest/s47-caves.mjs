import { open, body, shot } from './lib.mjs';
const { browser, page, errors } = await open('/?play&debug&newrun=poacher&seed=cave1&weather=calm');
const T = (id) => page.getByTestId(id);
await page.waitForFunction(() => '__glpCaves' in window, null, { timeout: 90000 });
await page.waitForTimeout(8000);
if (await T('intro-close').count()) await T('intro-close').click();
if (await T('port-close').count()) await T('port-close').click();
await page.waitForTimeout(1000);
const out = [];
for (const id of ['cave.devils_first', 'cave.devils_grotto', 'cave.sand_swallow']) {
  const zone = id.includes('sand') ? 'zone.apostles' : 'zone.apostles';
  const r = await page.evaluate((id) => window.__glpCaves.row(id), id);
  await page.waitForTimeout(3000);
  console.log(
    id,
    'row ->',
    r,
    JSON.stringify(await page.evaluate(() => window.__glpCaves.here())),
    (await body(page)).ashore,
  );
  await shot(page, '190-' + id.slice(5) + '-mouth');
  const w = await page.evaluate((id) => window.__glpCaves.walk(id), id);
  await page.waitForTimeout(3500);
  console.log(
    '  walk ->',
    w,
    JSON.stringify(await page.evaluate(() => window.__glpCaves.here())),
    'prompt',
    await page.evaluate(() => window.__glpFoot.state().prompt),
  );
  await shot(page, '191-' + id.slice(5) + '-inside');
}
console.log(errors.slice(0, 5));
await browser.close();
