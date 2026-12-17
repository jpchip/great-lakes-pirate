import {open,body,shot} from './lib.mjs';
const seed=process.argv[2]||'pkc1',choice=process.argv[3]||'card-licking';
const {browser,page,errors}=await open('/?play&debug&newrun=deckhand&seed='+seed);
const T=id=>page.getByTestId(id);
const txt=async id=>(await T(id).count())?(await T(id).first().innerText()).replace(/\s+/g,' '):'-';
await page.waitForFunction(()=>'__glpPoker' in window&&'__glpFoot' in window,null,{timeout:90000});
await page.waitForTimeout(8000);
if(await T('intro-close').count()) await T('intro-close').click();
await page.evaluate(()=>{window.__glpFoot.hour(21);window.__glpPoker.give(50000);window.__glpEvents.fire('event.poker_night','port.washburn');window.__glpEvents.fire('event.poker_night','port.washburn');window.__glpPort.open('port.washburn')});
await page.waitForTimeout(2000);
await T('port-tab-cards').click();await page.waitForTimeout(800);
const purse=()=>page.evaluate(()=>window.__glpEconomy.purse());
console.log('purse0',await purse());
let caught=false;
for(let h=1;h<=8&&!caught;h++){
  await T('card-deal').click();await page.waitForTimeout(1200);
  for(let i=0;i<14;i++){
    const ph=await T('card-table').getAttribute('data-phase');
    if(['done','over','caught'].includes(ph))break;
    if(ph==='draw'){
      const lab=await txt('card-palm-label');
      await T('card-palm').check().catch(()=>{});
      console.log('hand',h,'palm label:',lab);
      await T('card-draw').click();
    } else if(await T('card-call').isVisible().catch(()=>false))await T('card-call').click();
    else await T('card-check').click();
    await page.waitForTimeout(700);
  }
  const ph=await T('card-table').getAttribute('data-phase');
  console.log('hand',h,'phase',ph,'| log tail',(await txt('card-log')).slice(-160));
  if(ph==='caught'){caught=true;await shot(page,'tut-poker-caught');console.log('caught text',await txt('card-caught'));
    console.log('law before',JSON.stringify(await page.evaluate(()=>window.__glpLaw.state().wanted)).slice(0,200));
    await T(choice).click();await page.waitForTimeout(2500);
    console.log('after',choice,'phase',await T('card-table').getAttribute('data-phase').catch(()=>null),'purse',await purse(),'body',(await txt('port-screen')).slice(0,300));
    console.log('crimes',JSON.stringify(await page.evaluate(()=>{const s=window.__glpLaw.state();return {c:s.reports.crimes,r:s.reports.inProgress,w:s.wanted}})).slice(0,500));console.log('law after',JSON.stringify(await page.evaluate(()=>window.__glpLaw.state().wanted)).slice(0,200),JSON.stringify(await page.evaluate(()=>window.__glpPoker.state())).slice(0,300));
    await shot(page,'tut-poker-after-'+choice);
  } else if(await T('card-deal').isVisible().catch(()=>false)===false) break;
}
console.log(errors.slice(0,5));await browser.close();
