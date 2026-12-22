import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { RelatedLessons } from '@/components/shared/RelatedLessons';
import { lessonLayout } from '@/lib/module-layout';
import { MATH_MODULES } from '@/lib/modules';
import { relatedLessons } from '@/lib/related-lessons';

afterEach(() => vi.unstubAllEnvs());

it('renders crawlable cross-module links in both directions and respects flags', () => {
  const render = () => renderToStaticMarkup(
    lessonLayout('quantum-field-theory', 'the-renormalisation-group')({ children: <RelatedLessons /> }),
  );
  expect(render()).toContain('href="/thermodynamics/the-ising-model"');
  expect(relatedLessons('thermodynamics', 'the-ising-model')).toContainEqual(
    expect.objectContaining({ href: '/quantum-field-theory/the-renormalisation-group' }),
  );
  vi.stubEnv('NEXT_PUBLIC_THERMODYNAMICS_ENABLED', 'false');
  expect(render()).not.toContain('Related lessons');
});

it('matches specific titles across the atlas graph but ignores generic headings', () => {
  expect(relatedLessons('linear-algebra', 'least-squares')).toContainEqual(
    expect.objectContaining({ href: '/machine-learning/linear-regression' }),
  );
  expect(relatedLessons('galois-theory', 'fundamental-theorem').map(l => l.href))
    .not.toContain('/number-theory/divisibility');
});

it('only suggests distinct registered lessons in other modules', () => {
  const paths = new Set(MATH_MODULES.flatMap(m => m.pages.map(p => `/${m.id}/${p.slug}`)));
  for (const m of MATH_MODULES) {
    for (const p of m.pages) {
      const links = relatedLessons(m.id, p.slug);
      expect(links.length).toBeLessThanOrEqual(2);
      expect(new Set(links.map(l => l.href)).size).toBe(links.length);
      for (const link of links) {
        expect(paths.has(link.href)).toBe(true);
        expect(link.href.startsWith(`/${m.id}/`)).toBe(false);
      }
    }
  }
});
