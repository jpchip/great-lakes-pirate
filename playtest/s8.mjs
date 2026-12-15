import { open, body, shot } from './lib.mjs';
const site = process.argv[2] || '';
const { browser, page, errors } = await open(
  '/?play&debug&newrun=ex_navy&weather=calm&zone=zone.two_harbors' + site,
);
const T = (id) => page.getByTestId(id);
const txt = async (id) =>
  (await T(id).count()) ? (await T(id).first().innerText()).replace(/\s+/g, ' ') : '-';
await page.waitForFunction(() => '__glpPort' in window, null, { timeout: 60000 });
await page.waitForTimeout(8000);
console.log('ashore', (await body(page)).ashore);
if (await T('intro-close').count()) await T('intro-close').click();
await page.keyboard.press('KeyG');
await page.waitForTimeout(3000);
console.log('after G', (await body(page)).ashore, await txt('hud-status'));
await shot(page, 'kedge-1-boarded');
for (let k = 0; k < 3; k++) await page.keyboard.press('KeyW');
let hit = false;
for (let i = 0; i < 40 && !hit; i++) {
  await page.waitForTimeout(3000);
  const st = await txt('hud-status');
  if (i % 4 == 0) console.log(i * 3, st, '|', await txt('hud-speed'));
  if (/Aground/.test(st)) hit = true;
}
console.log('aground?', hit);
await shot(page, 'kedge-2-aground');
if (hit) {
  await page.keyboard.down('KeyX');
  for (let i = 0; i < 20; i++) {
    await page.waitForTimeout(3000);
    const st = await txt('hud-status');
    console.log('kedge', i * 3, st, '|', await txt('hud-speed'));
    if (!/Aground|Kedging/.test(st)) break;
  }
  await page.keyboard.up('KeyX');
  await shot(page, 'kedge-3-after');
  for (let i = 0; i < 8; i++) {
    await page.waitForTimeout(4000);
    console.log('after', await txt('hud-status'), '|', await txt('hud-speed'));
  }
  await shot(page, 'kedge-4-later');
}
console.log('errors', errors);
await browser.close();
