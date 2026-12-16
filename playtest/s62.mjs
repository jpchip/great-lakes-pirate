import {open,body,shot} from './lib.mjs';
const {browser,page,errors}=await open('/?play&debug&tutorial=sailing');
await page.waitForTimeout(8000);
const st=async(l)=>{const b=await body(page);const s=await page.evaluate(()=>window.__glpPort.ship());console.log(l,b.tutorialStep,b.ashore,s.x.toFixed(0),s.z.toFixed(0),'hd',(s.heading*180/Math.PI).toFixed(0),'v',s.speed.toFixed(1),s.aground)};
for(let i=0;i<3;i++){await page.keyboard.press('w');await page.waitForTimeout(300)}
for(let i=0;i<14;i++){await page.waitForTimeout(3000);await st('sail')}
// now hold D (tack) with way on
await page.keyboard.down('d');
for(let i=0;i<20;i++){await page.waitForTimeout(2500);await st('D');if((await body(page)).tutorialStep!=='tack'&&(await body(page)).tutorialStep!=='buoy')break}
await page.keyboard.up('d');await shot(page,'tut-sail-tack3');console.log(errors.slice(0,5));
await browser.close();
