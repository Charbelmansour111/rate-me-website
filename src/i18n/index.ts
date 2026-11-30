import { ARABIC_ENABLED } from '../config/site';
import { ar } from './ar';
import { en, type Dictionary } from './en';
import type { Locale } from './paths';

export { localePath, type Locale, type PagePath } from './paths';

/** The languages that are on. */
export const LOCALES: readonly Locale[] = ARABIC_ENABLED ? ['en', 'ar'] : ['en'];
export type { Dictionary };

const dictionaries: Record<Locale, Dictionary> = { en, ar };

export const getDictionary = (locale: Locale) => dictionaries[locale];
