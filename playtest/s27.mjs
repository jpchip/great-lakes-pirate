import { open, body, shot } from './lib.mjs';
const { browser, page, errors } = await open(
  '/?play&debug&newrun=lumberjack&zone=zone.siskiwit&ashore=siskiwit',
);
const T = (id) => page.getByTestId(id);
const txt = async (id) =>
  (await T(id).count()) ? (await T(id).first().innerText()).replace(/\s+/g, ' ') : '-';
await page.waitForFunction(() => '__glpFoot' in window, null, { timeout: 90000 });
await page.waitForFunction(() => document.body.dataset.ashore === 'foot', null, {
  timeout: 120000,
});
await page.waitForTimeout(4000);
if (await T('intro-close').count()) await T('intro-close').click();
await shot(page, '90-camp-ashore');
const box = await page.evaluate(() => window.__glpFoot.island().strongbox);
await page.evaluate(
  ([x, y, z]) => window.__glpFoot.teleport(x, z, y),
  [box.x + 1.3, box.y + 0.2, box.z],
);
await page.waitForTimeout(2500);
console.log('prompt', await page.evaluate(() => window.__glpFoot.state().prompt));
await shot(page, '91-at-strongbox');
await page.evaluate(() => window.__glpFoot.interact());
await page.waitForTimeout(2500);
console.log('stash', (await body(page)).stash);
console.log((await txt('stash-screen')).slice(0, 600));
console.log(
  await page.evaluate(() =>
    [...document.querySelectorAll('[data-testid]')]
      .filter((e) => e.offsetParent && /stash|craft|build/.test(e.dataset.testid))
      .map((e) => e.dataset.testid)
      .join(' '),
  ),
);
await shot(page, '92-stash');
await page.keyboard.press('Escape');
await page.waitForTimeout(800);
console.log('after Esc stash', (await body(page)).stash, 'ashore', (await body(page)).ashore);
// build mode
await page.keyboard.press('KeyB');
await page.waitForTimeout(2000);
console.log('build mode', (await body(page)).build, (await body(page)).mode);
await shot(page, '93-build');
console.log(errors.slice(0, 5));
await browser.close();
