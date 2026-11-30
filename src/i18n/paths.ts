/**
 * The languages and their paths, apart from the dictionaries (WEBSITE 37): a client component
 * that needs a path imports this, and no dictionary comes into the browser's code with it.
 */
export type Locale = 'en' | 'ar';

/** English lives at the root ("/privacy"), Arabic under "/ar" ("/ar/privacy"). */
export type PagePath = '/' | '/privacy' | '/terms' | '/confirmed';
export const localePath = (locale: Locale, path: PagePath = '/') =>
  locale === 'en' ? path : path === '/' ? '/ar' : `/ar${path}`;
