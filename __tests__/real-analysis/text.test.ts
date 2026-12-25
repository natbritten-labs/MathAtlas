import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import nextConfig from '@/next.config.mjs';
import ids from '@/lib/generated-embeds/ids.json';
import { MATH_MODULES } from '@/lib/modules';
import { REAL_ANALYSIS_PAGES } from '@/lib/real-analysis-config';

const page = (slug: string) => readFileSync(`app/real-analysis/${slug}/page.tsx`, 'utf8');
const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(`${dir}/${f.name}`) : f.name.endsWith('.tsx') ? [`${dir}/${f.name}`] : []));

/** Demos that had an address before the module was rebuilt. */
const OLD_DEMOS: Record<string, string[]> = {
  continuity: ['epsilon-delta-demo', 'discontinuity-gallery', 'intermediate-value-theorem', 'uniform-continuity-demo', 'extreme-value-theorem'],
  differentiation: ['derivative-definition', 'mean-value-theorem', 'rolles-theorem', 'differentiability-continuity', 'taylor-polynomials'],
  foundations: ['dedekind-cuts-demo', 'completeness-axiom-demo', 'archimedean-property-demo', 'density-demo', 'nested-intervals-demo'],
  'function-sequences': ['pointwise-convergence-demo', 'uniform-convergence-demo', 'limit-preservation-demo', 'weierstrass-m-test-demo', 'interchange-limits-demo'],
  integration: ['riemann-sums-demo', 'upper-lower-sums', 'integrability-conditions', 'fundamental-theorem-demo', 'improper-integrals'],
  sequences: ['epsilon-n-definition', 'convergent-sequence-explorer', 'divergent-sequence-gallery', 'bounded-monotone-demo', 'bolzano-weierstrass-demo'],
  series: ['partial-sums-visualizer', 'geometric-series-explorer', 'convergence-test-lab', 'harmonic-vs-p-series', 'conditional-convergence-demo'],
};

describe('the lessons', () => {
  it.each(REAL_ANALYSIS_PAGES.map((p) => [p.slug, p.demoCount] as const))('%s mounts as many demos as it advertises', (slug, count) => {
    expect(ids.filter((id) => id.startsWith(`real-analysis--${slug}--`))).toHaveLength(count!);
    expect(page(slug).match(/demo=\{</g)).toHaveLength(count!);
  });

  it('links only to modules and lessons that exist', () => {
    const paths = new Set(MATH_MODULES.flatMap((m) => [`/${m.id}`, ...m.pages.map((p) => `/${m.id}/${p.slug}`)]));
    const slugs = new Set(REAL_ANALYSIS_PAGES.map((p) => p.slug));
    for (const file of [...files('app/real-analysis'), ...files('components/RealAnalysis')]) {
      const text = readFileSync(file, 'utf8');
      for (const [, href] of text.matchAll(/href="(\/[^"#]*)/g)) expect(paths.has(href), `${file}: ${href}`).toBe(true);
      for (const [, slug] of text.matchAll(/<LessonLink slug="([^"]*)"/g)) expect(slugs.has(slug), `${file}: ${slug}`).toBe(true);
    }
  });

  it('keeps the addresses that lessons and demos had before', async () => {
    const slugs = REAL_ANALYSIS_PAGES.map((p) => p.slug);
    const moved = new Map((await nextConfig.redirects!()).map((r) => [r.source, r.destination]));
    const alive = new Set<string>(ids);
    for (const [slug, demos] of Object.entries(OLD_DEMOS)) {
      expect(slugs).toContain(slug);
      for (const demo of demos) {
        const id = `real-analysis--${slug}--${demo}`;
        const target = moved.get(`/embed/${id}`)?.replace('/embed/', '') ?? id;
        expect(alive.has(target), `${id} leads to ${target}`).toBe(true);
        // a redirect would hide a demo that still exists
        if (moved.has(`/embed/${id}`)) expect(alive.has(id), id).toBe(false);
      }
    }
  });

  it('keeps to the house style', () => {
    for (const file of [...files('app/real-analysis'), ...files('components/RealAnalysis')]) {
      const text = readFileSync(file, 'utf8');
      // comments may use them
      expect(text.replace(/\/\*[^]*?\*\/|\/\/ .*/g, ''), file).not.toMatch(/[₀-₉ₙ⁴-⁹⁰ⁿ]/);
      expect(text, file).not.toMatch(/\b(next lesson|previous lesson|as we saw|prerequisite|later in this module|on the left|on the right)\b/i);
    }
  });
});

describe('the narrations', () => {
  it.each(REAL_ANALYSIS_PAGES.map((p) => p.slug))('%s runs to between 200 and 400 words, with no symbols left to pronounce', (slug) => {
    const text = readFileSync(`narrations/real-analysis/${slug}.txt`, 'utf8');
    const words = text.trim().split(/\s+/).length;
    expect(words).toBeGreaterThanOrEqual(200);
    expect(words).toBeLessThanOrEqual(400);
    expect(text).not.toMatch(/[=λσρβεδ²^_<>{}*0-9]/);
    expect(text).not.toMatch(/\b(on the|to the) (left|right)\b/);
  });
});
