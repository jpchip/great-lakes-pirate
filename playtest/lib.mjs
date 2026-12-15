import { chromium } from 'playwright';
export const OUT = (process.env.PLAYTEST_OUT || 'playtest/screenshots') + '/';
export async function open(url, { gl = true } = {}) {
  const browser = await chromium.launch({
    ...(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {}),
    args: gl
      ? [
          '--use-angle=swiftshader',
          '--enable-unsafe-swiftshader',
          '--ignore-gpu-blocklist',
          '--autoplay-policy=no-user-gesture-required',
        ]
      : [],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [],
    warns = [];
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
    else if (m.type() === 'warning') warns.push(m.text());
  });
  await page.goto('http://localhost:4173' + url);
  await page.addStyleTag({ content: '.lil-gui,[data-testid=dev-stats]{display:none!important}' });
  return { browser, page, errors, warns };
}
export const body = (page) => page.evaluate(() => ({ ...document.body.dataset }));
export const shot = (page, n) => page.screenshot({ path: OUT + n + '.png' });
export const hud = (page) =>
  page.evaluate(() =>
    Object.fromEntries(
      [...document.querySelectorAll('[data-testid^="hud-"]')].map((e) => [
        e.dataset.testid,
        e.textContent.trim().slice(0, 80),
      ]),
    ),
  );
