import { describe, expect, it } from 'vitest';
import { buildBdd } from '@/lib/logic/bdd';
import { Game, orderWorld } from '@/lib/logic/ef';
import { read } from '@/lib/logic/formula';
import { blocks } from '@/lib/logic/forms';
import { solveSudoku } from '@/lib/logic/puzzles';
import { truth } from '@/lib/logic/model';
import { skyWorld, type Thing } from '@/lib/logic/sky';
import { SENTENCES, START } from '@/components/Logic/Predicate/skyStart';
import { SUDOKUS, cellsOf } from '@/lib/logic/sudokus';

/** Numbers that the pages and narrations state outright. */
describe('numbers quoted in the lessons', () => {
  const pairs = (n: number) => Array.from({ length: n }, (_, i) => `(${'abcdefghijkl'[2 * i]} ∧ ${'abcdefghijkl'[2 * i + 1]})`).join(' ∨ ');
  const spread = (n: number) => [...Array.from({ length: n }, (_, i) => 'abcdefghijkl'[2 * i]), ...Array.from({ length: n }, (_, i) => 'abcdefghijkl'[2 * i + 1])];

  it('decision diagrams of pairs, in a good and a bad order', () => {
    for (const [n, good, bad] of [[4, 8, 30], [6, 12, 126]]) {
      const f = read(pairs(n), 'propositional');
      expect(buildBdd(f, [...'abcdefghijkl'].slice(0, 2 * n)).size).toBe(good);
      expect(buildBdd(f, spread(n)).size).toBe(bad);
    }
  });

  it('clauses of n pairs joined by or', () => {
    for (const n of [2, 5, 8]) {
      const text = Array.from({ length: n }, (_, i) => `(${'abcdefgh'[i]} ∧ ${'klmnopqr'[i]})`).join(' ∨ ');
      expect(blocks(read(text, 'propositional'), 'cnf').blocks).toHaveLength(2 ** n);
    }
  });

  it('sudokus have one solution each, and are as forced as their names say', () => {
    const r = Object.fromEntries(Object.entries(SUDOKUS).map(([k, s]) => [k, solveSudoku(cellsOf(s.cells))]));
    for (const x of Object.values(r)) expect(x.status).toBe('one');
    const open = (k: keyof typeof SUDOKUS) => cellsOf(SUDOKUS[k].cells).filter((d) => !d).length;
    expect(r.gentle.forced).toHaveLength(open('gentle'));
    expect(r.steady.forced).toHaveLength(open('steady'));
    expect(r.sly.forced.length).toBeGreaterThan(0);
    expect(r.sly.forced.length).toBeLessThan(open('sly'));
    expect(r.hard.forced).toHaveLength(0);
  });

  it('the sky of sentences starts mixed, and all of them can be true together', () => {
    const all = [...SENTENCES.map(([f]) => read(f)), read('∀x. Sun(x) → ∃y (Moon(y) ∧ bigger(x, y))')];
    const start = all.map((f) => truth(f, skyWorld(START)));
    expect(start).toContain(true);
    expect(start).toContain(false);
    const sky: Thing[] = [
      { body: 'sun', size: 3, x: 20, y: 80 },
      { body: 'sun', size: 2, x: 40, y: 60 },
      { body: 'moon', size: 1, x: 45, y: 40 },
      { body: 'comet', size: 1, x: 80, y: 20 },
    ];
    expect(all.map((f) => truth(f, skyWorld(sky)))).toEqual(all.map(() => true));
  });
});

describe('games', () => {
  it('six beads and seven can be told apart in three rounds, seven and eight cannot', () => {
    const g = (m: number, n: number) => new Game({ a: orderWorld(m), b: orderWorld(n), words: [['<', 2]] });
    expect(g(6, 7).copierWins([], 3)).toBe(false);
    expect(g(7, 8).copierWins([], 3)).toBe(true);
  });
});
