import { open, body, shot } from './lib.mjs';
const kind = process.argv[2] || 'retire';
const { browser, page, errors } = await open('/?play&debug&newrun=deckhand&seed=end-' + kind);
const T = (id) => page.getByTestId(id);
const txt = async (id) =>
  (await T(id).count()) ? (await T(id).first().innerText()).replace(/\s+/g, ' ') : '-';
await page.waitForFunction(() => '__glpEndings' in window, null, { timeout: 90000 });
await page.waitForTimeout(8000);
if (await T('intro-close').count()) await T('intro-close').click();
const offered = await page.evaluate((k) => {
  const w = window;
  w.__glpNickname.deed('crime.contraband', 4);
  w.__glpNickname.check();
  w.__glpLaw.setFame(60);
  w.__glpNickname.check();
  w.__glpPoker.give(1_100_000);
  w.__glpStash.open();
  w.__glpStash.stashCash(1_000_000);
  w.__glpStash.close();
  return [w.__glpEndings.offer(k, true), w.__glpNickname.current()];
}, kind);
console.log('offered', JSON.stringify(offered));
if (
  (await T('port-screen').count()) &&
  (await T('port-close')
    .isVisible()
    .catch(() => false))
)
  await T('port-close').click();
await page.keyboard.press('KeyF');
await page.waitForTimeout(6000);
await page.evaluate(() => window.__glpPort.dock('bayfield_city'));
await page.waitForTimeout(8000);
if (!(await T('port-screen').count())) await page.evaluate(() => window.__glpPort.open('bayfield'));
await T('port-tab-harbor').click();
await page.waitForTimeout(1200);
console.log(
  'port',
  await T('port-screen').count(),
  'dock',
  await page.evaluate(() => window.__glpPort.docked()),
);
console.log('harbor tab:', (await txt('port-screen')).slice(0, 900));
const letters = await page.evaluate(() =>
  [...document.querySelectorAll('[data-testid=harbor-letter]')].map((e) =>
    e.innerText.replace(/\s+/g, ' ').slice(0, 200),
  ),
);
console.log('letters', JSON.stringify(letters));
await shot(page, '160-' + kind + '-letters');
const l = T('harbor-letter').filter({
  hasText: kind === 'retire' ? 'Coming ashore' : /marshal|badge|deputy|sworn/i,
});
console.log('match', await l.count());
if (await l.count()) {
  await l.first().locator('summary').click();
  await page.waitForTimeout(800);
  await shot(page, '161-' + kind + '-letter-open');
  console.log('letter:', (await l.first().innerText()).replace(/\s+/g, ' ').slice(0, 900));
  const ch = await l
    .first()
    .locator('[data-testid^=letter-choice]')
    .evaluateAll((e) => e.map((x) => x.dataset.testid + ': ' + x.innerText.replace(/\s+/g, ' ')));
  console.log('choices', JSON.stringify(ch));
  await l.first().locator('[data-testid^=letter-choice]').first().click();
  await page.waitForTimeout(5000);
  console.log('end:', (await txt('end-screen')).slice(0, 900));
  await shot(page, '162-' + kind + '-end');
  console.log('epilogue:', await txt('end-epilogue'));
}
console.log(errors.slice(0, 5));
await browser.close();
