import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { RELATIVITY_PAGES } from '@/lib/relativity-config';

const page = (slug: string) => readFileSync(`app/relativity/${slug}/page.tsx`, 'utf8');

describe('relativity lessons', () => {
  it('has a page, a layout and a narration for every lesson and nothing else', () => {
    const slugs = RELATIVITY_PAGES.map((p) => p.slug).sort();
    const folders = readdirSync('app/relativity', { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
    expect(folders).toEqual(slugs);
    expect(readdirSync('narrations/relativity').sort()).toEqual(slugs.map((s) => `${s}.txt`));
    for (const s of slugs) expect(existsSync(`app/relativity/${s}/layout.tsx`)).toBe(true);
  });
  it.each(RELATIVITY_PAGES)('$slug mounts the demos it advertises', ({ slug, demoCount }) => {
    const source = page(slug);
    expect((source.match(/demo=\{</g) ?? []).length).toBe(demoCount);
    expect((source.match(/<DeepDive /g) ?? []).length).toBeLessThanOrEqual(3);
    expect(source).toMatch(/<(Formula|TheoremProof)/);
  });
  it.each(RELATIVITY_PAGES)('$slug has a narration of the right length', ({ slug }) => {
    const words = readFileSync(`narrations/relativity/${slug}.txt`, 'utf8').trim().split(/\s+/).length;
    expect(words).toBeGreaterThanOrEqual(200);
    expect(words).toBeLessThanOrEqual(400);
  });
  it.each(RELATIVITY_PAGES)('$slug links only to lessons that exist', ({ slug }) => {
    for (const [, to] of page(slug).matchAll(/href="\/relativity\/([a-z-]+)"/g)) expect(RELATIVITY_PAGES.map((p) => p.slug)).toContain(to);
  });
});
