import {open,shot} from './lib.mjs';
const {browser,page,errors}=await open('/?play&debug&newrun=poacher&seed=lh10&weather=calm');
const T=id=>page.getByTestId(id);
await page.waitForFunction(()=>'__glpStation' in window,null,{timeout:90000});
await page.waitForTimeout(8000);
if(await T('intro-close').count()) await T('intro-close').click();
await page.keyboard.press('Escape').catch(()=>{});
await page.evaluate(()=>window.__glpFoot.hour(1));await page.waitForTimeout(800);
await page.evaluate(()=>window.__glpStation.land('light.raspberry'));await page.waitForTimeout(4000);
await page.evaluate(()=>window.__glpStation.goto('tower'));
const S=()=>page.evaluate(()=>{const s=window.__glpStation.here();const k=s.keepers[0];return {st:k.state,d:Math.hypot(k.x+804.2,k.z+1907.4),off:s.offer,aloft:s.aloft}});
let did=false;
for(let i=0;i<60&&!did;i++){
  const s=await S();
  if(!s.aloft&&s.d>2.8){await page.evaluate(()=>window.__glpStation.act());await page.waitForTimeout(700);await page.evaluate(()=>window.__glpFoot.face(Math.atan2(-805.95+804.2,1907.4-1907.7)*180/Math.PI));await page.waitForTimeout(500);const u=await S();console.log('climbed at keeper d',s.d.toFixed(1),'then',JSON.stringify(u));
    if(u.off?.label==='Put out the lamp'&&u.off.ok){console.log('ACT',await page.evaluate(()=>window.__glpStation.act()));await page.waitForTimeout(1500);console.log('lamp',JSON.stringify(await page.evaluate(()=>window.__glpStation.settle().find(p=>p.id==='light.raspberry'))));
      console.log('law',JSON.stringify(await page.evaluate(()=>window.__glpLaw.state().reports.crimes.map(c=>c.crime))));did=true;break}
    // bad timing: go down
    await page.evaluate(()=>window.__glpStation.act());await page.waitForTimeout(500);
  }
  await page.waitForTimeout(1500);
}
console.log('done',did,errors.slice(0,3));await browser.close();
