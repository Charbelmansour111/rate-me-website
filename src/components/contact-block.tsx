import { business } from '@/config/site';
import type { Dictionary } from '@/i18n';

/**
 * Who runs Rate Me and how to reach them (src/config/site.ts: business), on the privacy page.
 * Only what is known is shown: no placeholder (WEBSITE 31); nothing known, nothing shown.
 */
export function ContactBlock({
  t,
  id,
  className = '',
}: {
  t: Dictionary['contactBlock'];
  /** Unique on the page. */
  id: string;
  className?: string;
}) {
  const place = [business.city, business.country].filter(Boolean).join(', ');
  const rows = [
    business.name && { term: t.business, value: <bdi>{business.name}</bdi> },
    business.email && {
      term: t.email,
      value: (
        <a className="link inline-flex min-h-11 items-center" href={`mailto:${business.email}`}>
          <bdi>{business.email}</bdi>
        </a>
      ),
    },
    place && { term: t.place, value: <bdi>{place}</bdi> },
    business.phone && { term: t.phone, value: <bdi>{business.phone}</bdi> },
  ].filter(Boolean) as { term: string; value: React.ReactNode }[];
  if (!rows.length) return null;
  return (
    // Not a landmark: the privacy page carries its own
    <div className={className}>
      <h2 id={id} className="font-semibold">
        {t.title}
      </h2>
      <dl className="mt-3 grid gap-x-6 gap-y-1 sm:grid-cols-[auto_1fr]">
        {rows.map(({ term, value }) => (
          <div key={term} className="contents">
            <dt className="text-muted">{term}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
