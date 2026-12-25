import { defineConfig, devices } from '@playwright/test';

/**
 * Runs the zone leak bench in Chromium: `npm run bench:leak`. Kept apart from the
 * e2e suite so CI never runs it. Headless Chromium renders with SwiftShader on the CPU and
 * compiles shaders slowly, which is far too slow for 150 zone loads. Run it on the laptop's
 * GPU with `HEADED=1 npm run bench:leak` (about 7 minutes; `PW_CHROMIUM_PATH` for a local
 * Chrome). The test's timeout is 30 minutes.
 */
export default defineConfig({
  testDir: '.',
  testMatch: 'leak.bench.ts',
  timeout: 1_800_000,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4197',
    viewport: { width: 1600, height: 900 },
    headless: !process.env.HEADED,
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1600, height: 900 },
        launchOptions: {
          args: [
            '--enable-precise-memory-info',
            '--js-flags=--expose-gc',
            ...(process.env.HEADED
              ? []
              : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']),
          ],
          ...(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {}),
        },
      },
    },
  ],
  webServer: {
    // The production build, as players get it.
    command: 'npm run build && npx vite preview --port 4197 --strictPort',
    cwd: '../..',
    url: 'http://localhost:4197',
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
