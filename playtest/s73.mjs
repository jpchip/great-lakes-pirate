import {open,body,shot} from './lib.mjs';
const {browser,page,errors}=await open('/?play&debug&newrun=poacher&seed=lh2&weather=calm');
const T=id=>page.getByTestId(id);
await page.waitForFunction(()=>'__glpStation' in window,null,{timeout:90000});
await page.waitForTimeout(8000);
if(await T('intro-close').count()) await T('intro-close').click();
await page.keyboard.press('Escape').catch(()=>{});
await page.evaluate(()=>window.__glpFoot.hour(22));await page.waitForTimeout(800);
console.log('land',await page.evaluate(()=>window.__glpStation.land('light.raspberry')));
await page.waitForTimeout(6000);
const here=()=>page.evaluate(()=>{const h=window.__glpStation.here();return h&&{offer:h.offer,aloft:h.aloft,keepers:h.keepers?.map(k=>k.name+':'+k.state),record:h.record,conduct:h.conduct}});
console.log('settle0',JSON.stringify(await page.evaluate(()=>window.__glpStation.settle())));
for(const part of ['house','oil','gallery','tower']){
  await page.evaluate(p=>window.__glpStation.goto(p),part);await page.waitForTimeout(2500);
  const h=await here();console.log(part,'offer',JSON.stringify(h.offer),'keepers',h.keepers);
  if(h.offer?.ok){console.log('  act ->',await page.evaluate(()=>window.__glpStation.act()));await page.waitForTimeout(2500);
   console.log('  after:',JSON.stringify(await here()),'settle',JSON.stringify(await page.evaluate(()=>window.__glpStation.settle())));
   await shot(page,'tut-lh-night-'+part);}
}
console.log('foot prompt',await page.evaluate(()=>window.__glpFoot.state().prompt));
console.log(errors.slice(0,5));await browser.close();
