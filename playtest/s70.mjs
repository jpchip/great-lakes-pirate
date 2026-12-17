import {open,body,shot} from './lib.mjs';
const {browser,page,errors}=await open('/?play&debug&newrun=deckhand&date=1901-01-15&hour=9&harbor=duluth');
await page.waitForFunction(()=>'__glpJobs' in window&&'__glpLaw' in window&&'__glpIce' in window,null,{timeout:90000});
await page.waitForTimeout(8000);
const ev=(f)=>page.evaluate(f);
const hands=()=>ev(()=>JSON.stringify(Object.fromEntries(Object.entries(window.__glpJobs.state().hands).map(([k,v])=>[k.slice(4),{sh:v.shifts,sk:v.skims,sus:v.suspicion,fired:v.fired}]))));
const nextDay=async()=>{await ev(()=>{const s=window.__glpIce.skipTo;return 0});};
const work=async(job,how='skim')=>JSON.stringify(await page.evaluate(([j,h])=>window.__glpJobs.work(j,h),[job,how]));
console.log('harbor',JSON.stringify(await ev(()=>window.__glpIce.harbor('port.duluth'))));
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
const L=()=>ev(()=>{const s=window.__glpLaw.state();return JSON.stringify({wanted:s.wanted,inProgress:s.reports.inProgress,crimes:s.reports.crimes?.length})}).then(x=>x.slice(0,500));
console.log('law before ice-out',await L());
console.log('harbor',JSON.stringify(await ev(()=>window.__glpIce.harbor('port.duluth'))));
const h=await ev(()=>window.__glpIce.harbor('port.duluth'));
console.log('freeze',h.freezeUp,'iceout',h.iceOut);
await ev(()=>window.__glpIce.skipTo('1901-01-20'));
console.log('law 01-20',await L());
console.log('closed now',JSON.stringify(await ev(()=>window.__glpIce.harbor('port.duluth'))));
for(const d of ['1901-02-20','1901-03-25','1901-04-10','1901-04-25','1901-05-10','1901-05-25'])
 {console.log(d,await page.evaluate((d)=>window.__glpIce.skipTo(d),d),await L())}
console.log(errors.slice(0,5));await browser.close();
