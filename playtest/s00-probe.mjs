import { open, body, shot, hud } from './lib.mjs';
const { browser, page, errors, warns } = await open('/?play&debug&quality=low');
await page.waitForTimeout(15000);
console.log(await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2')));
console.log(await body(page));
console.log(await hud(page));
await shot(page, '00-webgl-probe');
console.log('errors', errors.slice(0, 8), 'warns', warns.slice(0, 5));
await browser.close();
