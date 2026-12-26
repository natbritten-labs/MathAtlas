import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import ids from '@/lib/generated-embeds/ids.json';
import { CELLULAR_AUTOMATA_PAGES as PAGES } from '@/lib/cellular-automata-config';
import { DEMOS } from './demos';

const read = (slug: string) => readFileSync(`app/cellular-automata/${slug}/page.tsx`, 'utf8');
const speak = (slug: string) => readFileSync(`narrations/cellular-automata/${slug}.txt`, 'utf8');

describe('the module', () => {
  it('mounts as many demos in each lesson as it advertises', () => {
    const mounted = (slug: string) => ids.filter((id) => id.startsWith(`cellular-automata--${slug}--`)).length;
    for (const p of PAGES) expect(mounted(p.slug), p.slug).toBe(p.demoCount);
    expect(PAGES.reduce((s, p) => s + p.demoCount, 0)).toBe(DEMOS.length);
  });

  it('has a page and a narration of 200 to 400 words for every lesson', () => {
    for (const { slug } of PAGES) {
      expect(existsSync(`app/cellular-automata/${slug}/layout.tsx`), slug).toBe(true);
      const words = speak(slug).trim().split(/\s+/).length;
      expect(words, slug).toBeGreaterThanOrEqual(200);
      expect(words, slug).toBeLessThanOrEqual(400);
    }
  });

  it('has at least one stated fact, and no more than three drawers, in every lesson', () => {
    for (const { slug } of PAGES) {
      expect(read(slug).match(/<Fact /g)?.length ?? 0, slug).toBeGreaterThan(0);
      expect(read(slug).match(/<Drawer /g)?.length ?? 0, slug).toBeLessThanOrEqual(3);
    }
  });

  it('implies no order between lessons, and quizzes nobody', () => {
    for (const { slug } of PAGES) for (const text of [read(slug), speak(slug)]) expect(text, slug).not.toMatch(/prerequisite|next lesson|previous lesson|later in this module|\bquiz|playground/i);
  });

  it('gives the ant its dated status and leaves rule 30 open', () => {
    expect(read('what-we-can-never-know')).toContain('Status on 25 December 2026: Claimed, with a Lean proof.');
    expect(speak('what-we-can-never-know')).toContain("That's a claim for now.");
    for (const text of [read('what-we-can-never-know'), speak('what-we-can-never-know')]) expect(text).not.toMatch(/re-checked independently/i);
    for (const text of [read('rule-30-and-randomness'), speak('rule-30-and-randomness')]) expect(text).not.toMatch(/(is|was|has been) proved (to be )?random/i);
  });
});
