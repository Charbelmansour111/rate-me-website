/** Where the tests open the site (the production build, playwright.config.ts). */
export const PORT = 3210;
export const baseURL = `http://localhost:${PORT}`;

/**
 * A first visit: nothing noted, nothing cached, the walk full as in the other tests (a headless
 * browser draws in software, which would be the drawing: WEBSITE 30).
 */
export const firstVisit = {
  cookies: [],
  origins: [{ origin: baseURL, localStorage: [{ name: 'walk-quality', value: 'full' }] }],
};
