import {open,shot} from './lib.mjs';
const {browser,page,errors}=await open('/?play&debug&newrun=poacher&seed=lh9&weather=calm');
const T=id=>page.getByTestId(id);
await page.waitForFunction(()=>'__glpStation' in window,null,{timeout:90000});
await page.waitForTimeout(8000);
if(await T('intro-close').count()) await T('intro-close').click();
await page.keyboard.press('Escape').catch(()=>{});
await page.evaluate(()=>window.__glpFoot.hour(1));await page.waitForTimeout(800);
await page.evaluate(()=>window.__glpStation.land('light.raspberry'));await page.waitForTimeout(4000);
await page.evaluate(()=>window.__glpStation.goto('tower'));
const K=()=>page.evaluate(()=>{const s=window.__glpStation.here();return s.keepers.map(k=>k.state+' '+k.x.toFixed(1)+','+k.z.toFixed(1)+',y'+k.y.toFixed(0)).join(' ')+' | me '+s.at.x.toFixed(1)+','+s.at.z.toFixed(1)+' off:'+JSON.stringify(s.offer)});
const t0=Date.now();
for(let i=0;i<8;i++){console.log(Math.round((Date.now()-t0)/1000)+'s',await K());await page.waitForTimeout(6000);}
await page.evaluate(()=>window.__glpStation.act());await page.waitForTimeout(2000);
for(let i=0;i<10;i++){const k=await K();console.log('up',i,k);
 const off=await page.evaluate(()=>window.__glpStation.here().offer);
 if(off?.label==='Put out the lamp'&&off.ok){console.log('ACT',await page.evaluate(()=>window.__glpStation.act()));await page.waitForTimeout(1500);console.log('lit',JSON.stringify(await page.evaluate(()=>window.__glpStation.settle().find(p=>p.id==='light.raspberry'))));break}
 await page.waitForTimeout(4000);}
console.log(errors.slice(0,3));await browser.close();
