import {open} from './lib.mjs';
const {browser,page,errors}=await open('/?play&debug&newrun=poacher&seed=lh6&weather=calm');
const T=id=>page.getByTestId(id);
await page.waitForFunction(()=>'__glpStation' in window,null,{timeout:90000});
await page.waitForTimeout(8000);
if(await T('intro-close').count()) await T('intro-close').click();
await page.keyboard.press('Escape').catch(()=>{});
await page.evaluate(()=>window.__glpStation.land('light.raspberry'));await page.waitForTimeout(5000);
for(const h of [8,12,16,19,21,23,1,2,3,4,5,6]){
  await page.evaluate(h=>window.__glpFoot.hour(h),h);await page.waitForTimeout(4000);
  console.log(h+':00',await page.evaluate(()=>{const s=window.__glpStation.here();return s.keepers.map(k=>k.state+'@'+k.x.toFixed(0)+','+k.z.toFixed(0)+',y'+k.y.toFixed(0)).join(' ')+' me '+s.at.x.toFixed(0)+','+s.at.z.toFixed(0)+' lit '+window.__glpStation.settle().find(p=>p.id==='light.raspberry').lit}));
}
console.log(errors.slice(0,3));await browser.close();
