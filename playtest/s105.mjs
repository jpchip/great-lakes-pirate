import {open} from './lib.mjs';
const {browser,page,errors}=await open('/?play&debug&newrun=smuggler&seed=pt2&docked=bayfield');
const T=id=>page.getByTestId(id);
const txt=async id=>{try{return (await T(id).first().innerText({timeout:1500})).replace(/\s+/g,' ')}catch(e){return ''}};
await page.waitForFunction(()=>'__glpEconomy' in window,null,{timeout:90000});
await page.waitForTimeout(8000);
if(await T('intro-close').count()) await T('intro-close').click();
console.log('date shown:',(await page.evaluate(()=>document.querySelector('[data-testid=hud-date],.port-date,.hud-clock')?.textContent)||''), '| hud:',await txt('hud-clock'));
await T('port-tab-papers').click();await page.waitForTimeout(800);
for(const id of ['paper.duluth_lantern','paper.ashland_gazette','paper.bayfield_weekly']){
  await T('paper-pick-'+id).click();await page.waitForTimeout(500);
  const t=await txt('paper-page');console.log(id,'|',t.match(/[A-Z]+DAY, [A-Z]+ \d+, 1900/)?.[0],'| note:',t.match(/(Last week's paper[^.]*\.|This week's[^.]*\.|[A-Za-z' ]*still on the stand\.?)/)?.[0],'| buy:',await txt('paper-buy'));
}
console.log(errors.slice(0,3));await browser.close();
