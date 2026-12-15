import { open, body, shot } from './lib.mjs';
const { browser, page, errors } = await open('/?debug');
const T = (id) => page.getByTestId(id);
const txt = async (id) =>
  (await T(id).count()) ? (await T(id).first().innerText()).replace(/\s+/g, ' ') : '-';
await page.waitForTimeout(8000);
await T('menu-new-run').click();
await page.waitForTimeout(600);
await T('background-ex_navy').click();
await page.waitForTimeout(400);
await T('create-start').click();
await page.waitForTimeout(10000);
if (await T('intro-close').count()) await T('intro-close').click();
await page.waitForTimeout(800);
if (await T('port-screen').count()) await T('port-close').click();
await page.keyboard.press('KeyF');
await page.waitForTimeout(8000);
await page.keyboard.press('KeyW');
await page.keyboard.press('KeyW');
await page.keyboard.press('KeyW');
// try several headings: hold A to turn, check for aground
let hit = false;
for (let i = 0; i < 45 && !hit; i++) {
  if (i === 0) {
    await page.keyboard.down('KeyD');
    await page.waitForTimeout(9000);
    await page.keyboard.up('KeyD');
  }
  await page.waitForTimeout(3000);
  const st = await txt('hud-status');
  if (i % 3 == 0)
    console.log(
      i,
      st,
      '|',
      await txt('hud-speed'),
      '|depth',
      await txt('hud-depth'),
      (await txt('hud-compass')).slice(-5),
    );
  if (/Aground/.test(st)) hit = true;
}
console.log('aground', hit);
await shot(page, 'kedge-2-aground');
if (hit) {
  await page.keyboard.down('KeyX');
  for (let i = 0; i < 25; i++) {
    await page.waitForTimeout(3000);
    const st = await txt('hud-status');
    console.log('kedge', i * 3, st, '|', await txt('hud-speed'), '|', await txt('hud-depth'));
    if (!/Aground|Kedging/.test(st)) break;
  }
  await page.keyboard.up('KeyX');
  await shot(page, 'kedge-3-after');
  for (let i = 0; i < 8; i++) {
    await page.waitForTimeout(4000);
    console.log(
      'after',
      await txt('hud-status'),
      '|',
      await txt('hud-speed'),
      '|',
      await txt('hud-depth'),
    );
  }
  await shot(page, 'kedge-4-later');
}
console.log(errors);
await browser.close();
