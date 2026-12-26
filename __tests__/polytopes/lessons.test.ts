import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CONVEXITY_AND_POLYTOPES_PAGES } from '@/lib/convexity-and-polytopes-config';

const page = (slug: string) => readFileSync(`app/convexity-and-polytopes/${slug}/page.tsx`, 'utf8');

describe('convexity and polytopes lessons', () => {
  it('has a page, a layout and a narration for every lesson and nothing else', () => {
    const slugs = CONVEXITY_AND_POLYTOPES_PAGES.map((p) => p.slug).sort();
    const folders = readdirSync('app/convexity-and-polytopes', { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
    expect(folders).toEqual(slugs);
    expect(readdirSync('narrations/convexity-and-polytopes').sort()).toEqual(slugs.map((s) => `${s}.txt`));
    for (const s of slugs) expect(existsSync(`app/convexity-and-polytopes/${s}/layout.tsx`)).toBe(true);
  });
  it.each(CONVEXITY_AND_POLYTOPES_PAGES)('$slug mounts the demos it advertises', ({ slug, demoCount }) => {
    const source = page(slug);
    expect((source.match(/demo=\{</g) ?? []).length).toBe(demoCount);
    expect((source.match(/<DeepDive /g) ?? []).length).toBeLessThanOrEqual(3);
    expect(source).toMatch(/<(Formula|TheoremProof)/);
  });
  it.each(CONVEXITY_AND_POLYTOPES_PAGES)('$slug has a narration of the right length', ({ slug }) => {
    const words = readFileSync(`narrations/convexity-and-polytopes/${slug}.txt`, 'utf8').trim().split(/\s+/).length;
    expect(words).toBeGreaterThanOrEqual(200);
    expect(words).toBeLessThanOrEqual(400);
  });
  it.each(CONVEXITY_AND_POLYTOPES_PAGES)('$slug links only to lessons that exist', ({ slug }) => {
    for (const [, to] of page(slug).matchAll(/href="\/convexity-and-polytopes\/([a-z-]+)"/g)) expect(CONVEXITY_AND_POLYTOPES_PAGES.map((p) => p.slug)).toContain(to);
  });
});
