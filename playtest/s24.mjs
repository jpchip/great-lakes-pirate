import { open, body, shot } from './lib.mjs';
const { browser, page, errors } = await open(
  '/?play&debug&newrun=ex_navy&weather=calm&zone=zone.two_harbors&site=north_shore',
);
await page.waitForFunction(() => '__glpPort' in window, null, { timeout: 90000 });
await page.waitForTimeout(9000);
console.log(JSON.stringify(await page.evaluate(() => window.__glpPort.ship())));
const pts = await page.evaluate(() => {
  const s = window.__glpPort.ship();
  const out = [];
  for (let dx = -300; dx <= 300; dx += 25)
    for (let dz = -300; dz <= 300; dz += 25) {
      const d = window.__glpPort.depthAt(s.x + dx, s.z + dz);
      if (d !== undefined && d > 0.4 && d < 1.6)
        out.push([Math.round(s.x + dx), Math.round(s.z + dz), +d.toFixed(2)]);
    }
  return out.slice(0, 15);
});
console.log(JSON.stringify(pts));
console.log(errors);
await browser.close();
