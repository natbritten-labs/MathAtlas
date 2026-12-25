import { describe, expect, it } from 'vitest';
import { read, show, freeVars } from '@/lib/logic/formula';
import { findModel, truth, worldOf, type World } from '@/lib/logic/model';
import { bestMove, moves, play, readerWins, skyProblem, skyWorld, turn, type Position, type Thing } from '@/lib/logic/sky';
import { Game, linesLookAlike, orderWorld, type Words } from '@/lib/logic/ef';
import { mulberry32 } from '@/lib/logic/random';

describe('the search for a model', () => {
  const find = (ss: string[], max = 5) => findModel(ss.map((s) => read(s)), max);
  it('finds the smallest world', () => {
    const r = find(['∀x ∃y R(x,y)', '∀x ¬R(x,x)', '∀x∀y (R(x,y) → ¬R(y,x))']);
    expect(r.status === 'found' && r.model.size).toBe(3);
    const s = find(['∃x∃y∃z (x≠y ∧ y≠z ∧ x≠z)', '∀x (P(x) ↔ f(x) ≠ x)', '∀x f(f(x)) = x', '∃x P(x)', '∃x ¬P(x)']);
    expect(s.status === 'found' && s.model.size).toBe(3);
  });
  it('settles the sizes of groups', () => {
    const G = ['∀x∀y∀z m(m(x,y),z) = m(x,m(y,z))', '∀x (m(x,e) = x ∧ m(e,x) = x)', '∀x (m(x,i(x)) = e ∧ m(i(x),x) = e)'];
    // The smallest group in which some two things do not commute has six.
    const small = find([...G, '∃x∃y m(x,y) ≠ m(y,x)'], 5);
    expect(small).toEqual({ status: 'none', upTo: 5 });
    const six = findModel([...G, '∃x∃y m(x,y) ≠ m(y,x)'].map((s) => read(s)), 6, { from: 6, maxConflicts: 200_000, maxClauses: 400_000 });
    expect(six.status).toBe('found');
  }, 60_000);
  it('does not find what cannot be, and says when it stops', () => {
    expect(find(['∃y∀x R(x,y)', '¬∀x∃y R(x,y)'], 4)).toEqual({ status: 'none', upTo: 4 });
    expect(find(['∀x ∃y (R(x,y))', '∀x ¬R(x,x)', '∀x∀y∀z (R(x,y) ∧ R(y,z) → R(x,z))'], 5)).toEqual({ status: 'none', upTo: 5 });
    expect(findModel([read('∀x∀y∀z∃w (R(x,y) ∧ ¬R(y,z) ∧ R(z,w))')], 9, { maxClauses: 12 }).status).toBe('gave-up');
    expect(() => findModel([read('P(x)')], 2)).toThrow();
    expect(find(['c = d', 'P(c)', '¬P(d)'], 3).status).toBe('none');
    expect(find(['c ≠ d', 'f(c) = d', 'f(d) = c'], 3).status).toBe('found');
  });
  it('agrees with checking every relation on three things', () => {
    for (const s of ['∀x∃y R(x,y) ∧ ¬∃y∀x R(x,y)', '∀x∀y (R(x,y) ∨ R(y,x)) ∧ ∃x ¬R(x,x)', '∀x (∃y R(x,y) ↔ ¬R(x,x))']) {
      const f = read(s);
      const any = [...Array(512).keys()].some((m) => truth(f, { size: 3, holds: (_, [a, b]) => ((m >> (3 * a + b)) & 1) === 1 }));
      expect(findModel([f], 3, { from: 3 }).status === 'found').toBe(any);
    }
  });
  it('returns worlds that check', () => {
    const r = find(['∀x∃y (R(x,y) ∧ y ≠ x)', '∃x P(x) ∧ ∃x ¬P(x)', 'P(c)']);
    if (r.status !== 'found') throw new Error('expected a world');
    expect(truth(read('P(c) ∧ ∀x∃y R(x,y)'), worldOf(r.model))).toBe(true);
  });
});

describe('the sky and its game', () => {
  const sky: Thing[] = [
    { body: 'sun', size: 3, x: 20, y: 60, name: 'a' },
    { body: 'moon', size: 1, x: 35, y: 70, name: 'b' },
    { body: 'comet', size: 2, x: 80, y: 20 },
  ];
  const w = skyWorld(sky);
  it('reads the sky', () => {
    expect(truth(read('Sun(a) ∧ near(a,b) ∧ bigger(a,b) ∧ left(a,b) ∧ above(b,a)'), w)).toBe(true);
    expect(truth(read('∀x (Comet(x) → ∀y (y ≠ x → left(y,x)))'), w)).toBe(true);
    expect(skyProblem(read('∃x Planet(x)'), sky)).toContain('Planet');
    expect(skyProblem(read('Sun(c)'), sky)).toContain('named c');
    expect(skyProblem(read('Sun(x)'), sky)).toContain('not bound');
    expect(skyProblem(read('near(a)'), sky)).toContain('two things');
  });
  it('is won by whoever is right, with best play', () => {
    for (const s of ['∀x ∃y (x ≠ y ∧ near(x,y))', '∃x ∀y (Sun(x) ↔ bigger(x,y))', '∀x (Moon(x) → ∃y (Sun(y) ∧ near(x,y)))', '¬∃x (Sun(x) ∧ Small(x))'])
      for (const defending of [true, false]) {
        let p: Position = { f: read(s), env: {}, defending };
        const should = readerWins(p, w);
        while (turn(p) !== 'over') p = play(p, bestMove(p, w));
        expect(readerWins(p, w), s).toBe(should);
        // Whatever the reader does, a computer in the right wins.
        const every = (q: Position): boolean => (turn(q) === 'over' ? readerWins(q, w) : turn(q) === 'computer' ? every(play(q, bestMove(q, w))) : moves(q, w).some((m) => every(play(q, m))));
        expect(every({ f: read(s), env: {}, defending })).toBe(should);
      }
  });
});

describe('Ehrenfeucht–Fraïssé games', () => {
  it('obeys the rule for lines', () => {
    for (let k = 1; k <= 3; k++) for (let m = 1; m <= 8; m++) for (let n = m; n <= 8; n++) {
      const g = new Game({ a: orderWorld(m), b: orderWorld(n), words: [['<', 2]] });
      expect(g.copierWins([], k), `${m} ${n} ${k}`).toBe(linesLookAlike(m, n, k));
    }
  }, 30_000);
  const graph = (n: number, edges: [number, number][], red: number[] = []): World => ({ size: n, holds: (p, [x, y]) => (p === 'Red' ? red.includes(x) : edges.some(([a, b]) => (a === x && b === y) || (a === y && b === x))) });
  const words: Words = [['E', 2], ['Red', 1]];
  it('writes a sentence that tells two worlds apart, using no more quantifiers than rounds', () => {
    const rand = mulberry32(9);
    let told = 0;
    for (let i = 0; i < 60; i++) {
      const make = () => {
        const n = 2 + Math.floor(rand() * 3);
        const es: [number, number][] = [];
        for (let a = 0; a < n; a++) for (let b = 0; b < a; b++) if (rand() < 0.5) es.push([a, b]);
        return graph(n, es, [...Array(n).keys()].filter(() => rand() < 0.4));
      };
      const [a, b] = [make(), make()];
      const g = new Game({ a, b, words });
      const k = g.roundsNeeded(3);
      if (k === null) continue;
      told++;
      const f = g.sentence(k)!;
      expect(freeVars(f).size).toBe(0);
      const rank = (h: typeof f): number => (h.k === 'all' || h.k === 'ex' ? 1 + rank(h.a) : 'b' in h ? Math.max(rank(h.a), rank(h.b)) : 'a' in h ? rank(h.a) : 0);
      expect(rank(f), show(f)).toBeLessThanOrEqual(k);
      expect(g.attack([], k)).not.toBeNull();
      expect(g.sentence(k - 1)).toBeNull();
    }
    expect(told).toBeGreaterThan(30);
  });
  it('cannot tell one ring of six from two of three in two rounds, but can in three', () => {
    const ring = graph(6, [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]]);
    const two = graph(6, [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 3]]);
    expect(new Game({ a: ring, b: two, words }).roundsNeeded(4)).toBe(3);
  });
});
