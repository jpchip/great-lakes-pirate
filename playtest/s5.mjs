import { open, body, shot, hud } from './lib.mjs';
const { browser, page, errors } = await open('/?debug&newrun=deckhand&seed=pt1');
const T = (id) => page.getByTestId(id);
const txt = async (id) =>
  (await T(id).count()) ? (await T(id).first().innerText()).replace(/\s+/g, ' ') : '(none)';
await page.waitForTimeout(12000);
if (await T('intro-close').count()) await T('intro-close').click();
await page.waitForTimeout(1000);
console.log('purse before', await txt('port-purse'));
await T('sell-good.rope_canvas').click();
await page.waitForTimeout(800);
console.log('purse after sell 1', await txt('port-purse'), '| hold', await txt('port-hold'));
await shot(page, '05-sold-rope');
console.log('tracker', await txt('first-week-tracker'));
await T('port-close').click();
await page.waitForTimeout(800);
await shot(page, '06-port-closed');
console.log('tracker', await txt('first-week-tracker'), '| status', await txt('hud-status'));
await page.keyboard.press('KeyF');
for (let i = 0; i < 8; i++) {
  await page.waitForTimeout(3000);
  console.log(
    i * 3 + 3,
    's',
    await txt('hud-status'),
    '|',
    await txt('hud-speed'),
    '|',
    await txt('hud-sail'),
    '|',
    await txt('hud-depth'),
  );
}
await shot(page, '07-after-castoff');
await page.keyboard.press('KeyW');
await page.keyboard.press('KeyW');
await page.keyboard.press('KeyW');
await page.keyboard.down('KeyD');
await page.waitForTimeout(3000);
await page.keyboard.up('KeyD');
for (let i = 0; i < 6; i++) {
  await page.waitForTimeout(4000);
  console.log(
    'sail',
    await txt('hud-status'),
    '|',
    await txt('hud-speed'),
    '|',
    await txt('hud-sail'),
    '|',
    await txt('hud-compass').then((s) => s.slice(-5)),
  );
}
await shot(page, '08-sailing');
console.log('errors', errors);
await browser.close();
