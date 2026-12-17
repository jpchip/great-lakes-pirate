import {open,body,shot} from './lib.mjs';
const {browser,page,errors}=await open('/?play&debug&newrun=deckhand&date=1901-01-15&hour=9&harbor=duluth');
await page.waitForFunction(()=>'__glpJobs' in window&&'__glpLaw' in window&&'__glpIce' in window,null,{timeout:90000});
await page.waitForTimeout(8000);
const ev=(f)=>page.evaluate(f);
const hands=()=>ev(()=>JSON.stringify(Object.fromEntries(Object.entries(window.__glpJobs.state().hands).map(([k,v])=>[k.slice(4),{sh:v.shifts,sk:v.skims,sus:v.suspicion,fired:v.fired}]))));
const nextDay=async()=>{await ev(()=>{const s=window.__glpIce.skipTo;return 0});};
const work=async(job,how='skim')=>JSON.stringify(await page.evaluate(([j,h])=>window.__glpJobs.work(j,h),[job,how]));
console.log('harbor',JSON.stringify(await ev(()=>window.__glpIce.harbor('duluth'))));
for(let i=0;i<7;i++){
  const r=await work('job.freight_house');
  console.log('freight skim',i,r.slice(0,200),await hands());
  const d=await ev(()=>window.__glpIce.skipTo(new Date(Date.parse('1901-01-16T00:00:00Z')+0).toISOString().slice(0,10)));
  await ev(()=>window.__glpFoot?.hour?.(33));
  await page.waitForTimeout(500);
  if(JSON.parse(await hands()).freight_house?.fired)break;
}
console.log('now work transit (switch)');
console.log(await work('job.transit','honest'),await hands());
console.log('refusal freight',JSON.stringify(await ev(()=>window.__glpJobs.refusal('job.freight_house'))));
console.log('refusal transit',JSON.stringify(await ev(()=>window.__glpJobs.refusal('job.transit'))));
console.log('reports',JSON.stringify(await ev(()=>window.__glpLaw.reports?.())).slice(0,300));
console.log(errors.slice(0,5));await browser.close();
