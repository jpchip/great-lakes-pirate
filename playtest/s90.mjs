import {open,shot} from './lib.mjs';
const {browser,page,errors}=await open('/?renderer=null&play');
await page.waitForTimeout(3000);await page.keyboard.press('Escape');await page.waitForTimeout(500);
await page.getByTestId('tab-controls').click();await page.getByTestId('controls-controller').click();await page.waitForTimeout(400);
console.log((await page.getByTestId('settings-menu').innerText()).replace(/\s+/g,' ').slice(0,900));
const b=page.locator('[data-testid^="padbind-"]').first();await b.click();console.log('listening:',await b.innerText());
await page.keyboard.press('Escape');console.log('errors',errors);
await page.screenshot({path:'/mnt/project-files/playtest/p17-pad.png'});
await browser.close();
