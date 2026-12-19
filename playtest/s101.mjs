import {open,shot} from './lib.mjs';
const {browser,page,errors}=await open('/?play&debug&newrun=smuggler&seed=pt2&docked=bayfield');
const T=id=>page.getByTestId(id);
const ev=(f,a)=>page.evaluate(f,a);
await page.waitForFunction(()=>'__glpLaw' in window&&'__glpFoot' in window,null,{timeout:90000});
await page.waitForTimeout(8000);
if(await T('intro-close').count()) await T('intro-close').click();
const region=await ev(()=>window.__glpLaw.region());console.log('region',region);
console.log('harbor tier0',JSON.stringify(await ev(()=>window.__glpLaw.harbor('port.bayfield'))).slice(0,400));
const stats={};
for(const tier of [1,2,3,4,5]){
  let found=0,n=0,msg='',seen=new Set();
  for(let h=0;h<24;h++){
    await ev(([r,t])=>{window.__glpLaw.setTier(r,t)},[region,tier]);const tn=await ev(()=>window.__glpLaw.harbor('port.bayfield'));seen.add(tn.tier+'/'+Math.round(tn.heat));
    await ev(h=>window.__glpFoot.hour(h),h);
    await ev(()=>{const c=window.__glpEconomy.cargo();c.length=0;c.push({good:'good.untaxed_whiskey',qty:3});c.push({good:'good.salted_fish',qty:2,hot:{region:'region.chequamegon',heat:1,traceability:0.5,since:100+Math.random()*1e6,owner:'company.hollister_fish'}})});
    const r=await ev(()=>window.__glpLaw.dockCheck('port.bayfield'));
    n++;if(r.some(x=>/took/.test(x)))found++;msg=r[0]||msg;
  }
  stats[tier]=`tier/heat seen ${[...seen].slice(0,3)} | ${found}/${n} searches took goods; sample: ${msg.slice(0,140)}`;
}
console.log(JSON.stringify(stats,null,1));
console.log('state',JSON.stringify(await ev(()=>window.__glpLaw.state())).slice(0,300));
console.log(errors.slice(0,3));await browser.close();
