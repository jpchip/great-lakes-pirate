import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  // WebGL rendering checks are local only; CI has no GPU (plan 01 §9).
  testIgnore: process.env.CI ? ['**/*.local.spec.ts'] : [],
  forbidOnly: !!process.env.CI,
  // The game's boot (data, audio bank, zone terrain, saves) takes 5 s or more on a loaded CI
  // runner, and Playwright's default 5 s `expect` timeout was shorter than that: specs that
  // wait on a body attribute right after `goto` failed at random with the page still in
  // `data-mode="boot"`. Waiting longer costs nothing when the page is up in time.
  timeout: process.env.CI ? 60_000 : 30_000,
  expect: { timeout: process.env.CI ? 30_000 : 10_000 },
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:4173',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        // Optional override for machines with a preinstalled Chromium.
        launchOptions: process.env.PW_CHROMIUM_PATH
          ? { executablePath: process.env.PW_CHROMIUM_PATH }
          : {},
      },
    },
  ],
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
