import {open,body,shot} from './lib.mjs';
const {browser,page,errors}=await open('/?play&debug&newrun=poacher&seed=lh5&weather=calm');
const T=id=>page.getByTestId(id);
await page.waitForFunction(()=>'__glpStation' in window,null,{timeout:90000});
await page.waitForTimeout(8000);
if(await T('intro-close').count()) await T('intro-close').click();
await page.keyboard.press('Escape').catch(()=>{});
await page.evaluate(()=>window.__glpFoot.hour(3));await page.waitForTimeout(800);
await page.evaluate(()=>window.__glpStation.land('light.raspberry'));await page.waitForTimeout(6000);
const here=()=>page.evaluate(()=>{const h=window.__glpStation.here();return h&&{offer:h.offer,aloft:h.aloft,keepers:h.keepers?.map(k=>k.state+'@'+k.x.toFixed(0)+','+k.z.toFixed(0)),rec:h.record,at:h.at}});
const lit=()=>page.evaluate(()=>window.__glpStation.settle().find(p=>p.id==='light.raspberry'));
await page.evaluate(()=>window.__glpStation.goto('tower'));await page.waitForTimeout(1500);
await page.evaluate(()=>window.__glpStation.act());await page.waitForTimeout(1500);
await page.evaluate(()=>window.__glpStation.goto('gallery'));
let done=false;
for(let i=0;i<12&&!done;i++){
  await page.waitForTimeout(3000);const h=await here();
  console.log(i*3+'s',JSON.stringify(h.offer),h.keepers);
  if(h.offer?.label==='Put out the lamp'&&h.offer.ok){console.log('ACT',await page.evaluate(()=>window.__glpStation.act()));await page.waitForTimeout(2000);done=true}
}
console.log('after',JSON.stringify(await here()),JSON.stringify(await lit()));
await shot(page,'tut-lh-doused');
console.log('law',JSON.stringify(await page.evaluate(()=>{const s=window.__glpLaw.state();return {c:s.reports.crimes.map(c=>c.crime),r:s.reports.inProgress.map(r=>r.witness.kind+':'+r.eta)}})));
console.log('notice',await page.evaluate(()=>document.querySelector('[data-testid=hud-status]')?.textContent));
console.log(errors.slice(0,5));await browser.close();
