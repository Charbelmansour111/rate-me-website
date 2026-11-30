import { createElement, type FunctionComponent, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { features } from '@/config/features.config';
import { markup } from '@/lib/frozen';

/**
 * The frozen drawings (src/lib/frozen.ts) must be the very markup React would have written: each
 * is rendered frozen, then again with `frozen` doing nothing, and the two compared.
 */
type Comp = FunctionComponent<Record<string, unknown>>;
type Make = (m: Record<string, Record<string, Comp>>) => ReactElement[];

const DRAWINGS: [string, Make][] = [
  [
    'pitch lines',
    ({ pitch }) =>
      ['CentreMark', 'CornerArcs', 'BoxCorner', 'PassLine', 'PitchOutline', 'PanelLines'].map(
        (name) => createElement(pitch[name], { className: 'x' }),
      ),
  ],
  [
    'drawn lines',
    ({ drawn }) =>
      ['underline', 'corner', 'button', 'rule']
        .map((variant) => createElement(drawn.DrawnLine, { variant }))
        .concat([
          createElement(drawn.DrawnLine, {
            variant: 'band',
            place: 'top-end',
            tone: 'cream',
            angle: -14,
            length: 0.36,
            thick: 78,
          }),
        ]),
  ],
  ['brush strokes', ({ brush }) => [createElement(brush.BrushStrokes, {})]],
  [
    'social icons',
    ({ social }) =>
      ['Instagram', 'Facebook'].map((name) => createElement(social.SocialIcon, { name })),
  ],
  [
    'feature icons',
    ({ icon }) => features.map(({ id }) => createElement(icon.FeatureIcon, { id })),
  ],
  ['phone frame', ({ phone }) => [createElement(phone.PhoneFrame, { dark: true }, 'x')]],
  [
    'hero drill',
    ({ hero }) =>
      (['en', 'ar'] as const).map((locale) => createElement(hero.HeroDrill, { locale })),
  ],
  [
    'tactics board',
    ({ tactics }) =>
      (['en', 'ar'] as const).map((locale) => createElement(tactics.TacticsSection, { locale })),
  ],
  [
    'faq board',
    ({ faq }) => [
      createElement(faq.FaqPlay, { mark: '?', tag: 'A tag', rtl: false }),
      createElement(faq.FaqPlay, { mark: '؟', tag: 'وسم', rtl: true }),
    ],
  ],
  [
    'app tab bar',
    ({ tabs }) => [
      createElement(tabs.AppTabBar, { role: 'player', active: 'home', lang: 'en' }),
      createElement(tabs.AppTabBar, { role: 'coach', active: 'home', lang: 'ar' }),
    ],
  ],
];

const load = async () =>
  ({
    pitch: await import('@/components/pitch-lines'),
    drawn: await import('@/components/drawn-line'),
    brush: await import('@/components/brush-strokes'),
    social: await import('@/components/social-icon'),
    icon: await import('@/components/feature-icon'),
    phone: await import('@/components/phone-frame'),
    hero: await import('@/components/hero-drill'),
    tactics: await import('@/components/tactics-section'),
    faq: await import('@/components/faq-play'),
    tabs: await import('@/components/app-tab-bar'),
  }) as unknown as Record<string, Record<string, Comp>>;

const render = async (make: Make) => {
  const modules = await load();
  return make(modules).map((el) => renderToStaticMarkup(el));
};

afterEach(() => {
  vi.doUnmock('@/lib/frozen');
  vi.resetModules();
});

describe('frozen drawings', () => {
  for (const [name, make] of DRAWINGS) {
    it(`${name}: the same markup as React writes`, async () => {
      vi.resetModules();
      const frozen = await render(make);
      vi.resetModules();
      vi.doMock('@/lib/frozen', () => ({ frozen: (el: ReactElement) => el }));
      const plain = await render(make);
      expect(frozen).toEqual(plain);
      // and it is frozen: something to compare
      expect(frozen.join('').length).toBeGreaterThan(40);
    });
  }

  it('writes attributes as React does', () => {
    const el = createElement(
      'g',
      {
        className: 'a',
        strokeWidth: 2,
        'data-x': 'y',
        viewBox: '0 0 1 1',
        style: { strokeOpacity: 0.5, '--k': '1px' },
      },
      createElement('text', { textAnchor: 'middle' }, 'A & <B>'),
    );
    expect(markup(el)).toBe(renderToStaticMarkup(el));
  });

  it('refuses handlers', () => {
    expect(() => markup(createElement('path', { onClick: () => {} }))).toThrow(/handlers/);
  });
});
