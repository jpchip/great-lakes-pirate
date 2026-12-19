import {open} from './lib.mjs';
const hour=+process.argv[2];
const {browser,page,errors}=await open('/?play&debug&newrun=poacher&seed=lh8&weather=calm');
const T=id=>page.getByTestId(id);
await page.waitForFunction(()=>'__glpStation' in window,null,{timeout:90000});
await page.waitForTimeout(8000);
if(await T('intro-close').count()) await T('intro-close').click();
await page.keyboard.press('Escape').catch(()=>{});
await page.evaluate(h=>window.__glpFoot.hour(h),hour);await page.waitForTimeout(800);
await page.evaluate(()=>window.__glpStation.land('light.raspberry'));await page.waitForTimeout(4000);
await page.evaluate(()=>window.__glpStation.goto('tower'));
const K=()=>page.evaluate(()=>{const s=window.__glpStation.here();return s.keepers.map(k=>k.state+' '+k.x.toFixed(1)+','+k.z.toFixed(1)+',y'+k.y.toFixed(0)).join(' ')});
const t0=Date.now();
for(let i=0;i<16;i++){console.log(Math.round((Date.now()-t0)/1000)+'s',await K(),await page.evaluate(()=>window.__glpFoot.renderStats?.()?.fps??''));await page.waitForTimeout(8000);}
await browser.close();
