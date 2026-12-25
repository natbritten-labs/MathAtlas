import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import ids from '@/lib/generated-embeds/ids.json';
import { MEASURE_THEORY_PAGES } from '@/lib/measure-theory-config';
import { MATH_MODULES } from '@/lib/modules';

const page = (slug: string) => readFileSync(`app/measure-theory/${slug}/page.tsx`, 'utf8');
const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(`${dir}/${f.name}`) : f.name.endsWith('.tsx') ? [`${dir}/${f.name}`] : []));

describe('the lessons', () => {
  it.each(MEASURE_THEORY_PAGES.map((p) => [p.slug, p.demoCount] as const))('%s mounts as many demos as it advertises', (slug, count) => {
    expect(ids.filter((id) => id.startsWith(`measure-theory--${slug}--`))).toHaveLength(count!);
    expect(page(slug).match(/demo=\{</g)).toHaveLength(count!);
  });

  it('links only to modules and lessons that exist', () => {
    const paths = new Set(MATH_MODULES.flatMap((m) => [`/${m.id}`, ...m.pages.map((p) => `/${m.id}/${p.slug}`)]));
    const slugs = new Set(MEASURE_THEORY_PAGES.map((p) => p.slug));
    for (const file of [...files('app/measure-theory'), ...files('components/MeasureTheory')]) {
      const text = readFileSync(file, 'utf8');
      for (const [, href] of text.matchAll(/href="(\/[^"#]*)/g)) expect(paths.has(href), `${file}: ${href}`).toBe(true);
      for (const [, slug] of text.matchAll(/<LessonLink slug="([^"]*)"/g)) expect(slugs.has(slug), `${file}: ${slug}`).toBe(true);
    }
  });

  it('keeps the addresses that lessons had before', () => {
    const slugs = MEASURE_THEORY_PAGES.map((p) => p.slug);
    for (const old of ['sigma-algebras', 'lebesgue-measure', 'cantor-set', 'non-measurable-sets', 'measurable-functions', 'lebesgue-integration', 'convergence-theorems', 'lp-spaces']) expect(slugs).toContain(old);
  });
});

describe('the narrations', () => {
  it.each(MEASURE_THEORY_PAGES.map((p) => p.slug))('%s runs to between 200 and 400 words, with no symbols left to pronounce', (slug) => {
    const text = readFileSync(`narrations/measure-theory/${slug}.txt`, 'utf8');
    const words = text.trim().split(/\s+/).length;
    expect(words).toBeGreaterThanOrEqual(200);
    expect(words).toBeLessThanOrEqual(400);
    expect(text).not.toMatch(/[=λσρβ²^_<>{}*0-9]/);
  });
});
