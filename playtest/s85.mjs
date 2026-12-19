import {open,body,shot} from './lib.mjs';
const {browser,page,errors}=await open('/?play&debug&newrun=poacher&seed=wr1&weather=calm');
const T=id=>page.getByTestId(id);
await page.waitForFunction(()=>'__glpWrecking' in window,null,{timeout:90000});
await page.waitForTimeout(8000);
if(await T('intro-close').count()) await T('intro-close').click();
await page.keyboard.press('Escape').catch(()=>{});
const W=(f,...a)=>page.evaluate(([f,a])=>window.__glpWrecking[f](...a),[f,a]);
console.log('marks',JSON.stringify(await W('marks')));
await page.evaluate(()=>window.__glpFoot?.hour?.(23));await page.waitForTimeout(1500);
for(const mark of (await W('marks')).slice(0,2)){
  console.log('==',mark,'conditions',JSON.stringify(await W('conditions',mark)));
  console.log('night',JSON.stringify(await W('night')));
  await W('give',1);
  console.log('goto',await W('goto',mark));await page.waitForTimeout(3000);
  console.log('set ->',await W('set'));await page.waitForTimeout(1500);
  console.log('lit',JSON.stringify(await W('lit')));
  for(let i=0;i<4;i++){await W('step');await page.waitForTimeout(1500);}
  console.log('stranded',JSON.stringify(await W('stranded')),'state',JSON.stringify(await W('state')).slice(0,300));
  console.log('notice',await page.evaluate(()=>document.querySelector('[data-testid=hud-status]')?.textContent));
}
console.log(errors.slice(0,3));await browser.close();
