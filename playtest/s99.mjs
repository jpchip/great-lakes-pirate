import {open,shot} from './lib.mjs';
const {browser,page,errors}=await open('/?play&debug&newrun=deckhand&seed=pt1&docked=duluth');
const T=id=>page.getByTestId(id);
const txt=async id=>{try{return (await T(id).first().innerText({timeout:1500})).replace(/\s+/g,' ')}catch(e){return ''}};
const ev=(f,a)=>page.evaluate(f,a);
await page.waitForFunction(()=>'__glpShipyard' in window,null,{timeout:90000});
await page.waitForTimeout(8000);
if(await T('intro-close').count()) await T('intro-close').click();
await T('port-tab-shipyard').click();await page.waitForTimeout(1000);
const purse=()=>ev(()=>window.__glpEconomy.purse());
const clock=()=>ev(()=>window.__glpZones.clock());
const panel=async()=>(await txt('yard-ship')).slice(0,200);
console.log('start',await panel(),'purse',await purse());
// fit improved blocks via UI
const t0=await clock(),p0=await purse();
await T('fit-upgrade.improved_blocks').click();await page.waitForTimeout(1200);
console.log('fit blocks: purse',p0,'->',await purse(),'hours',((await clock()-t0)/3600).toFixed(1),'|',await panel());
console.log('hook ship upgrades',JSON.stringify(await ev(()=>window.__glpShipyard.ship().upgrades)));
// fitting categories: Rigging 1/1 so second rigging should refuse
const q=await T('fit-upgrade.quality_canvas').count();
if(q){console.log('second rigging fit button disabled =',await T('fit-upgrade.quality_canvas').isDisabled(),'title',await T('fit-upgrade.quality_canvas').getAttribute('title'));}
// remove
const un=await T('unfit-upgrade.improved_blocks').count();console.log('unfit button',un);
if(un){const p1=await purse();await T('unfit-upgrade.improved_blocks').click();await page.waitForTimeout(1000);console.log('remove: purse',p1,'->',await purse(),'|',await panel());}
await shot(page,'p20-yard-fit');
// buy T2 hull: need cash
await ev(()=>window.__glpShipyard.grant(300000));await ev(()=>window.__glpPort.close());await page.waitForTimeout(600);await ev(()=>window.__glpPort.open('duluth'));await page.waitForTimeout(1200);await T('port-tab-shipyard').click();await page.waitForTimeout(800);
const net=await txt('hull-net-ship.t2_schooner');console.log('T2 net price text',net);
const b=T('buy-hull-ship.t2_schooner');console.log('buy btn',await b.count(),await b.isDisabled().catch(()=>'?'),await b.getAttribute('title').catch(()=>''),'| hull row:',(await txt('hull-ship.t2_schooner')).slice(0,300));const p2=await purse();await b.click({timeout:4000});await page.waitForTimeout(2500);
console.log('bought T2: purse',p2,'->',await purse(),'|',await panel(),'| class',await ev(()=>window.__glpShipyard.sailing()));
await shot(page,'p20-yard-t2');
// rename
if(await T('rename-input').count()){await T('rename-input').fill('Moonlight Ole');await T('rename').click();await page.waitForTimeout(800);console.log('renamed ->',await panel());}
// paint
const sw=await ev(()=>[...document.querySelectorAll('[data-testid^="swatch-"]')].map(e=>e.dataset.testid));console.log('swatches',sw.length,sw.slice(0,5).join(' '));
if(sw.length>2){const p3=await purse();await T(sw[2]).click();await page.waitForTimeout(800);console.log('paint: purse',p3,'->',await purse());}
console.log(errors.slice(0,3));await browser.close();
