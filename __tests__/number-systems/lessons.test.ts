import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { NUMBER_SYSTEMS_PAGES } from '@/lib/number-systems-config';

const page = (slug: string) => readFileSync(`app/number-systems/${slug}/page.tsx`, 'utf8');

describe('number systems lessons', () => {
  it('has a page, a layout and a narration for every lesson and nothing else', () => {
    const slugs = NUMBER_SYSTEMS_PAGES.map((p) => p.slug).sort();
    const folders = readdirSync('app/number-systems', { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
    expect(folders).toEqual(slugs);
    expect(readdirSync('narrations/number-systems').sort()).toEqual(slugs.map((s) => `${s}.txt`));
    for (const s of slugs) expect(existsSync(`app/number-systems/${s}/layout.tsx`)).toBe(true);
  });
  it.each(NUMBER_SYSTEMS_PAGES)('$slug mounts the demos it advertises', ({ slug, demoCount }) => {
    const source = page(slug);
    expect((source.match(/demo=\{</g) ?? []).length).toBe(demoCount);
    expect((source.match(/<Drawer /g) ?? []).length).toBeLessThanOrEqual(3);
    expect(source).toMatch(/<(Formula|Result)/);
  });
  it.each(NUMBER_SYSTEMS_PAGES)('$slug has a narration of the right length', ({ slug }) => {
    const words = readFileSync(`narrations/number-systems/${slug}.txt`, 'utf8').trim().split(/\s+/).length;
    expect(words).toBeGreaterThanOrEqual(200);
    expect(words).toBeLessThanOrEqual(400);
  });
  it.each(NUMBER_SYSTEMS_PAGES)('$slug links only to lessons that exist', ({ slug }) => {
    for (const [, to] of page(slug).matchAll(/href="\/number-systems\/([a-z-]+)"/g)) expect(NUMBER_SYSTEMS_PAGES.map((p) => p.slug)).toContain(to);
  });
});
