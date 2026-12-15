import { open, body, shot } from './lib.mjs';
const { browser, page, errors } = await open('/?debug');
const T = (id) => page.getByTestId(id);
const txt = async (id) =>
  (await T(id).count()) ? (await T(id).first().innerText()).replace(/\s+/g, ' ') : '-';
const hd = async () => (await txt('hud-compass')).slice(-5);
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
for (let i = 0; i < 3; i++) await page.keyboard.press('KeyW');
await page.keyboard.down('KeyD');
await page.waitForTimeout(9000);
await page.keyboard.up('KeyD');
await page.waitForTimeout(12000);
console.log('pinned?', await txt('hud-speed'), await hd(), await txt('hud-status'));
// recovery attempts
await page.keyboard.down('KeyA');
await page.waitForTimeout(6000);
await page.keyboard.up('KeyA');
console.log('after A', await txt('hud-speed'), await hd(), await txt('hud-status'));
for (let i = 0; i < 3; i++) await page.keyboard.press('KeyS');
await page.waitForTimeout(6000);
console.log('after S x3', await txt('hud-sail'), await txt('hud-speed'), await hd());
await page.keyboard.down('KeyA');
await page.waitForTimeout(6000);
await page.keyboard.up('KeyA');
for (let i = 0; i < 3; i++) await page.keyboard.press('KeyW');
await page.waitForTimeout(10000);
console.log(
  'final',
  await txt('hud-sail'),
  await txt('hud-speed'),
  await hd(),
  await txt('hud-status'),
);
await shot(page, '11-pinned-recovery');
console.log(errors);
await browser.close();
