import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import ids from '@/lib/generated-embeds/ids.json';
import { ALGEBRAIC_GEOMETRY_PAGES as PAGES } from '@/lib/algebraic-geometry-config';
import { ATLAS_EDGES } from '@/lib/atlas-graph';
import { DEMOS } from './demos';

const page = (slug: string) => readFileSync(`app/algebraic-geometry/${slug}/page.tsx`, 'utf8');
const narration = (slug: string) => readFileSync(`narrations/algebraic-geometry/${slug}.txt`, 'utf8');

describe('the module', () => {
  it('mounts as many demos in each lesson as it advertises', () => {
    const mounted = (slug: string) => ids.filter((id) => id.startsWith(`algebraic-geometry--${slug}--`)).length;
    for (const p of PAGES) expect(mounted(p.slug), p.slug).toBe(p.demoCount);
    expect(PAGES.reduce((s, p) => s + p.demoCount, 0)).toBe(DEMOS.length);
  });

  it('has a page and a narration of 200 to 400 words for every lesson, and nothing left over', () => {
    for (const { slug } of PAGES) {
      expect(existsSync(`app/algebraic-geometry/${slug}/page.tsx`), slug).toBe(true);
      const words = narration(slug).trim().split(/\s+/).length;
      expect(words, slug).toBeGreaterThanOrEqual(200);
      expect(words, slug).toBeLessThanOrEqual(400);
    }
    expect(readdirSync('narrations/algebraic-geometry').sort()).toEqual(PAGES.map((p) => `${p.slug}.txt`).sort());
  });

  it('keeps every lesson address that existed before the rebuild', () => {
    const slugs = PAGES.map((p) => p.slug);
    for (const s of ['affine-varieties', 'projective-space', 'algebraic-surfaces', 'bezouts-theorem', 'elliptic-curves', 'algebra-geometry-dictionary', 'nullstellensatz', 'singularities-blowups', '27-lines']) expect(slugs).toContain(s);
  });

  it('links on the overview page to the modules it is joined to in the atlas', () => {
    const linked = [...readFileSync('app/algebraic-geometry/page.tsx', 'utf8').matchAll(/<ModuleLink href="\/([a-z0-9-]+)"/g)].map((m) => m[1]).sort();
    expect(ATLAS_EDGES.filter((e) => e.source === 'algebraic-geometry').map((e) => e.target).sort()).toEqual(linked);
  });

  it('never states a claim that rests on unrefereed work without saying so', () => {
    for (const { slug } of PAGES) {
      for (const text of [page(slug), narration(slug)]) {
        if (/Nagata/.test(text)) expect(text, slug).toMatch(/not yet (refereed|been through a journal’?'?s referees)/);
      }
    }
  });

  it('puts a date on the list of what is known', () => {
    expect(page('where-it-leads')).toMatch(/December 2026/);
  });
});
