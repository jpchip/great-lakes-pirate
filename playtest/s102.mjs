import {open} from './lib.mjs';
const {browser,page,errors}=await open('/?play&debug&newrun=smuggler&seed=pt2&docked=bayfield&date=1900-06-01&hour=8');
const ev=(f,a)=>page.evaluate(f,a);
await page.waitForFunction(()=>'__glpLaw' in window&&'__glpIce' in window,null,{timeout:90000});
await page.waitForTimeout(8000);
const region='region.chequamegon';
const out={};
const days=[...Array(40).keys()];
const res={2:[],4:[]};
for(const d of days){
  await ev(d=>window.__glpFoot.hour(24*d+8),d);
  for(const tier of [2,4]){
    await ev(([r,t])=>window.__glpLaw.setTier(r,t),[region,tier]);
    await ev(()=>{const c=window.__glpEconomy.cargo();c.length=0;c.push({good:'good.untaxed_whiskey',qty:3})});
    const r=await ev(()=>window.__glpLaw.dockCheck('port.bayfield'));
    res[tier].push(r.some(x=>/took/.test(x))?1:0);
    // same day again: same result?
    await ev(()=>{const c=window.__glpEconomy.cargo();c.length=0;c.push({good:'good.untaxed_whiskey',qty:3})});
    const r2=await ev(()=>window.__glpLaw.dockCheck('port.bayfield'));
    if(r2.some(x=>/took/.test(x))!==r.some(x=>/took/.test(x))) console.log('same day differs',d,tier);
  }
}
for(const t of [2,4]) console.log('tier',t,'whiskey 3 CU found on',res[t].reduce((a,b)=>a+b,0),'of',days.length,'days:',res[t].join(''));
console.log(errors.slice(0,3));await browser.close();
