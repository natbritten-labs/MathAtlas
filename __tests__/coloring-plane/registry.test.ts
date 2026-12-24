import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import ids from '@/lib/generated-embeds/ids.json';
import { COLORING_THE_PLANE_PAGES as PAGES } from '@/lib/coloring-the-plane-config';
import { AS_OF, STATUS } from '@/lib/coloring-plane/status';
import { GREAT_PROBLEMS } from '@/lib/great-problems/data';
import { DEMOS } from './demos';

describe('the module', () => {
  it('mounts as many demos in each lesson as it advertises', () => {
    const mounted = (slug: string) => ids.filter((id) => id.startsWith(`coloring-the-plane--${slug}--`)).length;
    for (const p of PAGES) expect(mounted(p.slug), p.slug).toBe(p.demoCount);
    expect(PAGES.reduce((s, p) => s + p.demoCount, 0)).toBe(DEMOS.length);
  });

  it('has a page and a narration of 200 to 400 words for every lesson', () => {
    for (const { slug } of PAGES) {
      expect(existsSync(`app/coloring-the-plane/${slug}/page.tsx`), slug).toBe(true);
      const words = readFileSync(`narrations/coloring-the-plane/${slug}.txt`, 'utf8').trim().split(/\s+/).length;
      expect(words, slug).toBeGreaterThanOrEqual(200);
      expect(words, slug).toBeLessThanOrEqual(400);
    }
  });

  it('keeps the dates that will age in the status file and says so in one place', () => {
    const board = readFileSync('components/ColoringPlane/Status/StatusBoard.tsx', 'utf8');
    expect(board).toContain('AS_OF_TEXT');
    expect(board).not.toMatch(/\b20\d\d\b/);
    for (const s of STATUS) expect(s.checked <= AS_OF, s.id).toBe(true);
  });

  it('never states the 2026 claim without saying what it rests on', () => {
    const texts = PAGES.flatMap(({ slug }) => [`app/coloring-the-plane/${slug}/page.tsx`, `narrations/coloring-the-plane/${slug}.txt`]).concat('app/coloring-the-plane/page.tsx');
    for (const file of texts) {
      const text = readFileSync(file, 'utf8');
      if (/five (colors )?(are|is) not( enough)?/i.test(text) || /not five-colorable/i.test(text)) expect(text, file).toMatch(/not (yet |been |yet been )*refereed/);
    }
  });

  it('agrees with the page about great problems', () => {
    const entry = GREAT_PROBLEMS.find((p) => p.id === 'chromatic-number-of-the-plane');
    expect(entry?.read).toEqual({ moduleId: 'coloring-the-plane', slug: 'where-it-stands' });
  });
});
