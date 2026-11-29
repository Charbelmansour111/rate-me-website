/** Where the tests open the site (the production build, playwright.config.ts). */
export const PORT = 3210;
export const baseURL = `http://localhost:${PORT}`;

/** A first visit: nothing noted, the walk held at full quality as in the other tests. */
export const firstVisit = {
  cookies: [],
  origins: [{ origin: baseURL, localStorage: [{ name: 'walk-quality', value: 'full' }] }],
};
