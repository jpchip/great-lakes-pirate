import {open,body,shot} from './lib.mjs';
const {browser,page,errors}=await open('/?play&debug&tutorial=sailing');
await page.waitForTimeout(8000);
const st=async(l)=>{const b=await body(page);const s=await page.evaluate(()=>window.__glpPort.ship());console.log(l,b.tutorialStep,b.ashore,s.x.toFixed(0),s.z.toFixed(0),'hd',(s.heading*180/Math.PI).toFixed(0),'v',s.speed.toFixed(1),s.aground)};
for(let i=0;i<3;i++){await page.keyboard.press('w');await page.waitForTimeout(300)}
await page.evaluate(()=>window.__glpPort.place(400,-950,270));
await page.waitForTimeout(12000);await st('gather way');
await page.evaluate(()=>window.__glpPort.place(255,-950,270));await page.waitForTimeout(3000);await st('at buoy');
await page.keyboard.down('d');
for(let i=0;i<10;i++){await page.waitForTimeout(3000);await st('turning')}
await page.keyboard.up('d');
await shot(page,'tut-sail-tack2');console.log(errors.slice(0,5));
await browser.close();
