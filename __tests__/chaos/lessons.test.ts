import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CHAOS_PAGES } from '@/lib/chaos-config';

const page = (slug: string) => readFileSync(`app/chaos/${slug}/page.tsx`, 'utf8');

describe('chaos lessons', () => {
  it('has a page, a layout and a narration for every lesson and nothing else', () => {
    const slugs = CHAOS_PAGES.map((p) => p.slug).sort();
    const folders = readdirSync('app/chaos', { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
    expect(folders).toEqual(slugs);
    expect(readdirSync('narrations/chaos').sort()).toEqual(slugs.map((s) => `${s}.txt`));
    for (const s of slugs) expect(existsSync(`app/chaos/${s}/layout.tsx`)).toBe(true);
  });
  it.each(CHAOS_PAGES)('$slug mounts the demos it advertises', ({ slug, demoCount }) => {
    const source = page(slug);
    expect((source.match(/demo=\{</g) ?? []).length).toBe(demoCount);
    expect((source.match(/<DeepDive /g) ?? []).length).toBeLessThanOrEqual(3);
    expect(source).toMatch(/<(Formula|TheoremProof)/);
  });
  it.each(CHAOS_PAGES)('$slug has a narration of the right length', ({ slug }) => {
    const words = readFileSync(`narrations/chaos/${slug}.txt`, 'utf8').trim().split(/\s+/).length;
    expect(words).toBeGreaterThanOrEqual(200);
    expect(words).toBeLessThanOrEqual(400);
  });
  it.each(CHAOS_PAGES)('$slug links only to lessons that exist', ({ slug }) => {
    for (const [, to] of page(slug).matchAll(/href="\/chaos\/([a-z-]+)"/g)) expect(CHAOS_PAGES.map((p) => p.slug)).toContain(to);
  });
});
