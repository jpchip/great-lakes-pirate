import {open,shot} from './lib.mjs';
const {browser,page,errors}=await open('/?play&debug&newrun=poacher&seed=lh10&weather=fog');
const T=id=>page.getByTestId(id);
await page.waitForFunction(()=>'__glpStation' in window&&'__glpWrecking' in window&&'__glpIce' in window,null,{timeout:90000});
await page.waitForTimeout(8000);
if(await T('intro-close').count()) await T('intro-close').click();
await page.keyboard.press('Escape').catch(()=>{});
await page.evaluate(()=>window.__glpFoot.hour(21));await page.waitForTimeout(800);
await page.evaluate(()=>window.__glpStation.land('light.raspberry'));await page.waitForTimeout(4000);
await page.evaluate(()=>window.__glpStation.goto('tower'));
const S=()=>page.evaluate(()=>{const s=window.__glpStation.here();const k=s.keepers[0];return {d:Math.hypot(k.x+804.2,k.z+1907.4),off:s.offer,aloft:s.aloft}});
let done=false;
for(let i=0;i<80&&!done;i++){const s=await S();
 if(!s.aloft&&s.d>2.8){await page.evaluate(()=>window.__glpStation.act());await page.waitForTimeout(700);await page.evaluate(()=>window.__glpFoot.face(Math.atan2(-805.95+804.2,1907.4-1907.7)*180/Math.PI));await page.waitForTimeout(500);
  const u=await S();if(u.off?.label==='Put out the lamp'&&u.off.ok){console.log('ACT',await page.evaluate(()=>window.__glpStation.act()));done=true;break}
  await page.evaluate(()=>window.__glpStation.act());await page.waitForTimeout(500)}
 await page.waitForTimeout(1500)}
console.log('doused',done,JSON.stringify(await page.evaluate(()=>window.__glpStation.settle().find(p=>p.id==='light.raspberry'))));
await page.evaluate(()=>window.__glpStation.aboard?.());
console.log('conditions',JSON.stringify(await page.evaluate(()=>window.__glpWrecking.conditions('mark.raspberry_reef'))));
let st;
for(let h=0;h<10;h++){
  await page.evaluate((h)=>{window.__glpIce.skipTo; },h);
  await page.evaluate(()=>{const t=window.__glpIce.skipTo;});
  await page.waitForTimeout(500);
  await page.evaluate(()=>window.__glpWrecking.step());
  st=await page.evaluate(()=>window.__glpWrecking.state());
  console.log('step',h,'judged',st.judged.length,'strand',st.strandings.length,'susp',st.suspicious.length,'steppedTo',Math.round(st.steppedTo));
  await page.waitForTimeout(8000);
}
console.log(JSON.stringify(st).slice(0,700));
console.log(errors.slice(0,3));await browser.close();
