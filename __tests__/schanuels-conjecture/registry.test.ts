import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import ids from '@/lib/generated-embeds/ids.json';
import { SCHANUEL_PAGES as PAGES } from '@/lib/schanuels-conjecture-config';
import { CLAIMS, COVERED, effect, MAP, reach, standingIn, STOPS } from '@/lib/schanuel/status';
import { GREAT_PROBLEMS } from '@/lib/great-problems/data';
import { DEMOS } from './demos';

describe('the module', () => {
  it('mounts as many demos in each lesson as it advertises', () => {
    const mounted = (slug: string) => ids.filter((id) => id.startsWith(`schanuels-conjecture--${slug}--`)).length;
    for (const p of PAGES) expect(mounted(p.slug), p.slug).toBe(p.demoCount);
    expect(PAGES.reduce((s, p) => s + p.demoCount, 0)).toBe(DEMOS.length);
  });

  it('has a page and a narration of 200 to 400 words for every lesson', () => {
    for (const { slug } of PAGES) {
      expect(existsSync(`app/schanuels-conjecture/${slug}/page.tsx`), slug).toBe(true);
      const words = readFileSync(`narrations/schanuels-conjecture/${slug}.txt`, 'utf8').trim().split(/\s+/).length;
      expect(words, slug).toBeGreaterThanOrEqual(200);
      expect(words, slug).toBeLessThanOrEqual(400);
    }
  });

  it('never states the 2026 claim without saying what it rests on', () => {
    const texts = PAGES.flatMap(({ slug }) => [`app/schanuels-conjecture/${slug}/page.tsx`, `narrations/schanuels-conjecture/${slug}.txt`]).concat('app/schanuels-conjecture/page.tsx');
    for (const file of texts) {
      const text = readFileSync(file, 'utf8').replace(/\s+/g, ' ');
      if (/December (2026|twenty twenty six)|Lean proof|OpenAI/.test(text)) expect(text, file).toMatch(/not (yet |been |yet been )*refereed|referees haven’t|referees haven't/i);
      expect(text.replace(/\b(if|suppose|assuming)\b[^.]*/gi, ''), file).not.toMatch(/OpenAI (has )?(proved|solved)|Schanuel(’s conjecture)? is (now )?(proved|true|a theorem)\b/i);
    }
  });

  it('agrees with the page about great problems', () => {
    const entry = GREAT_PROBLEMS.find((p) => p.id === 'schanuel-conjecture');
    expect(entry?.read).toEqual({ moduleId: 'schanuels-conjecture', slug: 'where-it-stands' });
  });
});

describe('the status of the claims', () => {
  it('has a year for everything except what is open, and a stop for every year', () => {
    for (const c of CLAIMS) {
      expect(c.year === null, c.id).toBe(c.standing === 'open');
      if (c.year) expect(STOPS).toContain(c.year);
      expect(standingIn(c, 1870)).toBe('open');
      expect(standingIn(c, 2026)).toBe(c.standing);
    }
    expect([...STOPS].sort((a, b) => a - b)).toEqual(STOPS);
  });

  it('never calls anything from 2026 proved', () => {
    for (const c of CLAIMS) if (c.year === 2026) expect(['lean', 'deduced'], c.id).toContain(c.standing);
  });

  it('draws a map without circles or dead ends, where nothing accepted would give the conjecture', () => {
    const ids = MAP.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of MAP) {
      for (const g of s.gives) expect(ids, `${s.id} gives ${g}`).toContain(g);
      const down = reach(s.id);
      expect(down.has(s.id)).toBe(false);
      for (const id of down.keys()) {
        expect(reach(id).has(s.id), `${s.id} and ${id}`).toBe(false);
        expect(reach(id, true).has(s.id)).toBe(true);
        // An accepted statement cannot imply one that had no proof.
        if (s.proved) expect(MAP.find((m) => m.id === id)!.proved, `${s.id} gives ${id}`).toBe(true);
      }
    }
  });

  it('puts a row in doubt only where nothing else backs it', () => {
    for (const c of COVERED) {
      expect(effect(c, 'none')).toBe('stands');
      expect(effect(c, 'statement') === 'doubt').toBe(!c.matched);
      expect(effect(c, 'deduction') === 'doubt').toBe(!c.lean);
      if (c.matched) expect(c.lean).toBe(true);
      const claim = CLAIMS.find((x) => x.id === c.id)!;
      expect(claim.standing).toBe(c.lean ? 'lean' : 'deduced');
    }
  });
});
