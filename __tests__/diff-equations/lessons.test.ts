import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DIFF_EQUATIONS_PAGES } from '@/lib/diff-equations-config';

const page = (slug: string) => readFileSync(`app/diff-equations/${slug}/page.tsx`, 'utf8');

describe('differential equations lessons', () => {
  it('has a page, a layout and a narration for every lesson and nothing else', () => {
    const slugs = DIFF_EQUATIONS_PAGES.map((p) => p.slug).sort();
    const folders = readdirSync('app/diff-equations', { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
    expect(folders).toEqual(slugs);
    expect(readdirSync('narrations/diff-equations').sort()).toEqual(slugs.map((s) => `${s}.txt`));
    for (const s of slugs) expect(existsSync(`app/diff-equations/${s}/layout.tsx`)).toBe(true);
  });
  it.each(DIFF_EQUATIONS_PAGES)('$slug mounts the demos it advertises', ({ slug, demoCount }) => {
    const source = page(slug);
    expect((source.match(/demo=\{</g) ?? []).length).toBe(demoCount);
    expect((source.match(/<Drawer /g) ?? []).length).toBeLessThanOrEqual(3);
    expect(source).toMatch(/<(Formula|Fact)/);
  });
  it.each(DIFF_EQUATIONS_PAGES)('$slug has a narration of the right length', ({ slug }) => {
    const words = readFileSync(`narrations/diff-equations/${slug}.txt`, 'utf8').trim().split(/\s+/).length;
    expect(words).toBeGreaterThanOrEqual(200);
    expect(words).toBeLessThanOrEqual(400);
  });
  it.each(DIFF_EQUATIONS_PAGES)('$slug links only to lessons that exist', ({ slug }) => {
    for (const [, to] of page(slug).matchAll(/href="\/diff-equations\/([a-z-]+)"/g)) expect(DIFF_EQUATIONS_PAGES.map((p) => p.slug)).toContain(to);
  });
});
