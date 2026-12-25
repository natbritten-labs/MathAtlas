import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import ids from '@/lib/generated-embeds/ids.json';
import { FAST_MULTIPLICATION_PAGES } from '@/lib/fast-multiplication-config';
import { DEMOS } from './demos';

const PAGES = FAST_MULTIPLICATION_PAGES;

describe('the module', () => {
  it('mounts as many demos in each lesson as it advertises', () => {
    const mounted = (slug: string) => ids.filter((id) => id.startsWith(`fast-multiplication--${slug}--`)).length;
    for (const p of PAGES) if (existsSync(`app/fast-multiplication/${p.slug}/page.tsx`)) expect(mounted(p.slug), p.slug).toBe(p.demoCount);
  });

  it('has every lesson, each with a narration of 200 to 400 words, and no demo left unused', () => {
    for (const { slug } of PAGES) {
      expect(existsSync(`app/fast-multiplication/${slug}/page.tsx`), slug).toBe(true);
      const words = readFileSync(`narrations/fast-multiplication/${slug}.txt`, 'utf8').trim().split(/\s+/).length;
      expect(words, slug).toBeGreaterThanOrEqual(200);
      expect(words, slug).toBeLessThanOrEqual(400);
    }
    expect(PAGES.reduce((s, p) => s + p.demoCount, 0)).toBe(DEMOS.length);
  });
});
