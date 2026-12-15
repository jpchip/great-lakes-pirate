import { open, body, shot } from './lib.mjs';
const { browser, page, errors } = await open('/?play&debug&newrun=deckhand&seed=jail2');
const T = (id) => page.getByTestId(id);
const txt = async (id) =>
  (await T(id).count()) ? (await T(id).first().innerText()).replace(/\s+/g, ' ') : '-';
await page.waitForFunction(() => '__glpCapture' in window, null, { timeout: 90000 });
await page.waitForTimeout(8000);
if (await T('intro-close').count()) await T('intro-close').click();
const vis = () =>
  page.evaluate(() =>
    [...document.querySelectorAll('[data-testid]')]
      .filter((e) => e.offsetParent)
      .map((e) => e.dataset.testid)
      .filter((x) => !/^(buy|sell|market|hud|port-tab|first-week)/.test(x))
      .join(' '),
  );
await page.evaluate(() => {
  window.__glpLaw.setTier('region.apostles', 5);
  window.__glpCapture.capture('region.apostles');
});
await page.waitForTimeout(5000);
console.log('vis', await vis());
console.log('jail:', (await txt('jail-screen')).slice(0, 700));
await shot(page, '132-gallows');
console.log(
  'btns',
  (
    await page.evaluate(() =>
      [...document.querySelectorAll('[data-testid=jail-screen] button')].map(
        (b) => b.dataset.testid + ':' + b.innerText,
      ),
    )
  ).join(' | '),
);
const sel = ['jail-hang', 'jail-serve', 'jail-continue', 'jail-leave', 'jail-lead'].find(
  async () => true,
);
const b0 = await page.evaluate(() =>
  [...document.querySelectorAll('[data-testid=jail-screen] button')].map((b) => b.dataset.testid),
);
if (b0.length) {
  await T(b0[b0.length - 1]).click();
  await page.waitForTimeout(5000);
}
console.log('after', await vis());
console.log('end:', (await txt('end-screen')).slice(0, 1200));
await shot(page, '133-end-screen');
if (await T('end-menu').count()) {
  await T('end-menu').click();
  await page.waitForTimeout(4000);
  console.log('menu vis', await vis());
  console.log('front:', await txt('front-headline'));
  if (await T('menu-hall').count()) {
    await T('menu-hall').click();
    await page.waitForTimeout(2000);
    console.log('hall:', (await txt('hall-entry')).slice(0, 400));
    await shot(page, '134-hall');
  }
}
console.log(errors.slice(0, 5));
await browser.close();
