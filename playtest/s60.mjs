import {open,body,shot} from './lib.mjs';
const {browser,page,errors}=await open('/?play&debug&tutorial=sailing');
await page.waitForTimeout(8000);
const st=async(l)=>{const b=await body(page);console.log(l,b.tutorialStep,b.ashore, JSON.stringify(await page.evaluate(()=>window.__glpPort?.ship?.())))};
await st('start');
for(let i=0;i<3;i++){await page.keyboard.press('w');await page.waitForTimeout(300)}
await page.waitForTimeout(15000);await st('sailing');
// near buoy west
await page.evaluate(()=>window.__glpPort.place(300,-950,270));
await page.waitForTimeout(4000);await st('atbuoy');
await shot(page,'tut-sail-buoy');
// tack: hold D
await page.keyboard.down('d');await page.waitForTimeout(25000);await page.keyboard.up('d');await st('tack?');
await shot(page,'tut-sail-tack');
console.log(errors.slice(0,5));
await browser.close();
