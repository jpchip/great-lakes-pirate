import { open, body, shot } from './lib.mjs';
const { browser, page, errors } = await open(
  '/?play&debug&zone=zone.apostles&spawn=-3350,-2450,270',
);
const T = (id) => page.getByTestId(id);
const txt = async (id) =>
  (await T(id).count()) ? (await T(id).first().innerText()).replace(/\s+/g, ' ') : '-';
await page.waitForFunction(() => '__glpChart' in window, null, { timeout: 90000 });
await page.waitForTimeout(10000);
if (await T('intro-close').count()) await T('intro-close').click();
await page.waitForTimeout(1000);
if (
  (await T('port-screen').count()) &&
  (await T('port-close')
    .isVisible()
    .catch(() => false))
)
  await T('port-close').click();
console.log(
  'take-to-chart visible',
  await T('take-to-chart')
    .isVisible()
    .catch(() => false),
);
await shot(page, '20-chart-edge');
await page.keyboard.press('KeyM');
await page.waitForTimeout(3000);
console.log('mode', (await body(page)).mode, await txt('chart-hud'));
await shot(page, '21-chart-open');
console.log(
  'plot',
  await page.evaluate(() =>
    window.__glpChart.plot([
      [46.97, -91.6],
      [46.85, -91.95],
    ]),
  ),
);
await page.waitForTimeout(1500);
console.log(await txt('chart-status'), '|', await txt('chart-eta'));
await shot(page, '22-chart-plotted');
await page.keyboard.press('Enter');
await page.waitForTimeout(1500);
await page.evaluate(() => window.__glpChart.secondsPerHour(0.3));
let last = '';
const t0 = Date.now();
for (let i = 0; i < 100; i++) {
  await page.waitForTimeout(2000);
  for (const id of ['encounter-avoid', 'encounter-engage', 'chart-notice-ok'])
    if (
      await T(id)
        .isVisible()
        .catch(() => false)
    ) {
      console.log('prompt', id, await txt('encounter-card'));
      await shot(page, '23-encounter-' + i);
      await T(id).click();
    }
  const b = await body(page);
  const s = b.mode + '|' + b.zone + '|' + (b.zoneLoad || '');
  if (s !== last) {
    console.log(Math.round((Date.now() - t0) / 1000) + 's', s, await txt('chart-status'));
    last = s;
  }
  if (b.zone === 'zone.twin_ports' && b.mode === 'sailing') break;
}
await shot(page, '24-arrived');
const b = await body(page);
console.log('final', b.mode, b.zone, b.zoneLoadMs);
console.log(errors.slice(0, 5));
await browser.close();
