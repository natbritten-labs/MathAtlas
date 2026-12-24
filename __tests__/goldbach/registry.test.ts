import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import ids from '@/lib/generated-embeds/ids.json';
import { GOLDBACH_CONJECTURE_PAGES as PAGES } from '@/lib/goldbach-conjecture-config';
import { DEMOS } from './demos';

describe('the module', () => {
  it('mounts as many demos in each lesson as it advertises', () => {
    const mounted = (slug: string) => ids.filter((id) => id.startsWith(`goldbach-conjecture--${slug}--`)).length;
    for (const p of PAGES) expect(mounted(p.slug), p.slug).toBe(p.demoCount);
    expect(PAGES.reduce((s, p) => s + p.demoCount, 0)).toBe(DEMOS.length);
  });

  it('has a page and a narration of 200 to 400 words for every lesson', () => {
    for (const { slug } of PAGES) {
      expect(existsSync(`app/goldbach-conjecture/${slug}/page.tsx`), slug).toBe(true);
      const words = readFileSync(`narrations/goldbach-conjecture/${slug}.txt`, 'utf8').trim().split(/\s+/).length;
      expect(words, slug).toBeGreaterThanOrEqual(200);
      expect(words, slug).toBeLessThanOrEqual(400);
    }
  });

  it('keeps the dates that will age in the status file and says so in one place', () => {
    const board = readFileSync('components/Goldbach/Status/StatusBoard.tsx', 'utf8');
    expect(board).toContain('AS_OF_TEXT');
    expect(board).not.toMatch(/\b20\d\d\b/);
  });
});
