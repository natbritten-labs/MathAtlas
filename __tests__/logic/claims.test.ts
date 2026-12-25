import { describe, expect, it } from 'vitest';
import { buildBdd } from '@/lib/logic/bdd';
import { Game, orderWorld } from '@/lib/logic/ef';
import { read } from '@/lib/logic/formula';
import { blocks } from '@/lib/logic/forms';
import { solveSudoku } from '@/lib/logic/puzzles';
import { truth } from '@/lib/logic/model';
import { skyWorld, type Thing } from '@/lib/logic/sky';
import { SENTENCES, START } from '@/components/Logic/Predicate/skyStart';
import { CLAIMS } from '@/components/Logic/Programs/TheTurncoat';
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

  it('evidence offered to the program that goes back on its word', () => {
    for (const c of [CLAIMS.euler, CLAIMS.square]) expect(c.good(BigInt(c.known!))).toBe(true);
    for (let n = 0; n < 40; n++) expect(CLAIMS.euler.good(BigInt(n))).toBe(false);
    // The least solution of x² − 991y² = 1, from the continued fraction of √991.
    let [m, d, a] = [0, 1, 31];
    let [p0, p1, q0, q1] = [BigInt(1), BigInt(31), BigInt(0), BigInt(1)];
    while (p1 * p1 - BigInt(991) * q1 * q1 !== BigInt(1)) {
      m = d * a - m;
      d = (991 - m * m) / d;
      a = Math.floor((31 + m) / d);
      [p0, p1, q0, q1] = [p1, BigInt(a) * p1 + p0, q1, BigInt(a) * q1 + q0];
    }
    expect(String(q1)).toBe(CLAIMS.square.known);
  });
});
