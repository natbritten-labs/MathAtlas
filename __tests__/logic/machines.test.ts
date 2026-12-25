import { describe, expect, it } from 'vitest';
import { atom, fn, not, read, show, v, type Formula, type Term } from '@/lib/logic/formula';
import { challenge, contract, detours, isInstanceOf, normalize, openDeal, parseLam, prettyNames, programOf, reduceAt, showLam, typeOf } from '@/lib/logic/lambda';
import { converse, everyoneSees, links, rounds, knows } from '@/lib/logic/epistemic';
import { fits, JEANDEL_RAO, repeating, tilePatch } from '@/lib/logic/wang';
import { clausify, refute, stepText, subsumes, unify } from '@/lib/logic/resolution';
import { Closure } from '@/lib/logic/equality';
import { compareCircuits, exploreRoom, lookaheadAdder, packing, peers, random3Sat, rippleAdder, runCircuit, sample3Sat, SHAPES, solveSudoku, SUDOKU_RULES, turns, type Op } from '@/lib/logic/puzzles';
import { solve } from '@/lib/logic/sat';
import { decide } from '@/lib/logic/kripke';
import { prove } from '@/lib/logic/prover';
import { mulberry32 } from '@/lib/logic/random';

const lam = (s: string) => {
  const r = parseLam(s);
  if (!r.ok) throw new Error(`${s}: ${r.error}`);
  return r.term;
};
const type = (s: string) => {
  const t = typeOf(lam(s));
  return t.ok ? show(t.type) : `! ${t.error}`;
};

describe('programs and their types', () => {
  it('prints what it reads and finds the general type', () => {
    for (const [s, t] of [['λx. x', 'A → A'], ['λx y. x', 'A → B → A'], ['λf g x. f (g x)', '(A → B) → (C → A) → C → B'], ['λx y z. x z (y z)', '(A → B → C) → (A → B) → A → C'], ['λp. (snd p, fst p)', 'A ∧ B → B ∧ A'], ['λs. case s of a. inr a | b. inl b', 'A ∨ B → B ∨ A'], ['λx f. f x', 'A → (A → B) → B']]) {
      expect(show(typeOf(lam(s)).ok ? (typeOf(lam(s)) as { type: Formula }).type : atom('no'))).toBe(t);
      expect(showLam(lam(showLam(lam(s))))).toBe(showLam(lam(s)));
    }
    expect(type('λx. x x')).toContain('contains itself');
    expect(type('fst (λx. x)')).toContain('!');
    for (const bad of ['', 'λ', 'λx', '(x', 'x )', 'case x of', 'A', 'fst']) expect(parseLam(bad).ok, bad).toBe(false);
  });
  it('only gives types that can be proved without excluded middle', () => {
    for (const s of ['λx y. x', 'λf. f (λx. x)', 'λk. k (inr (λa. k (inl a)))', 'λp. case fst p of a. inl (a, snd p) | b. inr (b, snd p)']) {
      const t = typeOf(lam(s));
      expect(t.ok && decide(t.type).status, s).toBe('provable');
    }
    expect(type('λk. k (inr (λa. k (inl a)))')).toBe('(A ∨ (A → B) → B) → B');
  });
  it('reads a program off every constructive proof, and running it keeps its type', () => {
    for (const s of ['(p -> q) -> (q -> r) -> p -> r', 'p & (q | r) -> (p & q) | (p & r)', '~~(p | ~p)', '~~~p -> ~p', '(p | q -> r) -> (p -> r) & (q -> r)', '(p <-> q) -> (q <-> p)']) {
      const f = read(s, 'propositional');
      const r = prove([], f, { classical: false });
      if (r.status !== 'proved') throw new Error(s);
      const t = prettyNames(programOf(r.proof));
      const ty = typeOf(t);
      expect(ty.ok && isInstanceOf(f, ty.type), `${s}: ${showLam(t)}`).toBe(true);
      const n = normalize(t);
      expect(n.done).toBe(true);
      const after = typeOf(n.term);
      expect(after.ok && isInstanceOf(f, after.type)).toBe(true);
    }
  });
  it('reduces without capture, in any order to the same end', () => {
    expect(showLam(normalize(lam('(λx y. x) y')).term)).toBe('λy′. y');
    const t = lam('(λf x. f (f x)) (λp. (snd p, fst p)) (a, b)');
    let now = t;
    while (detours(now).length) now = reduceAt(now, detours(now).at(-1)!);
    expect(showLam(now)).toBe(showLam(normalize(t).term));
    expect(showLam(now)).toBe('(a, b)');
    expect(contract(lam('x y'))).toBeNull();
    expect(normalize(lam('(λx. x x) (λx. x x)'), 50).done).toBe(false);
  });
  it('goes back on its word once', () => {
    let d = openDeal();
    d = challenge(d, '4', false);
    expect(d.answer).toBe('no');
    d = challenge(d, '7', true);
    expect(d).toMatchObject({ answer: 'yes', evidence: '7', rewinds: 1 });
    expect(challenge(d, '9', true)).toBe(d);
  });
});

describe('knowing', () => {
  it('takes as many rounds as there are painted faces', () => {
    for (let n = 2; n <= 5; n++) for (let w = 1; w < 1 << n; w++) {
      const r = rounds({ people: n, painted: w, told: true, sees: everyoneSees(n) });
      const k = w.toString(2).replace(/0/g, '').length;
      expect(r.findIndex((x) => x.sure !== 0)).toBe(k - 1);
      expect(r[k - 1].sure).toBe(w);
      const quiet = rounds({ people: n, painted: w, told: false, sees: everyoneSees(n) });
      expect(quiet.every((x) => x.sure === 0)).toBe(true);
      expect(quiet.length).toBe(1);
    }
    expect(links({ people: 3, painted: 1, told: false, sees: everyoneSees(3) }, [...Array(8).keys()]).length).toBe(12);
  });
  it('narrows down the chest', () => {
    const grid = [[0, 1], [0, 2], [0, 5], [1, 3], [1, 4], [2, 0], [2, 2], [3, 0], [3, 1], [3, 3]].map(([row, col]) => ({ row, col }));
    const s = converse(grid, [{ who: 'row', says: 'otherDunno' }, { who: 'col', says: 'know' }, { who: 'row', says: 'know' }]);
    expect(s.map((x) => x.length)).toEqual([10, 5, 3, 1]);
    expect(s[3]).toEqual([{ row: 2, col: 2 }]);
    for (const t of s[2]) expect(knows('col', t, s[1])).toBe(true);
  });
});

describe('Wang tiles', () => {
  it('tile, repeat, or fail', () => {
    expect(tilePatch([[0, 1, 0, 1]], 5, 5).status).toBe('tiled');
    expect(tilePatch([[0, 1, 2, 3]], 2, 1).status).toBe('impossible');
    expect(repeating([[0, 1, 0, 2], [0, 2, 0, 1]], 3).block).toMatchObject({ w: 2, h: 1 });
    expect(tilePatch([], 1, 1).status).toBe('impossible');
  });
  it('has eleven tiles that fill squares and never repeat in a small one', () => {
    expect(JEANDEL_RAO.length).toBe(11);
    const p = tilePatch(JEANDEL_RAO, 9, 9);
    expect(p.status).toBe('tiled');
    if (p.status === 'tiled') expect(fits(JEANDEL_RAO, p.cells)).toBe(true);
    expect(repeating(JEANDEL_RAO, 5)).toEqual({ block: null, unsettled: 0 });
  }, 60_000);
});

describe('resolution', () => {
  const run = (...s: string[]) => refute(s.map((x) => read(x)));
  it('finds contradictions and only those', () => {
    expect(run('∀x (P(x) → Q(x))', 'P(a)', '¬Q(a)').status).toBe('contradiction');
    expect(run('∀x (P(x) → Q(x))', 'P(a)').status).toBe('none');
    expect(run('∃x∀y (S(x,y) ↔ ¬S(y,y))').status).toBe('contradiction');
    expect(run('∀x (D(x) → ∃y (K(y,x)))', '∀x∀y ¬K(x,y)', '∃x D(x)').status).toBe('contradiction');
    const r = run('∀x P(x, f(x))', '∀x∀y (P(x,y) → P(y,x))', '¬P(f(a), a)');
    expect(r.status).toBe('contradiction');
    expect([...r.used].some((i) => stepText(r.steps[i]) === '⊥')).toBe(true);
  });
  it('proves that three laws make a relation empty of loops', () => {
    expect(run('∀x∀y∀z (R(x,y) ∧ R(y,z) → R(x,z))', '∀x ¬R(x,x)', 'R(a,b)', 'R(b,a)').status).toBe('contradiction');
  });
  it('handles equality by its laws', () => {
    expect(run('a = b', 'P(a)', '¬P(b)').status).toBe('contradiction');
    expect(run('∀x f(x) = x', '¬f(f(a)) = a').status).toBe('contradiction');
  });
  it('knows that everything equals itself, also inside a clause and after putting something in', () => {
    expect(run('¬a = a').status).toBe('contradiction');
    expect(run('∀x ¬f(x) = f(a)').status).toBe('contradiction');
    expect(run('∀x (¬x = a ∨ P(x))', '¬P(a)').status).toBe('contradiction');
    expect(run('¬a = b').status).not.toBe('contradiction');
  });
  it('never says that nothing follows when it was cut short', () => {
    const fs = ['∀x∃y L(x, y)', '∀x∀y∀z (L(x, y) ∧ L(y, z) → L(x, z))', '∀x ¬L(x, x)'].map((x) => read(x));
    for (const cap of [4, 5, 6, 8, 12, 40]) expect(refute(fs, cap).status).toBe('gave-up');
  });
  it('unifies and subsumes', () => {
    const t = (s: string): Term => (read(`P(${s})`) as { args: Term[] }).args[0];
    expect(unify(t('f(x,b)'), t('f(a,y)'), new Map())?.size).toBe(2);
    expect(unify(v('x'), fn('f', v('x')), new Map())).toBeNull();
    const [c] = clausify([read('∀x P(x)')]);
    const [d] = clausify([read('P(a) ∨ Q')]);
    expect(subsumes(c.lits, d.lits)).toBe(true);
    expect(subsumes(d.lits, c.lits)).toBe(false);
  });
  it('agrees with truth tables', () => {
    const rand = mulberry32(21);
    const random = (d: number): Formula => {
      if (!d) return atom('PQR'[Math.floor(rand() * 3)]);
      const k = (['not', 'and', 'or', 'imp'] as const)[Math.floor(rand() * 4)];
      return k === 'not' ? not(random(d - 1)) : { k, a: random(d - 1), b: random(d - 1) };
    };
    for (let i = 0; i < 150; i++) {
      const f = random(3);
      const g = random(2);
      const sat = [...Array(8).keys()].some((m) => {
        const val = (h: Formula): boolean => (h.k === 'atom' ? ((m >> 'PQR'.indexOf(h.p)) & 1) === 1 : h.k === 'not' ? !val(h.a) : h.k === 'and' ? val(h.a) && val(h.b) : h.k === 'or' ? val(h.a) || val(h.b) : h.k === 'imp' ? !val(h.a) || val(h.b) : false);
        return val(f) && val(g);
      });
      expect(refute([f, g]).status).toBe(sat ? 'none' : 'contradiction');
    }
  });
});

describe('equations', () => {
  const t = (s: string): Term => (read(`${s} = c`) as { args: Term[] }).args[0];
  it('spread through functions', () => {
    const f = (n: number) => 'f('.repeat(n) + 'a' + ')'.repeat(n);
    const c = new Closure([t(f(1))], [[t(f(3)), t('a')], [t(f(5)), t('a')]]);
    expect(c.same(t(f(1)), t('a'))).toBe(true);
    expect(c.why(c.index(t(f(1)))!, c.index(t('a'))!).size).toBeGreaterThan(1);
    const d = new Closure([t(f(1))], [[t(f(4)), t('a')], [t(f(6)), t('a')]]);
    expect(d.same(t(f(1)), t('a'))).toBe(false);
    expect(d.same(t(f(2)), t('a'))).toBe(true);
    expect(new Closure([], [[t('g(a,b)'), t('a')]]).same(t('g(g(a,b),b)'), t('a'))).toBe(false);
    expect(new Closure([t('g(g(a,b),b)')], [[t('g(a,b)'), t('a')]]).same(t('g(g(a,b),b)'), t('a'))).toBe(true);
  });
});

describe('puzzles', () => {
  // A grid of seventeen clues, the fewest a sudoku with one solution can have (McGuire, Tugemann and Civario, 2012).
  const HARD = '000000010400000000020000000000050407008000300001090000300400200050100000000806000'.split('').map(Number);
  it('solves sudoku', () => {
    expect(SUDOKU_RULES.length).toBe(324 * 37);
    const r = solveSudoku(HARD);
    expect(r.status).toBe('one');
    r.solution!.forEach((d, c) => peers(c).forEach((p) => expect(r.solution![p]).not.toBe(d)));
    expect(solveSudoku(Array(81).fill(0)).status).toBe('many');
    expect(solveSudoku([5, 5, ...Array(79).fill(0)]).status).toBe('none');
    const nearly = [...r.solution!];
    nearly[0] = nearly[40] = 0;
    expect(solveSudoku(nearly)).toMatchObject({ status: 'one', decisions: 0 });
    expect(solveSudoku(nearly).forced.length).toBe(2);
  });
  it('fits tiles or proves it cannot', () => {
    expect(turns(SHAPES.tee.cells).length).toBe(4);
    expect(turns(SHAPES.ell.cells).length).toBe(8);
    const board = (n: number, holes: number[]) => new Set([...Array(n * n).keys()].filter((c) => !holes.includes(c)));
    const ask = (open: Set<number>, n: number, ...s: string[]) => {
      const p = packing(open, n, s.map((x) => SHAPES[x].cells));
      const r = solve(p.variables, p.clauses, { maxConflicts: 50_000 });
      if (r.model) expect(p.placements.filter((_, i) => r.model![i]).flat().sort((a, b) => a - b)).toEqual([...open].sort((a, b) => a - b));
      return r.status;
    };
    expect(ask(board(6, [0, 35]), 6, 'domino')).toBe('unsat');
    expect(ask(board(6, [0, 5]), 6, 'domino')).toBe('sat');
    expect(ask(board(4, [5]), 4, 'corner3')).toBe('sat');
    expect(ask(board(4, []), 4, 'tee')).toBe('sat');
    expect(ask(board(6, []), 6, 'tee')).toBe('unsat');
  }, 60_000);
  it('sees random clauses turn from easy to impossible', () => {
    const share = (ratio: number) => Array.from({ length: 40 }, (_, i) => sample3Sat(60, ratio, i)!).filter((s) => s.sat).length / 40;
    expect(share(3)).toBeGreaterThan(0.95);
    expect(share(6)).toBeLessThan(0.05);
    expect(random3Sat(5, 9, 1).every((c) => new Set(c.map((l) => l >> 1)).size === 3)).toBe(true);
  });
  it('compares adders and finds every planted fault that matters', () => {
    for (const n of [1, 2, 4]) {
      const [p, q] = [rippleAdder(n), lookaheadAdder(n)];
      for (let a = 0; a < 1 << n; a++) for (let b = 0; b < 1 << n; b++) for (const c of [0, 1]) {
        const bits = (x: number) => Array.from({ length: n }, (_, i) => (x >> i) & 1);
        for (const m of [p, q]) {
          const w = runCircuit(m, [...bits(a), ...bits(b), c]);
          expect(m.outputs.reduce((s, o, i) => s + (w[o] << i), 0)).toBe(a + b + c);
        }
      }
      expect(compareCircuits(p, q).status).toBe('same');
      q.gates.forEach((g, i) => {
        const bad = { ...q, gates: q.gates.map((h, j) => (j === i ? { ...g, kind: g.kind === 'and' ? ('or' as const) : ('and' as const) } : h)) };
        const brute = Array.from({ length: 1 << (2 * n + 1) }, (_, m) => Array.from({ length: 2 * n + 1 }, (_, k) => (m >> k) & 1)).some((x) => {
          const [u, w] = [runCircuit(p, x), runCircuit(bad, x)];
          return p.outputs.some((o, k) => u[o] !== w[bad.outputs[k]]);
        });
        expect(compareCircuits(p, bad).status).toBe(brute ? 'different' : 'same');
      });
    }
  }, 60_000);
  it('finds the crash, the deadlock and the safe order', () => {
    const [raise, give, wait, plain, enter, lower]: Op[] = [{ op: 'raise' }, { op: 'giveTurn' }, { op: 'wait', turn: true }, { op: 'wait', turn: false }, { op: 'enter' }, { op: 'lower' }];
    expect(exploreRoom([raise, give, wait, enter, lower])).toMatchObject({ crash: null, stuck: null });
    expect(exploreRoom([give, raise, wait, enter, lower]).crash).not.toBeNull();
    expect(exploreRoom([plain, raise, enter, lower]).crash).not.toBeNull();
    expect(exploreRoom([raise, plain, enter, lower])).toMatchObject({ crash: null });
    expect(exploreRoom([raise, plain, enter, lower]).stuck).not.toBeNull();
  });
});
