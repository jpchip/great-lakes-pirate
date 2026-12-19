import {open,shot,body} from './lib.mjs';
const {browser,page,errors}=await open('/?renderer=null&play');
await page.waitForTimeout(3000);
await page.keyboard.press('Escape');await page.waitForTimeout(500);
await page.getByTestId('tab-controls').click();
const txt=async id=>(await page.getByTestId(id).innerText()).trim();
const ids=await page.evaluate(()=>[...document.querySelectorAll('[data-testid^="bind-"],[data-testid^="padbind-"]')].map(e=>e.dataset.testid+'='+e.textContent.trim()));
console.log(ids.length,ids.slice(0,40).join(' | '));
await shot(page,'p17-controls');
// Esc cancel
await page.getByTestId('bind-RaiseSail').click();await page.keyboard.press('Escape');await page.waitForTimeout(300);
console.log('after esc cancel:',await txt('bind-RaiseSail'),'menu visible',await page.getByTestId('settings-menu').isVisible());
// conflict: bind RaiseSail to the key of another action
const other=ids.find(s=>s.startsWith('bind-')&&!s.startsWith('bind-RaiseSail'));console.log('other',other);
const [oid,olab]=other.split('=');
await page.getByTestId('bind-RaiseSail').click();
const key='KeyA';
console.log('pressing',key);await page.keyboard.press(key);await page.waitForTimeout(300);
console.log('RaiseSail now',await txt('bind-RaiseSail'),'| other now',await txt(oid));
await shot(page,'p17-conflict');
// reset
await page.getByText('Reset keys to defaults').click();await page.waitForTimeout(300);
console.log('after reset',await txt('bind-RaiseSail'),await txt(oid));
// pad tab
const tabs=await page.evaluate(()=>[...document.querySelectorAll('[data-testid^="controls-"]')].map(e=>e.dataset.testid));
console.log('device tabs',tabs);
if(tabs.includes('controls-pad')){await page.getByTestId('controls-pad').click();await page.waitForTimeout(300);await shot(page,'p17-pad');
 console.log('pad ids',(await page.evaluate(()=>[...document.querySelectorAll('[data-testid^="padbind-"],[data-testid^="pad-"]')].length)));}
console.log('errors',errors.slice(0,3));
await browser.close();
