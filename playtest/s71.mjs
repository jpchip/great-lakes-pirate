import {open} from './lib.mjs';
const {browser,page,errors}=await open('/?play&debug&newrun=deckhand&date=1901-01-15&hour=9&harbor=duluth');
await page.waitForFunction(()=>'__glpJobs' in window&&'__glpLaw' in window&&'__glpIce' in window,null,{timeout:90000});
await page.waitForTimeout(8000);
const ev=f=>page.evaluate(f);
console.log(await ev(()=>window.__glpIce.skipTo('1901-01-15')));
console.log(JSON.stringify(await ev(()=>window.__glpIce.winter())),JSON.stringify(await ev(()=>window.__glpIce.harbor('port.duluth'))),JSON.stringify(await ev(()=>window.__glpIce.harbor('duluth'))));
await browser.close();
