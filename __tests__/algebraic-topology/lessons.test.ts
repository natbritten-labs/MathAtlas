import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import nextConfig from '@/next.config.mjs';
import { ALGEBRAIC_TOPOLOGY_PAGES } from '@/lib/algebraic-topology-config';

const page = (slug: string) => readFileSync(`app/algebraic-topology/${slug}/page.tsx`, 'utf8');

describe('algebraic topology lessons', () => {
  it('has a page, a layout and a narration for every lesson and nothing else', () => {
    const slugs = ALGEBRAIC_TOPOLOGY_PAGES.map((p) => p.slug).sort();
    const folders = readdirSync('app/algebraic-topology', { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
    expect(folders).toEqual(slugs);
    expect(readdirSync('narrations/algebraic-topology').sort()).toEqual(slugs.map((s) => `${s}.txt`));
    for (const s of slugs) expect(existsSync(`app/algebraic-topology/${s}/layout.tsx`)).toBe(true);
  });
  it.each(ALGEBRAIC_TOPOLOGY_PAGES)('$slug mounts the demos it advertises', ({ slug, demoCount }) => {
    const source = page(slug);
    expect((source.match(/demo=\{</g) ?? []).length).toBe(demoCount);
    expect((source.match(/<DeepDive /g) ?? []).length).toBeLessThanOrEqual(3);
    expect(source).toMatch(/<(Formula|TheoremProof)/);
  });
  it.each(ALGEBRAIC_TOPOLOGY_PAGES)('$slug has a narration of the right length', ({ slug }) => {
    const words = readFileSync(`narrations/algebraic-topology/${slug}.txt`, 'utf8').trim().split(/\s+/).length;
    expect(words).toBeGreaterThanOrEqual(200);
    expect(words).toBeLessThanOrEqual(400);
  });
  it.each(ALGEBRAIC_TOPOLOGY_PAGES)('$slug links only to lessons that exist', ({ slug }) => {
    for (const [, to] of page(slug).matchAll(/href="\/algebraic-topology\/([a-z-]+)"/g)) expect(ALGEBRAIC_TOPOLOGY_PAGES.map((p) => p.slug)).toContain(to);
  });
  it('sends every replaced embed to a demo that is mounted', async () => {
    const all = await nextConfig.redirects!();
    const ours = all.filter((r) => r.source.startsWith('/embed/algebraic-topology--'));
    expect(ours.length).toBe(21);
    for (const { destination } of ours) {
      const [, slug, name] = destination.split('--');
      const component = name.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join('');
      expect(page(slug), destination).toContain(`demo={<${component} `);
    }
  });
});
