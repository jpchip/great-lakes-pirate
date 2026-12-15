import { open, body, shot } from './lib.mjs';
const { browser, page, errors } = await open('/?play&debug&newrun=deckhand&seed=lh1');
const T = (id) => page.getByTestId(id);
const txt = async (id) =>
  (await T(id).count()) ? (await T(id).first().innerText()).replace(/\s+/g, ' ') : '-';
await page.waitForFunction(() => '__glpStation' in window, null, { timeout: 90000 });
await page.waitForTimeout(8000);
if (await T('intro-close').count()) await T('intro-close').click();
await page.keyboard.press('Escape').catch(() => {});
await page.evaluate(() => window.__glpFoot.hour(10));
await page.waitForTimeout(800);
console.log('land', await page.evaluate(() => window.__glpStation.land('light.raspberry')));
await page.waitForTimeout(6000);
const here = () =>
  page.evaluate(() => {
    const h = window.__glpStation.here();
    return h && { id: h.id, keepers: h.keepers?.map((k) => k.name), offer: h.offer?.label };
  });
console.log('here', JSON.stringify(await here()), (await body(page)).ashore);
await shot(page, '180-lighthouse-landing');
for (const part of ['house', 'oil', 'gallery', 'tower']) {
  await page.evaluate((p) => window.__glpStation.goto(p), part);
  await page.waitForTimeout(2500);
  console.log(
    part,
    JSON.stringify(await here()),
    '| foot prompt',
    await page.evaluate(() => window.__glpFoot.state().prompt),
  );
  await shot(page, '181-lighthouse-' + part);
}
// night: gallery lamp
await page.evaluate(() => window.__glpFoot.hour(21));
await page.waitForTimeout(1500);
await page.evaluate(() => window.__glpStation.goto('gallery'));
await page.waitForTimeout(2500);
console.log('night gallery', JSON.stringify(await here()));
await shot(page, '182-lighthouse-night');
console.log(errors.slice(0, 5));
await browser.close();
