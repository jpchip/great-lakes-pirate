import {open,shot} from './lib.mjs';
const {browser,page,errors}=await open('/?play&debug&newrun=smuggler&seed=pt2&docked=bayfield');
const T=id=>page.getByTestId(id);
const ev=(f,a)=>page.evaluate(f,a);
const txt=async id=>{try{return (await T(id).first().innerText({timeout:1500})).replace(/\s+/g,' ')}catch(e){return ''}};
await page.waitForFunction(()=>'__glpEconomy' in window,null,{timeout:90000});
await page.waitForTimeout(8000);
if(await T('intro-close').count()) await T('intro-close').click();
const purse=()=>ev(()=>window.__glpEconomy.purse());
await T('port-tab-saloon').click();await page.waitForTimeout(800);
console.log('saloon:',(await txt('saloon')).slice(0,700));
await shot(page,'p23-saloon');
for(let i=0;i<5;i++){
  const p0=await purse();
  const dis=await T('saloon-round').isDisabled();
  if(dis){console.log('round',i,'disabled |',await txt('saloon-left'));break;}
  await T('saloon-round').click();await page.waitForTimeout(700);
  console.log('round',i,'purse',p0,'->',await purse(),'| left:',await txt('saloon-left'));
}
console.log('heard now:',(await txt('saloon')).slice(-900));
await shot(page,'p23-saloon-heard');
const p1=await purse();if(await T('saloon-bottle').count()){await T('saloon-bottle').click();await page.waitForTimeout(600);console.log('bottle purse',p1,'->',await purse(),await txt('saloon-bottles'));}
// next day rounds reset?
await ev(()=>window.__glpFoot.hour(24+9));await ev(()=>window.__glpPort.close());await page.waitForTimeout(500);await ev(()=>window.__glpPort.open('port.bayfield'));await page.waitForTimeout(1200);await T('port-tab-saloon').click();await page.waitForTimeout(600);
console.log('next day:',await txt('saloon-left'));
// papers
await T('port-tab-papers').click();await page.waitForTimeout(800);
console.log('papers:',(await txt('papers')).slice(0,500));
const picks=await ev(()=>[...document.querySelectorAll('[data-testid^="paper-pick-"]')].map(e=>e.dataset.testid));console.log('picks',picks.join(' '));
if(await T('paper-buy').count()){const p2=await purse();await T('paper-buy').click();await page.waitForTimeout(900);console.log('buy paper purse',p2,'->',await purse());}
console.log('headline:',await txt('paper-headline'));
console.log('page:',(await txt('paper-page')).slice(0,700));
await shot(page,'p23-paper');
console.log(errors.slice(0,3));await browser.close();
