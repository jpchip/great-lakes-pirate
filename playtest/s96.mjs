import {open,body,shot} from './lib.mjs';
const {browser,page,errors}=await open('/?debug&tutorial=stealth');
const T=id=>page.getByTestId(id);
const txt=async id=>{try{return (await T(id).first().innerText({timeout:1500})).replace(/\s+/g,' ')}catch(e){return ''}};
const ev=(f,a)=>page.evaluate(f,a);
const all=()=>page.evaluate(()=>({tut:document.body.dataset.tutorialStep,txt:[...document.querySelectorAll('[data-testid^="tutorial"],[data-testid*="notice"],[data-testid*="alert"],[data-testid*="toast"]')].map(e=>e.dataset.testid+': '+e.textContent.trim().slice(0,100))}));
await page.waitForFunction(()=>'__glpFoot' in window&&'__glpTutorial' in window,null,{timeout:120000});
await page.waitForTimeout(8000);
await page.keyboard.down('KeyC');await page.waitForTimeout(1200);await page.keyboard.up('KeyC');
await page.keyboard.press('Digit1');await page.waitForTimeout(800);
await ev(()=>window.__glpFoot.behindGuard('watchman.hollister_warehouse',1.2));await page.waitForTimeout(600);
const L=async l=>console.log(l,JSON.stringify(await all()),'law',JSON.stringify(await ev(()=>window.__glpLaw?.state?.()??null)).slice(0,160),'tools',JSON.stringify(await ev(()=>window.__glpFoot.tools())));
await L('before F');
for(let i=0;i<6;i++){await page.keyboard.press('KeyF');await page.waitForTimeout(700);await L('F#'+i);}
await shot(page,'p19-stealth-fail');
console.log(errors.slice(0,3));await browser.close();
