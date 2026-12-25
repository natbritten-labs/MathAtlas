import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import ids from '@/lib/generated-embeds/ids.json';
import { LOGIC_PAGES as PAGES } from '@/lib/logic-config';
import { MILESTONES } from '@/lib/logic/history';
import { STATUS_INFO } from '@/lib/great-problems/labels';
import { ATLAS_EDGES } from '@/lib/atlas-graph';
import { DEMOS } from './demos';

const read = (file: string) => readFileSync(file, 'utf8');

describe('the module', () => {
  it('mounts as many demos in each lesson as it advertises', () => {
    const mounted = (slug: string) => ids.filter((id) => id.startsWith(`logic--${slug}--`)).length;
    for (const p of PAGES) expect(mounted(p.slug), p.slug).toBe(p.demoCount);
    expect(PAGES.reduce((s, p) => s + p.demoCount, 0)).toBe(DEMOS.length);
  });

  it('has a page and a narration of 200 to 400 words for every lesson', () => {
    for (const { slug } of PAGES) {
      expect(existsSync(`app/logic/${slug}/page.tsx`), slug).toBe(true);
      const words = read(`narrations/logic/${slug}.txt`).trim().split(/\s+/).length;
      expect(words, slug).toBeGreaterThanOrEqual(200);
      expect(words, slug).toBeLessThanOrEqual(400);
    }
  });

  it('shows a typeset fact in every lesson and at most three drawers', () => {
    for (const { slug } of PAGES) {
      const page = read(`app/logic/${slug}/page.tsx`);
      expect(page.match(/<Fact /g)?.length ?? 0, slug).toBeGreaterThan(0);
      expect(page.match(/<Drawer /g)?.length ?? 0, slug).toBeLessThanOrEqual(3);
    }
  });

  it('spells Gödel with its umlaut, except inside words of code', () => {
    const files = ['app/logic', 'components/Logic', 'narrations/logic'].flatMap((d) => (readdirSync(d, { recursive: true }) as string[]).filter((f) => /\.(tsx|txt)$/.test(f)).map((f) => join(d, f)));
    for (const f of files) expect(read(f), f).not.toMatch(/(^|[\s“(>])Godel(’|\s(?!from|\/))/m);
  });

  it('sends every retired embed to a demo that exists', () => {
    const lines = read('next.config.mjs').split('\n').filter((l) => l.includes("'/embed/logic--"));
    expect(lines).toHaveLength(7);
    for (const l of lines) {
      const [from, to] = [...l.matchAll(/'\/embed\/([^']+)'/g)].map((m) => m[1]);
      expect(ids, from).not.toContain(from);
      expect(ids).toContain(to);
    }
  });

  it('draws in the atlas exactly the modules its overview names', () => {
    const named = [...read('app/logic/page.tsx').matchAll(/ModuleLink href="\/([^"]+)"/g)].map((m) => m[1]).sort();
    expect(ATLAS_EDGES.filter((e) => e.source === 'logic').map((e) => e.target).sort()).toEqual(named);
  });
});

describe('the history of machine proofs', () => {
  it('is in order, and gives every theorem a status and a source', () => {
    for (let i = 1; i < MILESTONES.length; i++) expect(MILESTONES[i].at).toBeGreaterThan(MILESTONES[i - 1].at);
    for (const m of MILESTONES) {
      expect(m.source.url, m.id).toMatch(/^https:/);
      expect(m.when, m.id).toContain(String(Math.floor(m.at)));
      expect(m.status.startsWith('Proved') || Object.values(STATUS_INFO).some((s) => s.label === m.status), m.id).toBe(true);
    }
  });

  it('names an outside checker for the results that are not refereed', () => {
    for (const m of MILESTONES.filter((x) => x.status === 'Lean proof, not yet refereed')) expect(m.story).toMatch(/re-checked it/);
  });
});
