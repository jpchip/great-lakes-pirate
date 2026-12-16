import {open,body,shot} from './lib.mjs';
const {browser,page,errors}=await open('/?play&debug&tutorial=sailing');
await page.waitForTimeout(8000);
const S=()=>page.evaluate(()=>window.__glpPort.ship());
const st=async(l)=>{const b=await body(page);const s=await S();console.log(l,b.tutorialStep,b.ashore,s.x.toFixed(0),s.z.toFixed(0),'hd',(s.heading*180/Math.PI).toFixed(0),'v',s.speed.toFixed(1),'d',s.depth.toFixed(0),s.aground,s.mooring)};
for(let i=0;i<3;i++){await page.keyboard.press('w');await page.waitForTimeout(300)}
while((await body(page)).tutorialStep==='sail'||(await body(page)).tutorialStep==='buoy'){await page.waitForTimeout(2000);const s=await S(); if(s.x<130)break}
await page.keyboard.down('d');
while((await body(page)).tutorialStep==='tack')await page.waitForTimeout(500);
await page.keyboard.up('d');await st('tacked');
// steer to buoy at (100,-715) by bearing
const steer=async(tx,tz,ms)=>{const t=Date.now();while(Date.now()-t<ms){const s=await S();let want=Math.atan2(tx-s.x,-(tz-s.z));let diff=((want-s.heading+Math.PI*3)%(Math.PI*2))-Math.PI;
 const key=diff>0.08?'d':diff<-0.08?'a':null;await page.keyboard.up('a');await page.keyboard.up('d');if(key)await page.keyboard.down(key);await page.waitForTimeout(400);
 if((await body(page)).tutorialStep!=='run')return}await page.keyboard.up('a');await page.keyboard.up('d')};
await steer(100,-715,90000);await st('after run');
await shot(page,'tut-sail-run');
// furl
for(let i=0;i<6;i++){await page.keyboard.press('s');await page.waitForTimeout(300)}
for(let i=0;i<20;i++){await page.waitForTimeout(2000);await st('furl');if((await body(page)).tutorialStep==='sweeps')break}
await page.keyboard.press('r');await page.waitForTimeout(1500);await st('sweeps out');
const steer2=steer;
const t0=Date.now();
while(Date.now()-t0<150000&&(await body(page)).tutorialStep!=='anchor'){
 const s=await S();let want=Math.atan2(100-s.x,-(-715-s.z));let diff=((want-s.heading+Math.PI*3)%(Math.PI*2))-Math.PI;
 await page.keyboard.up('a');await page.keyboard.up('d');if(diff>0.08)await page.keyboard.down('d');else if(diff<-0.08)await page.keyboard.down('a');
 await page.keyboard.down('w');await page.keyboard.up('w');
 await page.waitForTimeout(2500);await st('row')}
await page.keyboard.up('a');await page.keyboard.up('d');await shot(page,'tut-sail-row');
await page.keyboard.down('x');await page.waitForTimeout(5000);await page.keyboard.up('x');await st('anchor');
await page.waitForTimeout(3000);await st('end');await shot(page,'tut-sail-end');
console.log(errors.slice(0,5));
await browser.close();
