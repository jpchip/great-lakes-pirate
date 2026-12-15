import { open, body, shot } from './lib.mjs';
const { browser, page, errors } = await open(
  '/?play&debug&newrun=deckhand&docked=bayfield&date=1900-06-10&hour=21',
);
const T = (id) => page.getByTestId(id);
await page.waitForFunction(() => '__glpPort' in window, null, { timeout: 60000 });
await page.waitForTimeout(9000);
if (await T('intro-close').count()) await T('intro-close').click();
const au = async (l) => {
  const b = await body(page);
  console.log(
    l.padEnd(22),
    'audio',
    b.audio,
    'chartMusic',
    b.chartMusic,
    'tune',
    JSON.stringify(b.sandboxTune),
    'beds',
    b.sandboxBeds,
    'cues',
    b.sandboxCues,
    'ports',
    await T('port-screen').count(),
  );
};
await au('docked hour21');
for (const t of ['market', 'saloon', 'harbor', 'saloon', 'papers', 'market']) {
  await T('port-tab-' + t).click();
  await page.waitForTimeout(2500);
  await au('tab ' + t);
  if (t === 'saloon') await shot(page, '12-saloon-night');
}
await T('port-close').click();
await page.waitForTimeout(2500);
await au('closed');
console.log(
  'hook',
  await page.evaluate(() => JSON.stringify(window.__glpAudio.sandbox?.()).slice(0, 300)),
);
console.log(errors);
await browser.close();
