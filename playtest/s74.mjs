import {open,body,shot} from './lib.mjs';
const {browser,page,errors}=await open('/?play&debug&newrun=poacher&seed=lh3&weather=calm');
const T=id=>page.getByTestId(id);
await page.waitForFunction(()=>'__glpStation' in window,null,{timeout:90000});
await page.waitForTimeout(8000);
if(await T('intro-close').count()) await T('intro-close').click();
await page.keyboard.press('Escape').catch(()=>{});
await page.evaluate(()=>window.__glpFoot.hour(22));await page.waitForTimeout(800);
await page.evaluate(()=>window.__glpStation.land('light.raspberry'));await page.waitForTimeout(6000);
const here=()=>page.evaluate(()=>{const h=window.__glpStation.here();return h&&{offer:h.offer,aloft:h.aloft,keepers:h.keepers?.map(k=>k.name+':'+k.state),rec:h.record,conduct:h.conduct}});
const lit=()=>page.evaluate(()=>window.__glpStation.settle().find(p=>p.id==='light.raspberry'));
console.log('start',JSON.stringify(await here()),JSON.stringify(await lit()));
for(const part of ['tower','gallery']){
  await page.evaluate(p=>window.__glpStation.goto(p),part);await page.waitForTimeout(2500);
  console.log(part,JSON.stringify(await here()));
  for(let i=0;i<3;i++){const h=await here();if(!h?.offer)break;console.log('  act',h.offer.label,h.offer.ok,h.offer.why??'',await page.evaluate(()=>window.__glpStation.act()));await page.waitForTimeout(1500);}
}
console.log('after',JSON.stringify(await here()),JSON.stringify(await lit()));
await shot(page,'tut-lh-night-gallery');
console.log('law',JSON.stringify(await page.evaluate(()=>{const s=window.__glpLaw.state();return {c:s.reports.crimes.map(c=>c.crime),r:s.reports.inProgress.map(r=>r.witness.kind)}})));
// pass days; keeper finds? relight?
console.log('pass 1d',JSON.stringify(await page.evaluate(()=>window.__glpStation.pass(1))),JSON.stringify(await lit()),JSON.stringify((await here())?.rec));
console.log(errors.slice(0,5));await browser.close();
