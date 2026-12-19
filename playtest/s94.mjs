import {open,body,shot} from './lib.mjs';
const {browser,page,errors}=await open('/?debug&tutorial=stealth');
const T=id=>page.getByTestId(id);
const txt=async id=>{try{return (await T(id).first().innerText({timeout:1500})).replace(/\s+/g,' ')}catch(e){return ''}};
const step=async()=>(await txt('tutorial-count'));
await page.waitForFunction(()=>'__glpFoot' in window&&'__glpTutorial' in window,null,{timeout:120000});
await page.waitForTimeout(8000);
await page.keyboard.down('KeyC');await page.waitForTimeout(800);
console.log('crouching gait',(await page.evaluate(()=>window.__glpFoot.state())).gait,await step());
// sample points for darkness
const pts=[];for(let x=-100;x<=100;x+=25)for(let z=-70;z<=80;z+=25)pts.push([x,z]);
let found=null;
for(const [x,z] of pts){
  await page.evaluate(([x,z])=>window.__glpFoot.teleportLocal(x,z),[x,z]);await page.waitForTimeout(900);
  const c=await step();
  const gem=await txt('hud-gem')||await page.evaluate(()=>document.querySelector('[data-testid*=gem]')?.textContent||'');
  if(!c.startsWith('1/')){found=[x,z];console.log('advanced at',x,z,c);break;}
}
console.log('found',found,await step());
await shot(page,'p19-stealth-crouch');
await page.keyboard.up('KeyC');
console.log(errors.slice(0,3));await browser.close();
