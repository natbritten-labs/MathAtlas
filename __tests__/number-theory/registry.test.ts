import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import ids from '@/lib/generated-embeds/ids.json';
import { NUMBER_THEORY_PAGES } from '@/lib/number-theory-config';
import { demoCount, getModule } from '@/lib/modules';
import { DEMOS } from './demos';

const PAGES = NUMBER_THEORY_PAGES;

describe('the module', () => {
  it('mounts as many demos in each lesson as it advertises', () => {
    const mounted = (slug: string) => ids.filter((id) => id.startsWith(`number-theory--${slug}--`)).length;
    for (const p of PAGES) expect(mounted(p.slug), p.slug).toBe(p.demoCount);
    expect(demoCount(getModule('number-theory'))).toBe(DEMOS.length);
  });

  it('has a page and a narration of 200 to 400 words for every lesson', () => {
    for (const { slug } of PAGES) {
      expect(existsSync(`app/number-theory/${slug}/page.tsx`), slug).toBe(true);
      const words = readFileSync(`narrations/number-theory/${slug}.txt`, 'utf8').trim().split(/\s+/).length;
      expect(words, slug).toBeGreaterThanOrEqual(200);
      expect(words, slug).toBeLessThanOrEqual(400);
    }
  });

  it('keeps every address the module had before', () => {
    const slugs = PAGES.map((p) => p.slug);
    for (const old of ['divisibility', 'euclidean', 'modular-arithmetic', 'multiplicative', 'prime-distribution', 'zeta-function', 'quadratic-residues', 'continued-fractions']) expect(slugs).toContain(old);
  });
});
