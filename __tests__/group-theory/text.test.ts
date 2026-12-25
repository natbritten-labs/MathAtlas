import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import ids from '@/lib/generated-embeds/ids.json';
import { GROUP_THEORY_PAGES } from '@/lib/group-theory-config';
import { MATH_MODULES } from '@/lib/modules';

const page = (slug: string) => readFileSync(`app/group-theory/${slug}/page.tsx`, 'utf8');
const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(`${dir}/${f.name}`) : f.name.endsWith('.tsx') ? [`${dir}/${f.name}`] : []));
const sources = [...files('app/group-theory'), ...files('components/GroupTheory')].map((file) => [file, readFileSync(file, 'utf8')] as const);

/** The lessons and demos that had public addresses before the module was rebuilt. */
const BEFORE: Record<string, string[]> = {
  'symmetry-and-shape': ['symmetry-explorer', 'dihedral-generator', 'symmetry-composition'],
  'what-makes-a-group': ['closure-visualizer', 'identity-inverse-finder', 'associativity-checker'],
  'cayley-diagrams': ['cayley-diagram-builder', 'cayley-diagram-explorer', 'path-tracer'],
  'multiplication-tables': ['cayley-table-builder', 'table-coloring', 'abelian-comparison'],
  'remarkable-tables': ['quaternion-table', 'order-8-gallery', 'larger-groups-showcase'],
  'subgroups-and-cosets': ['subgroup-highlighter', 'coset-painter', 'lagrange-visual'],
  'products-and-quotients': ['direct-product-builder', 'normal-vs-non-normal', 'quotient-collapse'],
  'homomorphisms': ['homomorphism-mapper', 'kernel-visualizer', 'isomorphism-detector'],
  'the-group-zoo': ['group-family-gallery', 'small-groups-atlas', 'group-properties-calculator'],
  'sylow-theorems': ['sylow-subgroup-finder', 'sylow-counting-verifier', 'conjugacy-animator'],
};

describe('the lessons', () => {
  it.each(GROUP_THEORY_PAGES.map((p) => [p.slug, p.demoCount] as const))('%s mounts as many demos as it advertises', (slug, count) => {
    expect(ids.filter((id) => id.startsWith(`group-theory--${slug}--`))).toHaveLength(count!);
    expect(page(slug).match(/demo=\{</g)).toHaveLength(count!);
  });

  it('links only to modules and lessons that exist', () => {
    const paths = new Set(MATH_MODULES.flatMap((m) => [`/${m.id}`, ...m.pages.map((p) => `/${m.id}/${p.slug}`)]));
    const slugs = new Set(GROUP_THEORY_PAGES.map((p) => p.slug));
    for (const [file, text] of sources) {
      for (const [, href] of text.matchAll(/href="(\/[^"#]*)/g)) expect(paths.has(href), `${file}: ${href}`).toBe(true);
      for (const [, slug] of text.matchAll(/<LessonLink slug="([^"]*)"/g)) expect(slugs.has(slug), `${file}: ${slug}`).toBe(true);
    }
  });

  it('keeps the addresses that lessons and embedded demos had before', () => {
    const slugs = GROUP_THEORY_PAGES.map((p) => p.slug);
    for (const [slug, demos] of Object.entries(BEFORE)) {
      expect(slugs).toContain(slug);
      for (const demo of demos) expect(ids).toContain(`group-theory--${slug}--${demo}`);
    }
  });

  it('never asks for the lessons to be read in order', () => {
    for (const [file, text] of sources) expect(text, file).not.toMatch(/next lesson|previous lesson|earlier lesson|as we saw|prerequisite|later in this module/i);
  });
});

describe('the narrations', () => {
  it.each(GROUP_THEORY_PAGES.map((p) => p.slug))('%s runs to between 200 and 400 words, with no symbols left to pronounce', (slug) => {
    const text = readFileSync(`narrations/group-theory/${slug}.txt`, 'utf8');
    const words = text.trim().split(/\s+/).length;
    expect(words).toBeGreaterThanOrEqual(200);
    expect(words).toBeLessThanOrEqual(400);
    expect(text).not.toMatch(/[=λσρβ²^_<>{}*0-9]/);
  });
});
