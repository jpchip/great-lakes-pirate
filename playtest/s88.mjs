import {chromium,devices} from '/home/user/great-lakes-pirate/node_modules/playwright/index.mjs';
const OUT='/mnt/project-files/playtest/';
const browser=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(const [name,dev] of [['iphone',devices['iPhone 13']],['ipad',devices['iPad (gen 7)']]]){
  const ctx=await browser.newContext({...dev});const page=await ctx.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://localhost:4173/');
  await page.waitForTimeout(5000);
  const shown=await page.getByTestId('mobile-warning').count();
  console.log(name,'warning shown',shown,'body',await page.evaluate(()=>document.body.dataset.mobileWarning));
  await page.screenshot({path:OUT+'tut-mobile-'+name+'.png'});
  if(shown){console.log(' text:',(await page.getByTestId('mobile-warning').innerText()).replace(/\s+/g,' ').slice(0,300));
   const box=await page.getByTestId('mobile-warning-continue').boundingBox();const vp=page.viewportSize();console.log(' button',JSON.stringify(box),'viewport',JSON.stringify(vp));
   await page.getByTestId('mobile-warning-continue').tap();await page.waitForTimeout(2500);
   console.log(' after continue: warning',await page.getByTestId('mobile-warning').count(),'menu buttons',await page.locator('.title-buttons button').count(),await page.evaluate(()=>document.body.dataset.mobileWarning));
   await page.screenshot({path:OUT+'tut-mobile-'+name+'-menu.png'});}
  console.log(' errors',errors.slice(0,3));
  await ctx.close();
}
// desktop: warning absent
const ctx=await browser.newContext({viewport:{width:1280,height:720}});const page=await ctx.newPage();
await page.goto('http://localhost:4173/');await page.waitForTimeout(4000);
console.log('desktop warning',await page.getByTestId('mobile-warning').count(),await page.evaluate(()=>document.body.dataset.mobileWarning));
await browser.close();
