import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PARTIAL_DIFFERENTIAL_EQUATIONS_PAGES } from '@/lib/partial-differential-equations-config';

const page = (slug: string) => readFileSync(`app/partial-differential-equations/${slug}/page.tsx`, 'utf8');

describe('partial differential equations lessons', () => {
  it('has a page, a layout and a narration for every lesson and nothing else', () => {
    const slugs = PARTIAL_DIFFERENTIAL_EQUATIONS_PAGES.map((p) => p.slug).sort();
    const folders = readdirSync('app/partial-differential-equations', { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
    expect(folders).toEqual(slugs);
    expect(readdirSync('narrations/partial-differential-equations').sort()).toEqual(slugs.map((s) => `${s}.txt`));
    for (const s of slugs) expect(existsSync(`app/partial-differential-equations/${s}/layout.tsx`)).toBe(true);
  });
  it.each(PARTIAL_DIFFERENTIAL_EQUATIONS_PAGES)('$slug mounts the demos it advertises', ({ slug, demoCount }) => {
    const source = page(slug);
    expect((source.match(/demo=\{</g) ?? []).length).toBe(demoCount);
    expect((source.match(/<Drawer /g) ?? []).length).toBeLessThanOrEqual(3);
    expect(source).toMatch(/<(Formula|Fact)/);
  });
  it.each(PARTIAL_DIFFERENTIAL_EQUATIONS_PAGES)('$slug has a narration of the right length', ({ slug }) => {
    const words = readFileSync(`narrations/partial-differential-equations/${slug}.txt`, 'utf8').trim().split(/\s+/).length;
    expect(words).toBeGreaterThanOrEqual(200);
    expect(words).toBeLessThanOrEqual(400);
  });
  it.each(PARTIAL_DIFFERENTIAL_EQUATIONS_PAGES)('$slug links only to lessons that exist', ({ slug }) => {
    for (const [, to] of page(slug).matchAll(/href="\/partial-differential-equations\/([a-z-]+)"/g)) expect(PARTIAL_DIFFERENTIAL_EQUATIONS_PAGES.map((p) => p.slug)).toContain(to);
  });
});
