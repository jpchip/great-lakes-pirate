import {open,shot} from './lib.mjs';
const port=process.argv[2]||'bayfield';
const {browser,page,errors}=await open(`/?play&debug&newrun=deckhand&seed=pt1&docked=${port}`);
const T=id=>page.getByTestId(id);
const txt=async id=>{try{return (await T(id).first().innerText({timeout:1500})).replace(/\s+/g,' ')}catch(e){return ''}};
const ev=(f,a)=>page.evaluate(f,a);
await page.waitForFunction(()=>'__glpShipyard' in window,null,{timeout:90000});
await page.waitForTimeout(8000);
if(await T('intro-close').count()) await T('intro-close').click();
const tabs=await ev(()=>[...document.querySelectorAll('[data-testid^="port-tab-"]')].map(e=>e.dataset.testid));
console.log(port,'tabs',tabs.join(' '));
await ev(()=>window.__glpShipyard.damage(0.4,0.3));await ev(()=>window.__glpPort.close());await page.waitForTimeout(800);await ev(p=>window.__glpPort.open(p),port);await page.waitForTimeout(1500);
const tab=tabs.find(t=>/shipyard/.test(t))||tabs.find(t=>/chandlery/.test(t));await T(tab).click();await page.waitForTimeout(1000);
console.log('yard text',(await txt('shipyard')||await txt('port-chandlery')).slice(0,700));
console.log('ship panel',(await txt('yard-ship')).slice(0,300));
await shot(page,'p20-yard-'+port);
const bars=await ev(()=>[...document.querySelectorAll('[data-testid^="yard-bar"],.yard-bar')].map(e=>e.dataset.testid+'='+e.dataset.value));console.log('bars',bars.join(' '));
// damage and repair
await page.waitForTimeout(300);
console.log('after damage bars',(await ev(()=>[...document.querySelectorAll('.yard-bar')].map(e=>e.dataset.testid+'='+e.dataset.value))).join(' '));
const rep=await page.locator('[data-testid^="repair-"]').first();console.log('repair btn',await rep.count()?await rep.evaluate(e=>e.dataset.testid+' disabled='+e.disabled):'none',(await page.locator('.yard-repair').first().innerText().catch(()=>'')).replace(/\s+/g,' '));
const p0=await ev(()=>window.__glpEconomy.purse());
if(await rep.count()){await rep.click();await page.waitForTimeout(1000);}
console.log('purse',p0,'->',await ev(()=>window.__glpEconomy.purse()),'bars',(await ev(()=>[...document.querySelectorAll('.yard-bar')].map(e=>e.dataset.testid+'='+e.dataset.value))).join(' '));
console.log('hook ship',JSON.stringify(await ev(()=>window.__glpShipyard.ship())).slice(0,200));
// upgrades
const rows=await ev(()=>[...document.querySelectorAll('[data-testid^="upgrade-row-"]')].map(e=>e.dataset.testid+': '+e.textContent.replace(/\s+/g,' ').slice(0,110)));
console.log('upgrades',rows.length);rows.slice(0,6).forEach(r=>console.log(' ',r));
console.log(errors.slice(0,3));await browser.close();
