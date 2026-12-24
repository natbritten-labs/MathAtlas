import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import ids from '@/lib/generated-embeds/ids.json';
import { ERROR_CORRECTING_CODES_PAGES } from '@/lib/error-correcting-codes-config';
import { DEMOS } from './demos';

const PAGES = ERROR_CORRECTING_CODES_PAGES;

describe('the module', () => {
  it('mounts as many demos in each lesson as it advertises', () => {
    const mounted = (slug: string) => ids.filter((id) => id.startsWith(`error-correcting-codes--${slug}--`)).length;
    for (const p of PAGES) expect(mounted(p.slug), p.slug).toBe(p.demoCount);
    expect(PAGES.reduce((s, p) => s + p.demoCount, 0)).toBe(DEMOS.length);
  });

  it('has a page and a narration of 200 to 400 words for every lesson', () => {
    for (const { slug } of PAGES) {
      expect(existsSync(`app/error-correcting-codes/${slug}/page.tsx`), slug).toBe(true);
      const words = readFileSync(`narrations/error-correcting-codes/${slug}.txt`, 'utf8').trim().split(/\s+/).length;
      expect(words, slug).toBeGreaterThanOrEqual(200);
      expect(words, slug).toBeLessThanOrEqual(400);
    }
  });
});
