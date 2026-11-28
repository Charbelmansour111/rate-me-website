import { defineConfig, devices } from '@playwright/test';

import { heldKey, journey } from './src/config/journey.config';

const PORT = 3210;
const baseURL = `http://localhost:${PORT}`;

/**
 * Every test but the intro's and the cookie choice's own opens the page as a return visit: the
 * walk's set noted as held before (src/motion/walk.ts), so no first-visit intro holds the scroll,
 * and a cookie choice made, so no banner sits over the page. The cache itself is empty, so the
 * frames still come in the usual way.
 */
const returning = {
  cookies: [],
  origins: [
    {
      origin: baseURL,
      localStorage: [
        ...[journey.landscape, journey.portrait].map((set) => ({
          name: heldKey(set, set.every ?? 1),
          value: '1',
        })),
        { name: 'analytics-consent', value: 'no' },
        // Headless browsers draw in software: the walk would start light (WEBSITE 26). Full,
        // and no quality governor, so the tests see the same walk every time
        { name: 'walk-quality', value: 'full' },
      ],
    },
  ],
};

/** Runs against the production build: `npm run build` first. */
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL, trace: 'on-first-retry', storageState: returning },
  projects: [
    { name: 'desktop', use: devices['Desktop Chrome'] },
    { name: 'mobile', use: devices['Pixel 7'] },
  ],
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: baseURL,
    env: { WAITLIST_PROVIDER: 'mock' },
    reuseExistingServer: false,
  },
});
