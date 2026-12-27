import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { identify } from '@/scripts/lesson-demos.cjs';
import { GALOIS_THEORY_PAGES } from '@/lib/galois-theory-config';

const page = (slug: string) => readFileSync(`app/galois-theory/${slug}/page.tsx`, 'utf8');

describe('Galois theory lessons', () => {
  it('has a page, a layout and a narration for every lesson and nothing else', () => {
    const slugs = GALOIS_THEORY_PAGES.map((p) => p.slug).sort();
    const folders = readdirSync('app/galois-theory', { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
    expect(folders).toEqual(slugs);
    expect(readdirSync('narrations/galois-theory').sort()).toEqual(slugs.map((s) => `${s}.txt`));
    for (const s of slugs) expect(existsSync(`app/galois-theory/${s}/layout.tsx`)).toBe(true);
  });
  it.each(GALOIS_THEORY_PAGES)('$slug mounts the demos it advertises', ({ slug, demoCount }) => {
    const source = page(slug);
    expect((source.match(/demo=\{</g) ?? []).length).toBe(demoCount);
    expect((source.match(/<Drawer /g) ?? []).length).toBeLessThanOrEqual(3);
    expect(source).toMatch(/<(Formula|Result)/);
  });
  it.each(GALOIS_THEORY_PAGES)('$slug has a narration of the right length', ({ slug }) => {
    const words = readFileSync(`narrations/galois-theory/${slug}.txt`, 'utf8').trim().split(/\s+/).length;
    expect(words).toBeGreaterThanOrEqual(200);
    expect(words).toBeLessThanOrEqual(400);
  });
  it.each(GALOIS_THEORY_PAGES)('$slug links only to lessons that exist', ({ slug }) => {
    for (const [, to] of page(slug).matchAll(/href="\/galois-theory\/([a-z-]+)"/g)) expect(GALOIS_THEORY_PAGES.map((p) => p.slug)).toContain(to);
    for (const [, to] of page(slug).matchAll(/<ModuleLink href="\/([^"]+)"/g)) expect(existsSync(`app/${to}/page.tsx`), to).toBe(true);
  });
  it('sends every old embedded demo to one that exists', () => {
    const config = readFileSync('next.config.mjs', 'utf8');
    const block = config.slice(config.indexOf('// Galois Theory demos'), config.indexOf('/embed/galois-theory--${from}'));
    const pairs = [...block.matchAll(/\['([a-z0-9-]+)', '([a-z0-9-]+)--([a-z0-9-]+)'\]/g)];
    expect(pairs).toHaveLength(24);
    for (const [, , slug, demo] of pairs) {
      const mounted = (identify(`app/galois-theory/${slug}/page.tsx`, page(slug)) as { slug: string }[]).map((d) => d.slug);
      expect(mounted).toContain(demo);
    }
  });
});
