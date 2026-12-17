import {open,body,shot} from './lib.mjs';
const {browser,page,errors}=await open('/?play&debug&tutorial=rowboat');
await page.waitForFunction(()=>window.__glpTutorial?.probe().ship.anchored,null,{timeout:120000});
await page.waitForTimeout(3000);
const P=()=>page.evaluate(()=>window.__glpTutorial.probe());
const st=async l=>{const b=await body(page);const p=await P();console.log(l,b.tutorialStep,b.ashore,p.you&&[p.you.x.toFixed(0),p.you.z.toFixed(0)].join(','),'beached',p.boatBeached)};
await page.keyboard.press('g');await page.waitForTimeout(3000);
let prev=(await P()).you,hd=null;
const t0=Date.now();
await page.keyboard.down('w');
while(Date.now()-t0<120000){
  await page.waitForTimeout(1500);
  const p=await P();if((await body(page)).tutorialStep!=='row')break;
  const f=p.marks['flag.ground'];
  const mv=Math.atan2(p.you.x-prev.x,-(p.you.z-prev.z));const moved=Math.hypot(p.you.x-prev.x,p.you.z-prev.z);
  if(moved>0.5)hd=mv;
  const want=Math.atan2(f.x-p.you.x,-(f.z-p.you.z));
  if(hd!==null){const diff=((want-hd+Math.PI*3)%(Math.PI*2))-Math.PI;
   await page.keyboard.up('a');await page.keyboard.up('d');if(diff>0.15)await page.keyboard.down('d');else if(diff<-0.15)await page.keyboard.down('a');}
  prev=p.you;await st('row');
}
await page.keyboard.up('w');await page.keyboard.up('a');await page.keyboard.up('d');await st('landed');await shot(page,'tut-row-beach');
await page.keyboard.press('f');await page.waitForTimeout(3000);await st('step');
console.log(errors.slice(0,5));await browser.close();
