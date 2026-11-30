import Link from 'next/link';

import { business, site } from '@/config/site';
import { getDictionary, localePath, type Locale, type PagePath } from '@/i18n';

import { CookieSettingsButton } from './cookie-banner';
import { DrawnLine } from './drawn-line';
import { LanguageSwitch } from './language-switch';
import { MotionLoader } from './motion-loader';
import { SocialIcon } from './social-icon';
import { Wordmark } from './wordmark';

/**
 * The end of the page (WEBSITE 31): calm, on a dark base with cream text and orange for what you
 * act on. The logo and a short line, the language and how to reach us, then three columns of links
 * (Product, Company, Legal). One thin orange line, drawn in on top as it comes, is its only
 * decoration (src/motion/chrome.ts); without motion it is simply there. Whatever is not known yet
 * (src/config/site.ts: business) is left out, never shown as a placeholder.
 */
export function SiteFooter({ locale, path }: { locale: Locale; path: PagePath }) {
  const t = getDictionary(locale);
  const home = localePath(locale, '/');
  const item = 'footer-link';
  const email = business.email;
  const columns: { title: string; links: { label: string; href: string }[] }[] = [
    {
      title: t.footer.product,
      links: [
        { label: t.nav.features, href: `${home}#features` },
        { label: t.nav.inside, href: `${home}#inside` },
        { label: t.nav.preRegister, href: `${home}#pre-register` },
      ],
    },
    {
      title: t.footer.company,
      links: [
        { label: t.nav.community, href: `${home}#community` },
        { label: t.nav.faq, href: `${home}#faq` },
      ],
    },
  ];
  return (
    <footer className="site-footer" data-footer>
      <MotionLoader />
      {/* The one line: orange, thin, drawn in as the footer comes */}
      <DrawnLine variant="rule" />
      <div className="wrap footer-grid">
        <div data-rise className="footer-brand">
          <Wordmark className="h-7 w-auto" onBlack />
          <p className="mt-4 max-w-xs text-muted">{t.footer.tagline}</p>
          <div className="footer-language">
            <LanguageSwitch locale={locale} path={path} />
          </div>
          {(email || site.socials.length > 0) && (
            <div id="contact-footer" className="footer-contact">
              <h2 className="footer-title">{t.contactBlock.title}</h2>
              {email && (
                <a className={item} href={`mailto:${email}`}>
                  <bdi>{email}</bdi>
                </a>
              )}
              {site.socials.length > 0 && (
                <ul className="flex flex-wrap gap-x-4">
                  {site.socials.map((social) => (
                    <li key={social.name}>
                      <a className={item} href={social.url} rel="noopener me" target="_blank">
                        <SocialIcon name={social.name} />
                        <span className="sr-only">
                          {social.name} {t.a11y.newTab}
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
        <nav data-rise className="footer-columns" aria-label={t.a11y.footerNav}>
          {columns.map((column) => (
            <div key={column.title}>
              <h2 className="footer-title">{column.title}</h2>
              <ul>
                {column.links.map((link) => (
                  <li key={link.href}>
                    <a className={item} href={link.href}>
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <h2 className="footer-title">{t.footer.legal}</h2>
            <ul>
              <li>
                <Link className={item} href={localePath(locale, '/privacy')}>
                  {t.footer.privacy}
                </Link>
              </li>
              <li>
                <Link className={item} href={localePath(locale, '/terms')}>
                  {t.footer.terms}
                </Link>
              </li>
              <li>
                <CookieSettingsButton label={t.footer.cookieSettings} />
              </li>
            </ul>
          </div>
        </nav>
      </div>
      <p data-rise className="wrap footer-rights">
        © <bdi>{new Date().getFullYear()} Rate Me</bdi>. {t.footer.rights}
      </p>
    </footer>
  );
}
