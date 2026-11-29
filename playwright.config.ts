import { defineConfig, devices } from '@playwright/test';

import { baseURL, PORT } from './tests/e2e/states';

/**
 * Every test but the cookie choice's own opens the page with a cookie choice made, so no banner
 * sits over the page.
 */
const returning = {
  cookies: [],
  origins: [
    {
      origin: baseURL,
      localStorage: [
        { name: 'analytics-consent', value: 'no' },
        // Headless browsers draw in software: the quality governor would step the walk down.
        // Held at full, so the tests see the same walk every time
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
