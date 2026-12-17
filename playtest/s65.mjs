import {open,body,shot} from './lib.mjs';
const {browser,page,errors}=await open('/?debug&play&tutorial=combat');
const T=id=>page.getByTestId(id);
const txt=async id=>(await T(id).count())?(await T(id).first().innerText()).replace(/\s+/g,' '):'-';
await page.waitForFunction(()=>'__glpBoarding' in window&&'__glpCombat' in window,null,{timeout:90000});
await page.waitForTimeout(6000);
const step=async l=>console.log(l,(await body(page)).tutorialStep, (await txt('tutorial-card')).slice(0,140));
await step('start');
await page.keyboard.press('Tab');await page.waitForTimeout(1000);await step('aimed');
const ids=await page.evaluate(()=>window.__glpTargets?.captains?.().map(c=>c.id));console.log('captains',ids);
const id=ids?.[0];
await shot(page,'tut-combat-aim');
let ph='';
for(let i=0;i<20&&ph!=='struck';i++){
  await page.evaluate((id)=>{const h=window.__glpBoarding.astern(id,150)??0;window.__glpCombat.fire(h+20,250,'ammo.warning')},id);
  await page.waitForTimeout(7000);
  ph=await page.evaluate((id)=>window.__glpTargets.captains().find(c=>c.id===id)?.phase??'',id);
  await step('shot '+ph);
}
await page.keyboard.press('Tab').catch(()=>{});
await page.evaluate((id)=>window.__glpBoarding.lay(id),id);await page.waitForTimeout(2000);await step('struck');
console.log('board',JSON.stringify(await page.evaluate(()=>window.__glpBoarding.board())));
await page.waitForTimeout(2000);await step('boarding');await shot(page,'tut-combat-loot');
await T('loot-take-cash').click().catch(()=>console.log('no cash'));await page.waitForTimeout(800);
await T('loot-done').click().catch(()=>console.log('no done'));await page.waitForTimeout(1500);await step('aftermath');
await T('aftermath-letGo').click().catch(()=>console.log('no letgo'));await page.waitForTimeout(3000);await step('end');
await shot(page,'tut-combat-end');console.log(errors.slice(0,5));await browser.close();
