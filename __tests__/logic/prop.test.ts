import { describe, expect, it } from 'vitest';
import { all, atom, freeVars, key, letters, parse, read, same, show, subst, substCarelessly, v, fn, type Formula } from '@/lib/logic/formula';
import { column, equivalent, isTautology, kind, reachable, smallFormulas, TOOLS, trapsHolding, value, rowOf } from '@/lib/logic/truth';
import { applyLaw, blocks, covers, fromBlocks, minimalCover, nextSpot, nnf, primes, tseitin } from '@/lib/logic/forms';
import { buildBdd, countTrue, sift, trace } from '@/lib/logic/bdd';
import { checkRefutation, solve, Solver, type Lit } from '@/lib/logic/sat';
import { fits, makeIsland, reason, worlds, honest } from '@/lib/logic/islands';
import { mulberry32 } from '@/lib/logic/random';

const p = (s: string) => read(s, 'propositional');
const randomFormula = (rand: () => number, names: readonly string[], d: number): Formula => {
  if (d === 0 || rand() < 0.15) return atom(names[Math.floor(rand() * names.length)]);
  const k = (['not', 'and', 'or', 'imp', 'iff'] as const)[Math.floor(rand() * 5)];
  const a = randomFormula(rand, names, d - 1);
  return k === 'not' ? { k, a } : { k, a, b: randomFormula(rand, names, d - 1) };
};

describe('reading and printing', () => {
  it('prints what it reads, for random formulas', () => {
    const rand = mulberry32(1);
    for (let i = 0; i < 400; i++) {
      const f = randomFormula(rand, ['p', 'q', 'rain'], 4);
      expect(read(show(f), 'propositional')).toEqual(f);
    }
  });
  it('binds as promised', () => {
    expect(show(p('p -> q -> r'))).toBe('p → q → r');
    expect(p('p -> q -> r')).toEqual(p('p -> (q -> r)'));
    expect(p('~p & q | r <-> s')).toEqual(p('(((~p) & q) | r) <-> s'));
    expect(show(read('forall x. P(x) -> Q(x)'))).toBe('∀x(P(x) → Q(x))');
    expect(show(read('∀x P(x) → Q(x)'))).toBe('∀x P(x) → Q(x)');
    expect(show(read('∀x ∃y (x + 1) · y = 0'))).toBe('∀x∃y (x + 1) · y = 0');
    expect(show(read('exists x. (x < 3 and not x = 2)'))).toBe('∃x(x < 3 ∧ x ≠ 2)');
    expect(read(show(read('¬ x = y ∧ near(x, y)')))).toEqual(read('x ≠ y ∧ near(x,y)'));
  });
  it('explains what is wrong', () => {
    for (const bad of ['', '(', 'p q', 'p ∧', 'p )', '#', '∀x P(x)', 'p(']) {
      const r = parse(bad);
      expect(r.ok, bad).toBe(false);
    }
    for (const bad of ['∀', '∀X P(X)', 'x', '∀x', 'P(', 'x + 1', 'f(x)=', '((x)', '=']) expect(parse(bad, 'first-order').ok, bad).toBe(false);
    expect(parse('p'.repeat(300)).ok).toBe(false);
    expect(parse('('.repeat(240)).ok).toBe(false);
  });
  it('renames to avoid capture, and shows the capture when careless', () => {
    const f = read('∃y x < y');
    expect(show(subst(f, 'x', v('y')))).toBe('∃y1 y < y1');
    expect(show(substCarelessly(f, 'x', v('y')))).toBe('∃y y < y');
    expect([...freeVars(read('∀x (P(x,y) → ∃y Q(y, z))'))].sort()).toEqual(['y', 'z']);
    expect(same(read('∀x ∃y R(x,y)'), read('∀u ∃w R(u,w)'))).toBe(true);
    expect(key(read('∀x ∃y R(x,y)'))).toBe(key(read('∀u ∃w R(u,w)')));
    expect(same(read('∀x ∃y R(x,y)'), read('∀x ∃y R(y,x)'))).toBe(false);
    expect(subst(all('x', atom('P', v('x'))), 'x', fn('c'))).toEqual(all('x', atom('P', v('x'))));
  });
});

describe('truth', () => {
  it('agrees with itself row by row', () => {
    const rand = mulberry32(2);
    for (let i = 0; i < 100; i++) {
      const f = randomFormula(rand, ['p', 'q', 'r'], 4);
      const names = letters(f);
      column(f, names).forEach((x, j) => expect(x === 1).toBe(value(f, rowOf(names, j))));
    }
  });
  it('knows the classic laws', () => {
    for (const s of ['p | ~p', '((p -> q) -> p) -> p', '~(p & q) <-> ~p | ~q', '(p -> q) <-> (~q -> ~p)']) expect(kind(p(s)), s).toBe('tautology');
    expect(kind(p('p <-> ~p'))).toBe('contradiction');
    expect(kind(p('(p -> q) -> (q -> p)'))).toBe('contingent');
  });
  it('agrees with Post on every one of the 1024 sets of tools', () => {
    const ids = TOOLS.map((t) => t.id);
    for (let m = 0; m < 1024; m++) {
      const set = ids.filter((_, i) => m & (1 << i));
      const got = reachable(set);
      // Constants count as built only through a two-input function, so completeness is "all sixteen".
      expect(got.size === 16, set.join()).toBe(trapsHolding(set).length === 0);
    }
    expect(reachable(['nand']).get(8)!.cost).toBe(3);
  });
});

describe('normal forms', () => {
  it('keeps the meaning through every law, and ends in the form asked for', () => {
    const rand = mulberry32(3);
    for (let i = 0; i < 60; i++)
      for (const goal of ['cnf', 'dnf'] as const) {
        let f = randomFormula(rand, ['p', 'q', 'r'], 3);
        const start = f;
        for (let n = 0; n < 400; n++) {
          const s = nextSpot(f, goal);
          if (!s) break;
          f = applyLaw(f, s);
        }
        if (!nextSpot(f, goal)) expect(equivalent(f, start)).toBe(true);
        expect(equivalent(nnf(start), start)).toBe(true);
        expect(equivalent(fromBlocks(blocks(start, goal).blocks, goal), start)).toBe(true);
      }
  });
  it('blows up where it should and Tseitin does not', () => {
    const f = p('(a1&b1)|(a2&b2)|(a3&b3)|(a4&b4)|(a5&b5)|(a6&b6)');
    expect(blocks(f, 'cnf').blocks.length).toBe(64);
    expect(tseitin(f).clauses.length).toBe(11 * 3 + 1);
  });
  it('Tseitin keeps satisfiability', () => {
    const rand = mulberry32(4);
    for (let i = 0; i < 200; i++) {
      const f = randomFormula(rand, ['p', 'q', 'r', 's'], 4);
      const t = tseitin(f);
      expect(solve(t.names.length, t.clauses).status === 'sat').toBe(kind(f) !== 'contradiction');
    }
  });
  it('finds smallest covers', () => {
    // Checked against brute force over all sets of prime blocks for every table on three switches.
    for (let m = 1; m < 256; m++) {
      const on = [...Array(8).keys()].filter((i) => m & (1 << i));
      const cover = minimalCover(on, 3);
      for (let c = 0; c < 8; c++) expect(cover.some((q) => covers(q, c))).toBe(on.includes(c));
      const ps = primes(on, 3);
      let least = 99;
      for (let s = 1; s < 1 << ps.length; s++) {
        const chosen = ps.filter((_, i) => s & (1 << i));
        if (chosen.length < least && on.every((c) => chosen.some((q) => covers(q, c)))) least = chosen.length;
      }
      expect(cover.length).toBe(least);
    }
    const checker = [0, 3, 5, 6, 9, 10, 12, 15];
    expect(minimalCover(checker, 4).length).toBe(8);
  });
});

describe('decision diagrams', () => {
  it('agree with truth tables', () => {
    const rand = mulberry32(5);
    for (let i = 0; i < 150; i++) {
      const f = randomFormula(rand, ['p', 'q', 'r', 's'], 4);
      const names = letters(f);
      const b = buildBdd(f, names);
      const c = column(f, names);
      expect(countTrue(b)).toBe(c.reduce((a, x) => a + x, 0));
      c.forEach((x, j) => expect(trace(b, rowOf(names, j)).at(-1)).toBe(x));
      if (isTautology(f)) expect(b.size).toBe(0);
    }
  });
  it('are linear in one order and exponential in another', () => {
    const pairs = (n: number) => p(Array.from({ length: n }, (_, i) => `(a${i + 1} & b${i + 1})`).join('|'));
    const a = [1, 2, 3, 4, 5, 6].map((i) => `a${i}`);
    const b = a.map((x) => x.replace('a', 'b'));
    expect(buildBdd(pairs(6), a.flatMap((x, i) => [x, b[i]])).size).toBe(12);
    expect(buildBdd(pairs(6), [...a, ...b]).size).toBe(2 ** 7 - 2);
    expect(buildBdd(pairs(6), sift(pairs(6), [...a, ...b])).size).toBe(12);
  });
});

describe('the solver', () => {
  const random3 = (rand: () => number, n: number, m: number): Lit[][] => Array.from({ length: m }, () => {
    const vs = new Set<number>();
    while (vs.size < 3) vs.add(Math.floor(rand() * n));
    return [...vs].map((x) => 2 * x + (rand() < 0.5 ? 1 : 0));
  });
  it('agrees with brute force and leaves a proof that checks', () => {
    const rand = mulberry32(6);
    let no = 0;
    for (let i = 0; i < 300; i++) {
      const cs = random3(rand, 8, 34 + (i % 10));
      const brute = [...Array(256).keys()].some((m) => cs.every((c) => c.some((l) => ((m >> (l >> 1)) & 1) === (l & 1 ? 0 : 1))));
      const s = new Solver(8, cs, { log: true });
      expect(s.run() === 'sat').toBe(brute);
      if (brute) s.model();
      else {
        no++;
        expect(checkRefutation(8, cs, s.proof)).toBe(-1);
        if (s.proof.length > 1) expect(checkRefutation(8, cs.slice(0, 5), s.proof)).toBeGreaterThanOrEqual(0);
      }
    }
    expect(no).toBeGreaterThan(50);
  });
  it('gives the same answer step by step, with a reader interfering', () => {
    const rand = mulberry32(7);
    for (let i = 0; i < 60; i++) {
      const cs = random3(rand, 12, 52);
      const want = solve(12, cs).status;
      const s = new Solver(12, cs, { restarts: false });
      for (let n = 0; n < 20000 && s.status === 'running'; n++) {
        if (rand() < 0.02) s.undo(Math.floor(rand() * 3));
        s.step(rand() < 0.5 ? Math.floor(rand() * 24) : undefined);
      }
      expect(s.status).toBe(want);
    }
  });
  it('refutes pigeons and copes with odd input', () => {
    const cs: Lit[][] = [];
    const x = (a: number, b: number) => 2 * (a * 5 + b);
    for (let a = 0; a < 6; a++) cs.push([0, 1, 2, 3, 4].map((b) => x(a, b)));
    for (let b = 0; b < 5; b++) for (let a = 0; a < 6; a++) for (let c = 0; c < a; c++) cs.push([x(a, b) ^ 1, x(c, b) ^ 1]);
    expect(solve(30, cs).status).toBe('unsat');
    expect(solve(30, cs, { maxConflicts: 3 }).status).toBe('gave-up');
    expect(solve(0, []).status).toBe('sat');
    expect(solve(1, [[]]).status).toBe('unsat');
    expect(solve(1, [[0], [1]]).status).toBe('unsat');
    expect(solve(1, [[0, 1], [0, 0]]).status).toBe('sat');
  });
});

describe('islands', () => {
  it('makes puzzles with one answer that the reasoning reaches', () => {
    for (let people = 2; people <= 6; people++)
      for (let seed = 0; seed < 25; seed++) {
        const isl = makeIsland(people, seed);
        const [w, ...rest] = worlds(isl);
        expect(rest).toEqual([]);
        const r = reason(isl);
        for (let i = 0; i < people; i++) {
          expect(r.settled.get(i)).toBe(honest(w, i));
          expect(fits(isl, w, i)).toBe(true);
        }
        expect(makeIsland(people, seed)).toEqual(isl);
      }
  });
  it('spots a statement that nobody can make', () => {
    const isl = { people: 1, says: [{ k: 'is' as const, who: 0, honest: false }] };
    expect(worlds(isl)).toEqual([]);
    expect(reason(isl).impossible).toBe(true);
  });
});
