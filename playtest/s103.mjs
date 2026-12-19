import {open,shot} from './lib.mjs';
const {browser,page,errors}=await open('/?play&debug&newrun=smuggler&seed=pt2&docked=bayfield');
const T=id=>page.getByTestId(id);
const ev=(f,a)=>page.evaluate(f,a);
const txt=async id=>{try{return (await T(id).first().innerText({timeout:1500})).replace(/\s+/g,' ')}catch(e){return ''}};
await page.waitForFunction(()=>'__glpLaw' in window&&'__glpEconomy' in window&&'__glpShipyard' in window,null,{timeout:90000});
await page.waitForTimeout(8000);
if(await T('intro-close').count()) await T('intro-close').click();
const region='region.chequamegon';await ev(()=>window.__glpShipyard.grant(500000));
const purse=()=>ev(()=>window.__glpEconomy.purse());
// tab in UI at tier 3
await ev(([r])=>{window.__glpLaw.setHeat(r,200)},[region]);
await ev(()=>window.__glpPort.close());await page.waitForTimeout(600);await ev(()=>window.__glpPort.open('port.bayfield'));await page.waitForTimeout(1500);
await T('port-tab-harbor').click();await page.waitForTimeout(800);
console.log('harbor tab:',(await txt('harbor-tab')||await txt('harbor')||await txt('port-harbor')||await page.evaluate(()=>document.querySelector('.port-screen,[data-testid=port-screen]')?.innerText.replace(/\s+/g,' ').slice(0,700))).slice(0,700));
await shot(page,'p22-harbor');
for(const [tier,heat,kind] of [[0,0,'fine'],[1,30,'fine'],[2,90,'fine'],[3,200,'bribe'],[4,400,'bribe'],[5,700,'bribe']]){
  await ev(([r,t,h])=>{window.__glpLaw.setHeat(r,h)},[region,tier,heat]);
  const h=await ev(()=>window.__glpLaw.harbor('port.bayfield'));
  const p0=await purse();
  const msg=await ev(([k])=>window.__glpLaw.pay('port.bayfield',k),[kind]);
  const h2=await ev(()=>window.__glpLaw.harbor('port.bayfield'));
  console.log(`tier ${h.tier} heat ${Math.round(h.heat)} offer=${JSON.stringify(h.offer??h.deal??null).slice(0,120)} | ${kind}: "${msg}" | purse ${p0}->${await purse()} | heat after ${Math.round(h2.heat)} tier ${h2.tier}`);
}
console.log(errors.slice(0,3));await browser.close();
