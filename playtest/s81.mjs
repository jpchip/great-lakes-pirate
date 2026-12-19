import {open,body,shot} from './lib.mjs';
const {browser,page,errors}=await open('/?play&debug&newrun=poacher&seed=lh7&weather=calm');
const T=id=>page.getByTestId(id);
await page.waitForFunction(()=>'__glpStation' in window,null,{timeout:90000});
await page.waitForTimeout(8000);
if(await T('intro-close').count()) await T('intro-close').click();
await page.keyboard.press('Escape').catch(()=>{});
await page.evaluate(()=>window.__glpFoot.hour(1));await page.waitForTimeout(800);
await page.evaluate(()=>window.__glpStation.land('light.raspberry'));await page.waitForTimeout(5000);
await page.evaluate(()=>window.__glpStation.goto('tower'));await page.waitForTimeout(1500);
const K=()=>page.evaluate(()=>{const s=window.__glpStation.here();return s.keepers.map(k=>({st:k.state,x:+k.x.toFixed(1),z:+k.z.toFixed(1),y:+k.y.toFixed(0)}))});
for(let i=0;i<12;i++){console.log(i*5+'s keeper',JSON.stringify(await K()));await page.waitForTimeout(5000);}
console.log(errors.slice(0,3));await browser.close();
