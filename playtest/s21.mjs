import { open, body, shot } from './lib.mjs';
const lessons = ['sailing', 'rowboat', 'combat', 'hideout', 'stealth'];
const { browser, page, errors } = await open('/?debug');
const T = (id) => page.getByTestId(id);
const txt = async (id) =>
  (await T(id).count()) ? (await T(id).first().innerText()).replace(/\s+/g, ' ') : '-';
await page.waitForTimeout(8000);
await T('menu-tutorial').click();
await page.waitForTimeout(1000);
const ids = await page.evaluate(() =>
  [...document.querySelectorAll('[data-testid^="tutorial-"]')]
    .filter((e) => e.offsetParent)
    .map((e) => e.dataset.testid),
);
console.log(ids.join(' '));
await shot(page, '50-tutorial-menu');
for (const l of ids.filter((i) => i.startsWith('tutorial-start-')).map((i) => i.slice(15))) {
  await T('tutorial-start-' + l).click();
  const t0 = Date.now();
  try {
    await page.waitForFunction(
      () =>
        document.body.dataset.tutorial &&
        document.body.dataset.mode &&
        document.body.dataset.mode !== 'mainMenu' &&
        !document.querySelector('[data-testid=loading-screen]')?.offsetParent,
      null,
      { timeout: 90000 },
    );
  } catch (e) {
    console.log(l, 'LOAD TIMEOUT');
  }
  await page.waitForTimeout(3000);
  const b = await body(page);
  console.log(
    l,
    'loaded in',
    Math.round((Date.now() - t0) / 1000) + 's',
    'mode',
    b.mode,
    'step',
    b.tutorialStep,
    '|',
    await txt('tutorial-count'),
    (await txt('tutorial-step')).slice(0, 110),
  );
  await shot(page, '51-lesson-' + l);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(800);
  if (await T('settings-tutorial-leave').count()) {
    await T('settings-tutorial-leave').click();
  } else console.log(l, 'no leave button');
  try {
    await T('tutorial-menu').waitFor({ timeout: 60000 });
  } catch (e) {
    console.log(l, 'DID NOT RETURN TO MENU');
    break;
  }
}
console.log(errors.slice(0, 5));
await browser.close();
