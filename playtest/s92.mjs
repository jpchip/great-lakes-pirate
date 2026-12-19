import {open,shot} from './lib.mjs';
for(const [label,skip] of [['failed','1900-06-09']]){
const {browser,page,errors}=await open('/?play&debug&newrun=deckhand&seed=pt1&docked=bayfield&date=1900-06-01&hour=8');
const T=id=>page.getByTestId(id);
const txt=async id=>(await T(id).count())?(await T(id).first().innerText()).replace(/\s+/g,' '):'-';
await page.waitForFunction(()=>'__glpContracts' in window&&'__glpIce' in window,null,{timeout:90000});
await page.waitForTimeout(8000);
if(await T('intro-close').count()) await T('intro-close').click();
await T('port-tab-freight').click();await page.waitForTimeout(800);
await page.getByRole('button',{name:'Take'}).first().click();await page.waitForTimeout(1200);
const p0=await page.evaluate(()=>window.__glpEconomy.purse());
const c=(await page.evaluate(()=>window.__glpContracts.state().active))[0];
console.log(label,'accepted',c.to,'pay',c.payCents,'dep',c.depositCents,'due h',((c.dueAt-c.acceptedAt)/3600).toFixed(1),'late h',(c.lateSeconds/3600),'purse',p0);
await page.evaluate(()=>window.__glpPort.close());await page.waitForTimeout(500);
const t0=await page.evaluate(()=>window.__glpZones.clock());await page.evaluate(s=>window.__glpIce.skipTo(s),skip);console.log(' clock h',((await page.evaluate(()=>window.__glpZones.clock())-t0)/3600).toFixed(1),'since accept, due in',((c.dueAt-t0)/3600).toFixed(1),'expires in',((c.expiresAt-t0)/3600).toFixed(1));await page.waitForTimeout(3000);
console.log(' state after skip',JSON.stringify(await page.evaluate(()=>window.__glpContracts.state().active.map(a=>[a.status]))),'failed list',JSON.stringify(await page.evaluate(()=>(window.__glpContracts.state().failed??window.__glpContracts.state().history??[]).length)));
await page.evaluate(()=>window.__glpZones.enter('zone.twin_ports'));await page.waitForTimeout(8000);
await page.evaluate(d=>window.__glpPort.dock(d),c.to.replace('port.',''));await page.waitForTimeout(30000);
console.log(' docked',await page.evaluate(()=>window.__glpPort.docked()),'| notices:',(await txt('port-notices')).slice(0,260),'| purse',await page.evaluate(()=>window.__glpEconomy.purse()),'standing',JSON.stringify(await page.evaluate(()=>window.__glpContracts.standing())));
console.log(' errors',errors.slice(0,3));await browser.close();}
