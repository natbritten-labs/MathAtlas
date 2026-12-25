import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import ids from '@/lib/generated-embeds/ids.json';
import { COMBINATORICS_PAGES as PAGES } from '@/lib/combinatorics-config';
import nextConfig from '@/next.config.mjs';
import { DEMOS } from './demos';

const EMBED = '/embed/combinatorics--';

describe('the module', () => {
  it('mounts as many demos in each lesson as it advertises', () => {
    const mounted = (slug: string) => ids.filter((id) => id.startsWith(`combinatorics--${slug}--`)).length;
    for (const p of PAGES) expect(mounted(p.slug), p.slug).toBe(p.demoCount);
    expect(PAGES.reduce((s, p) => s + p.demoCount, 0)).toBe(DEMOS.length);
  });

  it('has a page and a narration of 200 to 400 words for every lesson', () => {
    for (const { slug } of PAGES) {
      expect(existsSync(`app/combinatorics/${slug}/page.tsx`), slug).toBe(true);
      const words = readFileSync(`narrations/combinatorics/${slug}.txt`, 'utf8').trim().split(/\s+/).length;
      expect(words, slug).toBeGreaterThanOrEqual(200);
      expect(words, slug).toBeLessThanOrEqual(400);
    }
  });

  it('sends every retired embed to a demo that exists', async () => {
    const redirects = await nextConfig.redirects!();
    const ours = redirects.filter((r) => r.source.startsWith(EMBED));
    expect(ours.length).toBe(15);
    for (const r of ours) {
      expect(ids, r.source).not.toContain(r.source.slice('/embed/'.length));
      expect(ids, r.destination).toContain(r.destination.slice('/embed/'.length));
    }
  });
});
