import { open, body, shot } from './lib.mjs';
const { browser, page, errors } = await open('/?debug&harbor=stockton&play');
const T = (id) => page.getByTestId(id);
const txt = async (id) =>
  (await T(id).count()) ? (await T(id).first().innerText()).replace(/\s+/g, ' ') : '-';
await page.waitForFunction(() => '__glpCraft' in window, null, { timeout: 90000 });
await page.waitForTimeout(8000);
await page.evaluate(() => {
  const h = window.__glpCraft;
  h.workshop();
  h.give('good.lumber', 4);
  h.give('good.rope_canvas', 2);
  h.give('good.hardware', 2);
  h.give('good.grain', 4);
  h.give('good.furs', 2, 'hideout.stockton', true);
});
console.log('dock', await page.evaluate(() => window.__glpPort.dock('stockton_landing')));
await page.waitForTimeout(8000);
const scr = T('stash-screen');
await scr.getByTestId('stash-tab-workshop').click();
await page.waitForTimeout(800);
await shot(page, '170-workshop');
console.log('workshop:', (await txt('stash-screen')).slice(0, 700));
const step = async (id, label) => {
  await scr.getByTestId(id).click();
  await page.waitForTimeout(800);
  console.log(label, '->', await txt('stash-message'));
};
await step('make-recipe.patch_kits', 'patch kits');
await step('make-recipe.crates', 'crates');
await scr.getByTestId('station-tab-station.cooperage').click();
await page.waitForTimeout(500);
await step('make-recipe.barrels', 'barrels');
await scr.getByTestId('stash-tab-storage').click();
await page.waitForTimeout(500);
await shot(page, '171-storage');
const furs = scr.getByTestId('stash-store-row').filter({ hasText: 'Furs' });
await furs.getByRole('button', { name: 'Re-crate' }).click();
await page.waitForTimeout(800);
console.log('recrate ->', await txt('stash-message'));
await scr.getByTestId('stash-tab-workshop').click();
await scr.getByTestId('station-tab-station.distillery').click();
await page.waitForTimeout(500);
await step('make-recipe.whiskey', 'whiskey');
await shot(page, '172-still-loaded');
console.log('still:', await txt('still-queue'));
await page.evaluate(() => window.__glpCraft.skip(25));
await page.waitForTimeout(1500);
console.log(
  'after a week: still',
  await txt('still-queue'),
  '| whiskey',
  await page.evaluate(
    () =>
      window.__glpCraft.hideout().storage.goods.find((s) => s.good === 'good.untaxed_whiskey')?.qty,
  ),
);
// curios tab
if (await scr.getByTestId('stash-tab-curios').count()) {
  await scr.getByTestId('stash-tab-curios').click();
  await page.waitForTimeout(800);
  await shot(page, '173-curios');
  console.log('curios:', (await txt('stash-screen')).slice(0, 400));
}
console.log(errors.slice(0, 5));
await browser.close();
