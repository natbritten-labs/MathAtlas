import { describe, expect, it } from 'vitest';
import { CHAIN, CHAIN_FACTS, CHAIN_RULES, derive } from '@/lib/fermat/chain';
import { EULER_COUNTEREXAMPLES, advanceFifthSearch, buildBeal, checkBeal, powerSumDifference, shapeOf, solveGeneral, startFifthSearch } from '@/lib/fermat/beyond';
import { CHECKER_EXAMPLES, FERMAT_LIBRARY, MAX_PROOF_LINES, checkProof, format, parseFormula } from '@/lib/fermat/kernel';
import { NUMBER_KINDS, isFermat, testStatement } from '@/lib/fermat/statements';
import { ROUTES, TRUST_ITEMS, TRUST_RULES } from '@/lib/fermat/history';
import { parseWhole } from '@/lib/fermat/input';

const B = (n: number) => BigInt(n);

describe('the chain', () => {
  it('reaches the contradiction, and needs every link', () => {
    expect(derive(CHAIN_FACTS, CHAIN_RULES).known.has('contradiction')).toBe(true);
    for (const f of CHAIN_FACTS) expect(derive(CHAIN_FACTS, CHAIN_RULES, new Set([f])).known.has('contradiction'), f).toBe(false);
    const ids = new Set(CHAIN.map((l) => l.id));
    for (const r of CHAIN_RULES) for (const x of [...r.from, r.to]) expect(ids.has(x)).toBe(true);
  });

  it('the routes are independent as described', () => {
    const items = TRUST_ITEMS.map((t) => t.id);
    const without = (...off: string[]) => derive(items, TRUST_RULES, new Set(off)).known;
    for (const r of ROUTES) expect(without().has(r.id)).toBe(true);
    expect(without('referees').has('theorem')).toBe(true);
    expect(without('kernel').has('route-1995')).toBe(true);
    expect(without('kernel').has('route-claude')).toBe(false);
    expect(without('referees', 'statement').has('theorem')).toBe(false);
  });
});

describe('beyond Fermat', () => {
  it('the counterexamples to Euler’s conjecture are exact', () => {
    for (const c of EULER_COUNTEREXAMPLES) {
      expect(powerSumDifference(c.terms, c.total, c.k)).toBe(B(0));
      expect(c.terms.length).toBeLessThan(c.k);
    }
    expect(powerSumDifference([27, 84, 110, 133], 145, 5)).not.toBe(B(0));
  });

  it('the search finds 144 and nothing smaller', () => {
    const s = startFifthSearch(144);
    while (s.next <= 144) advanceFifthSearch(s);
    expect(s.found).toEqual([[27, 84, 110, 133, 144]]);
  }, 30_000);

  it('sorts exponents exactly', () => {
    expect(shapeOf(2, 3, 5)).toMatchObject({ shape: 'spherical', num: 31, den: 30 });
    for (const t of [[3, 3, 3], [2, 4, 4], [2, 3, 6]] as [number, number, number][]) expect(shapeOf(...t).shape).toBe('flat');
    expect(shapeOf(2, 3, 7)).toMatchObject({ shape: 'hyperbolic', num: 41, den: 42 });
  });

  it('finds the known coprime solutions', () => {
    expect(solveGeneral(2, 3, 9, 1e9)).toEqual([{ x: 13, y: 7, z: 2, value: 512 }]);
    expect(solveGeneral(5, 4, 2, 1e4)).toEqual([]);
    expect(solveGeneral(5, 2, 4, 1e4)).toContainEqual({ x: 2, y: 7, z: 3, value: 81 });
    expect(solveGeneral(3, 3, 3, 1e9)).toEqual([]);
    const pythag = solveGeneral(2, 2, 2, 10_000);
    expect(pythag).toHaveLength(16);
    for (const s of solveGeneral(2, 3, 4, 1e8)) expect(s.x ** 2 + s.y ** 3).toBe(s.z ** 4);
  });

  it('Beal: the recipe always gives a true equation with a common factor', () => {
    for (const [a, x, b, y, z] of [[1, 3, 2, 3, 4], [1, 3, 1, 3, 4], [2, 4, 3, 3, 5], [5, 3, 2, 5, 4]]) {
      const s = buildBeal(a, x, b, y, z)!;
      const c = checkBeal(s.A, x, s.B, y, s.C, z);
      expect(c.holds).toBe(true);
      expect(c.verdict).toBe('shares a factor');
    }
    expect(buildBeal(1, 3, 2, 3, 3)).toBeNull();
    expect(checkBeal(B(3), 3, B(6), 3, B(3), 5)).toMatchObject({ holds: true, common: B(3) });
    expect(checkBeal(B(2), 5, B(7), 2, B(3), 4).verdict).toBe('exponent too small');
    expect(checkBeal(B(2), 3, B(2), 3, B(2), 5).verdict).toBe('not equal');
  });
});

describe('the proof checker', () => {
  const run = (id: string) => {
    const e = CHECKER_EXAMPLES.find((x) => x.id === id)!;
    return checkProof(e.proof, parseFormula(e.goal), FERMAT_LIBRARY);
  };
  it('accepts the good proofs and rejects the bad ones for the right reason', () => {
    expect(run('fermat')).toMatchObject({ accepted: true, cited: ['empty', 'frey', 'ribet', 'wiles'], sorry: false });
    expect(run('contra').accepted).toBe(true);
    expect(run('gap')).toMatchObject({ accepted: false, sorry: true });
    expect(run('skip').verdict).toMatch(/line 5: line 4 needs Form, but line 3 says Curve/);
    expect(run('blank').accepted).toBe(false);
    const goal = parseFormula('A & B -> B & A');
    expect(checkProof('assume A & B\nright 1\nleft 1\npair 2 3\ndischarge 1 4', goal, FERMAT_LIBRARY).accepted).toBe(true);
  });

  it('is sound: nothing accepted without library facts is ever a non-tautology', () => {
    const names = ['A', 'B', 'C'];
    type F = ReturnType<typeof parseFormula>;
    const value = (f: F, v: Record<string, boolean>): boolean => (f.op === 'atom' ? v[f.name] : f.op === 'false' ? false : f.op === 'and' ? value(f.left, v) && value(f.right, v) : !value(f.left, v) || value(f.right, v));
    let seed = 7;
    const rnd = (n: number) => { seed = (seed * 48271) % 2147483647; return seed % n; };
    const formula = (d: number): string => (d === 0 || rnd(3) === 0 ? (rnd(6) === 0 ? 'False' : names[rnd(3)]) : `(${formula(d - 1)} ${rnd(2) ? '->' : '&'} ${formula(d - 1)})`);
    let checked = 0;
    for (let t = 0; t < 3000; t++) {
      const lines: string[] = [];
      for (let i = 1; i <= 7; i++) {
        const r = () => 1 + rnd(Math.max(1, i - 1));
        lines.push([`assume ${formula(1)}`, `mp ${r()} ${r()}`, `discharge ${r()} ${r()}`, `pair ${r()} ${r()}`, `left ${r()}`, `right ${r()}`, `absurd ${r()} ${formula(1)}`][i === 1 ? 0 : rnd(7)]);
      }
      const { lines: out } = checkProof(lines.join('\n'), { op: 'false' }, new Map());
      for (const l of out) {
        if (!l.ok || l.depends.length) continue;
        checked++;
        for (let m = 0; m < 8; m++) expect(value(l.formula!, { A: !!(m & 1), B: !!(m & 2), C: !!(m & 4) }), format(l.formula!)).toBe(true);
      }
    }
    expect(checked).toBeGreaterThan(200);
  });

  it('parses, prints and complains clearly', () => {
    for (const s of ['A → B → C', '(A → B) → C', 'A ∧ B → C', '(A ∧ B) ∧ C']) expect(format(parseFormula(format(parseFormula(s))))).toBe(format(parseFormula(s)));
    expect(format(parseFormula('not A'))).toBe('A → False');
    for (const bad of ['', 'A ->', '(A', 'A B', '-> A', '3']) expect(() => parseFormula(bad)).toThrow();
    expect(checkProof('', { op: 'false' }, new Map()).accepted).toBe(false);
    expect(checkProof('nonsense 1\nmp 9 9\nmp', { op: 'false' }, new Map()).lines.every((l) => !l.ok)).toBe(true);
  });
});

describe('statements and input', () => {
  it('a version has a counterexample in the box exactly when it is not Fermat’s', () => {
    for (const { value } of NUMBER_KINDS) for (const n of [1, 2, 3, 4]) expect(testStatement(value, n, 6, 9).counterexample === null, `${value} ${n}`).toBe(isFermat(value, n));
  });

  it('parses whole numbers', () => {
    expect(parseWhole('3^5', { min: 1, max: 1000 })).toEqual({ ok: true, value: B(243) });
    expect(parseWhole('−1 200', { min: -5000, max: 5000 })).toEqual({ ok: true, value: B(-1200) });
    for (const bad of ['', 'x', '1.5', '9^999', '0', '1/2']) expect(parseWhole(bad, { min: 1, max: 1e6 }).ok).toBe(false);
  });
});

describe('long proofs', () => {
  it('are rejected as a whole, not judged on their first lines', () => {
    const goal = parseFormula('A -> A');
    const steps = ['assume A', 'discharge 1 1'];
    while (steps.length < MAX_PROOF_LINES) steps.push('discharge 1 1');
    expect(checkProof(steps.join('\n'), goal, FERMAT_LIBRARY).accepted).toBe(true);
    const long = checkProof([...steps, 'nonsense'].join('\n'), goal, FERMAT_LIBRARY);
    expect(long.accepted).toBe(false);
    expect(long.verdict).toContain('at most');
  });
});
