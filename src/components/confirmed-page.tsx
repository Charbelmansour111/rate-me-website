import { site } from '@/config/site';
import { getDictionary, localePath, type Locale } from '@/i18n';

import { SiteFooter } from './site-footer';
import { SiteHeader } from './site-header';

/** Where the confirmation email's link lands (double opt-in, src/lib/waitlist/brevo.ts). */
export function ConfirmedPage({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  return (
    <>
      <SiteHeader locale={locale} path="/confirmed" />
      <main id="main" className="wrap max-w-3xl! py-24">
        <div className="panel">
          <svg
            viewBox="0 0 64 64"
            className="size-20 text-accent"
            fill="none"
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="32" cy="36" r="24" />
            <path d="M21 36l8 8 15-16" />
          </svg>
          <h1 className="display h2 mt-6">{t.confirmed.title}</h1>
          <p className="mt-4 text-lg">{t.confirmed.text}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <a className="btn btn-primary" href={localePath(locale)}>
              {t.confirmed.back}
            </a>
            {site.communityUrl && (
              <a className="btn btn-ghost" href={site.communityUrl} target="_blank" rel="noopener">
                {t.form.success.join}
                <span className="sr-only"> {t.a11y.newTab}</span>
              </a>
            )}
          </div>
        </div>
      </main>
      <SiteFooter locale={locale} path="/confirmed" />
    </>
  );
}
