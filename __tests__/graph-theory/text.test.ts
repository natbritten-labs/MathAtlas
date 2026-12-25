import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import config from '@/next.config.mjs';
import ids from '@/lib/generated-embeds/ids.json';
import { GRAPH_THEORY_PAGES } from '@/lib/graph-theory-config';
import { MATH_MODULES } from '@/lib/modules';

const page = (slug: string) => readFileSync(`app/graph-theory/${slug}/page.tsx`, 'utf8');
const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(`${dir}/${f.name}`) : f.name.endsWith('.tsx') ? [`${dir}/${f.name}`] : []));

describe('the lessons', () => {
  it.each(GRAPH_THEORY_PAGES.map((p) => [p.slug, p.demoCount] as const))('%s mounts as many demos as it advertises', (slug, count) => {
    expect(ids.filter((id) => id.startsWith(`graph-theory--${slug}--`))).toHaveLength(count!);
    expect(page(slug).match(/demo=\{</g)).toHaveLength(count!);
  });

  it('links only to modules and lessons that exist', () => {
    const paths = new Set(MATH_MODULES.flatMap((m) => [`/${m.id}`, ...m.pages.map((p) => `/${m.id}/${p.slug}`)]));
    const slugs = new Set(GRAPH_THEORY_PAGES.map((p) => p.slug));
    for (const file of [...files('app/graph-theory'), ...files('components/GraphTheory')]) {
      const text = readFileSync(file, 'utf8');
      for (const [, href] of text.matchAll(/href="(\/[^"#]*)/g)) expect(paths.has(href), `${file}: ${href}`).toBe(true);
      for (const [, slug] of text.matchAll(/<LessonLink slug="([^"]*)"/g)) expect(slugs.has(slug), `${file}: ${slug}`).toBe(true);
    }
  });

  it('sends embedded demos that were replaced to demos that exist', async () => {
    const all = (await config.redirects!()).filter((r) => r.source.startsWith('/embed/graph-theory--'));
    expect(all.length).toBeGreaterThan(15);
    for (const { source, destination } of all) {
      expect(ids).not.toContain(source.replace('/embed/', ''));
      expect(ids).toContain(destination.replace('/embed/', ''));
    }
  });

  it('keeps the addresses that lessons had before', () => {
    const slugs = GRAPH_THEORY_PAGES.map((p) => p.slug);
    for (const old of ['foundations', 'properties', 'trees', 'paths-cycles', 'coloring', 'planar', 'flow', 'spectral', 'random-networks']) expect(slugs).toContain(old);
  });
});

describe('the narrations', () => {
  it.each(GRAPH_THEORY_PAGES.map((p) => p.slug))('%s runs to between 200 and 400 words, with no symbols left to pronounce', (slug) => {
    const text = readFileSync(`narrations/graph-theory/${slug}.txt`, 'utf8');
    const words = text.trim().split(/\s+/).length;
    expect(words).toBeGreaterThanOrEqual(200);
    expect(words).toBeLessThanOrEqual(400);
    expect(text).not.toMatch(/[=λσρβ²^_<>{}*0-9]/);
  });
});
