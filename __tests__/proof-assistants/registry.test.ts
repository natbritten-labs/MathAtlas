import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import ids from '@/lib/generated-embeds/ids.json';
import { GREAT_PROBLEMS } from '@/lib/great-problems/data';
import { AS_OF, LARGE_PROOFS } from '@/lib/proof-assistants/facts';
import { loadLibrary } from '@/lib/proof-assistants/mathlib';
import { PROOF_ASSISTANTS_PAGES as PAGES } from '@/lib/proof-assistants-config';
import { DEMOS } from './demos';

const read = (slug: string) => readFileSync(`app/proof-assistants/${slug}/page.tsx`, 'utf8');
const speak = (slug: string) => readFileSync(`narrations/proof-assistants/${slug}.txt`, 'utf8');

describe('the module', () => {
  it('mounts as many demos in each lesson as it advertises', () => {
    const mounted = (slug: string) => ids.filter((id) => id.startsWith(`proof-assistants--${slug}--`)).length;
    for (const p of PAGES) expect(mounted(p.slug), p.slug).toBe(p.demoCount);
    expect(PAGES.reduce((s, p) => s + p.demoCount, 0)).toBe(DEMOS.length);
  });

  it('has a page and a narration of 200 to 400 words for every lesson', () => {
    for (const { slug } of PAGES) {
      expect(existsSync(`app/proof-assistants/${slug}/layout.tsx`), slug).toBe(true);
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

  it('says how large Mathlib is only as the data has it', async () => {
    const { names } = await loadLibrary();
    const size = names.length.toLocaleString('en-US');
    for (const file of ['lib/proof-assistants-config.ts', 'app/proof-assistants/the-library/page.tsx']) expect(readFileSync(file, 'utf8')).toContain(size);
  });

  it('never calls a result of 2026 proved', () => {
    // Fermat was proved in 1995, and the Riemann hypothesis follows the site's page about great problems.
    for (const { slug } of PAGES) for (const text of [read(slug), speak(slug)]) expect(text, slug).not.toMatch(/Schanuel[^.]{0,60}(is|was|has been) (now )?(proved|settled|solved)/i);
    expect(GREAT_PROBLEMS.find((p) => p.id === 'schanuel-conjecture')?.status).not.toBe('proved');
    expect(LARGE_PROOFS.every((p) => p.source.url.startsWith('https://'))).toBe(true);
    expect(AS_OF).toBe('25 December 2026');
  });
});
