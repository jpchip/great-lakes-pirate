import { open, body, shot } from './lib.mjs';
const [x, z] = [+process.argv[2], +process.argv[3]];
const { browser, page, errors } = await open(
  '/?play&debug&newrun=ex_navy&weather=calm&zone=zone.two_harbors&site=north_shore',
);
await page.waitForFunction(() => '__glpPort' in window, null, { timeout: 90000 });
await page.waitForTimeout(9000);
const T = (id) => page.getByTestId(id);
await page.evaluate(() => window.__glpPort.close && window.__glpPort.close());
await page.evaluate(() => window.__glpFoot.aboard());
await page.waitForTimeout(5000);
console.log('ashore', (await body(page)).ashore);
await page.evaluate(
  ([x, z]) => {
    window.__glpPort.place(x, z, 4.7);
    window.__glpPort.ground();
  },
  [x, z],
);
await page.waitForTimeout(2000);
const sh = () => page.evaluate(() => window.__glpPort.ship());
const st = async () =>
  (await T('hud-status').count()) ? (await T('hud-status').innerText()).replace(/\s+/g, ' ') : '-';
console.log('start', JSON.stringify(await sh()), await st());
await shot(page, 'kedge-a-aground');
await page.keyboard.down('KeyX');
for (let i = 0; i < 30; i++) {
  await page.waitForTimeout(3000);
  const s = await sh();
  console.log(
    i * 3,
    await st(),
    '| aground',
    s.aground,
    'kedging',
    s.kedging,
    'depth',
    s.depth?.toFixed(2),
    'at',
    s.x.toFixed(0),
    s.z.toFixed(0),
  );
  if (!s.aground) break;
}
await page.keyboard.up('KeyX');
await shot(page, 'kedge-b-after');
for (let i = 0; i < 6; i++) {
  await page.waitForTimeout(5000);
  const s = await sh();
  console.log(
    'after',
    await st(),
    'aground',
    s.aground,
    'depth',
    s.depth?.toFixed(2),
    'speed',
    s.speed.toFixed(2),
  );
}
await shot(page, 'kedge-c-later');
console.log(errors);
await browser.close();
