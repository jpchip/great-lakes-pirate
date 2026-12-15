import { open, body, shot } from './lib.mjs';
const { browser, page, errors } = await open('/?debug&tutorial=sailing');
const T = (id) => page.getByTestId(id);
const txt = async (id) =>
  (await T(id).count()) ? (await T(id).first().innerText()).replace(/\s+/g, ' ') : '-';
await page.waitForTimeout(12000);
console.log('mode', (await body(page)).mode, (await body(page)).tutorialStep);
console.log('count', await txt('tutorial-count'), '|', (await txt('tutorial-card')).slice(0, 300));
console.log(
  await page.evaluate(() =>
    [...document.querySelectorAll('[data-testid]')]
      .filter((e) => e.offsetParent && e.dataset.testid.startsWith('tutorial'))
      .map((e) => e.dataset.testid + ': ' + e.innerText.replace(/\s+/g, ' ').slice(0, 120))
      .join('\n'),
  ),
);
await shot(page, '40-tutorial-1');
await page.keyboard.press('KeyW');
await page.waitForTimeout(3000);
console.log('after W', await txt('tutorial-count'), (await body(page)).tutorialStep);
// steer toward mark for a while
for (let i = 0; i < 20; i++) {
  await page.keyboard.down('KeyD');
  await page.waitForTimeout(800);
  await page.keyboard.up('KeyD');
  await page.waitForTimeout(3000);
  const c = await txt('tutorial-count');
  if (i % 4 == 0)
    console.log(
      i,
      c,
      (await body(page)).tutorialStep,
      await txt('hud-sail'),
      await txt('hud-speed'),
    );
}
await shot(page, '41-tutorial-later');
console.log(errors);
await browser.close();
