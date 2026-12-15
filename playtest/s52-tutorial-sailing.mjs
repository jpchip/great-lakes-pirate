import { open, body, shot } from './lib.mjs';
const { browser, page, errors } = await open('/?debug&tutorial=sailing&weather=moderate');
const T = (id) => page.getByTestId(id);
const txt = async (id) => {
  try {
    return (await T(id).first().innerText({ timeout: 1500 })).replace(/\s+/g, ' ');
  } catch (e) {
    return '';
  }
};
await page.waitForTimeout(12000);
const card = {
  N: 0,
  NNE: 22.5,
  NE: 45,
  ENE: 67.5,
  E: 90,
  ESE: 112.5,
  SE: 135,
  SSE: 157.5,
  S: 180,
  SSW: 202.5,
  SW: 225,
  WSW: 247.5,
  W: 270,
  WNW: 292.5,
  NW: 315,
  NNW: 337.5,
};
const heading = async () => {
  const t = await txt('hud-compass');
  const m = t.match(/(\d{3})°/);
  return m ? +m[1] : NaN;
};
let lastStep = '',
  t0 = Date.now();
for (let i = 0; i < 150; i++) {
  const b = await body(page);
  const step = b.tutorialStep || '?';
  if (step !== lastStep) {
    console.log(
      Math.round((Date.now() - t0) / 1000) + 's step',
      step,
      '|',
      await txt('tutorial-count'),
      (await txt('tutorial-step')).slice(0, 120),
    );
    await shot(page, '240-tut-' + step);
    lastStep = step;
  }
  const mark = await txt('tutorial-mark');
  const m = mark.match(/(\d+) m, (\w+)/);
  if (step === 'sail') {
    await page.keyboard.press('KeyW');
    await page.waitForTimeout(1500);
    continue;
  }
  if (m && card[m[2]] !== undefined) {
    const want = card[m[2]];
    const h = await heading();
    if (!isNaN(h)) {
      let d = ((want - h + 540) % 360) - 180;
      if (Math.abs(d) > 8) {
        await page.keyboard.down(d > 0 ? 'KeyD' : 'KeyA');
        await page.waitForTimeout(Math.min(1500, Math.abs(d) * 20));
        await page.keyboard.up(d > 0 ? 'KeyD' : 'KeyA');
      }
    }
  }
  await page.waitForTimeout(1500);
  if (/Tutorial complete|complete/i.test(await txt('tutorial-card'))) {
    console.log('COMPLETE');
    break;
  }
  if (i % 10 === 0)
    console.log(
      Math.round((Date.now() - t0) / 1000) + 's',
      step,
      mark,
      'speed',
      await txt('hud-speed'),
      'hdg',
      await heading(),
    );
}
await shot(page, '241-tut-end');
console.log(errors.slice(0, 5));
await browser.close();
