import { describe, expect, it } from 'vitest';
import { countSolutions, isSatisfied, mulberry32, plantedKCnf, randomKCnf, type Formula } from '@/lib/complexity/cnf';
import {
  combine,
  countOrthogonalPairs,
  dot,
  dotMatrix,
  findOrthogonalPair,
  overlap,
  reduceToOV,
  solveViaOV,
  splitVariables,
} from '@/lib/complexity/orthogonal-vectors';

describe('split and list: CNF-SAT → Orthogonal Vectors', () => {
  it('splits variables evenly, or unevenly for odd n', () => {
    expect(splitVariables(6)).toEqual({ aVars: [1, 2, 3], bVars: [4, 5, 6] });
    expect(splitVariables(7)).toEqual({ aVars: [1, 2, 3], bVars: [4, 5, 6, 7] });
    expect(splitVariables(1)).toEqual({ aVars: [], bVars: [1] });
  });

  it('lists 2^|A| and 2^|B| vectors of dimension m', () => {
    const f = randomKCnf(9, 27, 3, mulberry32(4));
    const inst = reduceToOV(f);
    expect(inst.U).toHaveLength(16);
    expect(inst.V).toHaveLength(32);
    expect(inst.d).toBe(27);
    for (const h of [...inst.U, ...inst.V]) expect(h.bits).toHaveLength(27);
    expect(inst.U.length * inst.V.length).toBe(2 ** 9);
  });

  it('orthogonal pairs = satisfying assignments on 240 random CNFs (n ≤ 12, odd and even)', () => {
    const rng = mulberry32(2005);
    for (let trial = 0; trial < 240; trial++) {
      const n = 1 + (trial % 12);
      const k = Math.min(3, n);
      const m = Math.max(1, Math.round(n * (1 + rng() * 4)));
      const f = randomKCnf(n, m, k, rng);
      const inst = reduceToOV(f);
      const U = inst.U.map((h) => h.bits);
      const V = inst.V.map((h) => h.bits);
      expect(countOrthogonalPairs(U, V)).toBe(countSolutions(f));
    }
  });

  it('a pair is orthogonal exactly when the combined assignment satisfies the formula', () => {
    const rng = mulberry32(77);
    for (let trial = 0; trial < 20; trial++) {
      const f = randomKCnf(8, 20, 3, rng);
      const inst = reduceToOV(f);
      const products = dotMatrix(inst);
      for (let ai = 0; ai < inst.U.length; ai++) {
        for (let bi = 0; bi < inst.V.length; bi++) {
          const a = combine(inst, ai, bi);
          const p = products[ai * inst.V.length + bi];
          expect(p === 0).toBe(isSatisfied(f, a));
          // the overlapping coordinates are exactly the clauses the combined assignment violates
          const violated = f.clauses.map((c, j) => (c.some((l) => (l > 0 ? a[l] : !a[-l])) ? -1 : j)).filter((j) => j >= 0);
          expect(overlap(inst.U[ai].bits, inst.V[bi].bits)).toEqual(violated);
          expect(p).toBe(violated.length);
        }
      }
    }
  });

  it('every one of the 2ⁿ assignments appears exactly once as a pair', () => {
    const f: Formula = { n: 7, clauses: [[1, -5, 7]] };
    const inst = reduceToOV(f);
    const seen = new Set<string>();
    for (let ai = 0; ai < inst.U.length; ai++)
      for (let bi = 0; bi < inst.V.length; bi++) seen.add(combine(inst, ai, bi).slice(1).map(Number).join(''));
    expect(seen.size).toBe(128);
  });

  it('a clause with no literals in a half gives that half a 1 in every vector', () => {
    const f: Formula = { n: 4, clauses: [[3, 4]] };
    const inst = reduceToOV(f);
    expect(inst.U.every((h) => h.bits[0] === 1)).toBe(true);
    expect(inst.V.map((h) => h.bits[0])).toEqual([1, 0, 0, 0]);
  });

  it('solves planted formulas and rejects unsatisfiable ones through OV', () => {
    const rng = mulberry32(9);
    for (let trial = 0; trial < 30; trial++) {
      const { formula } = plantedKCnf(10, 45, 3, rng);
      const a = solveViaOV(formula);
      expect(a).not.toBeNull();
      expect(isSatisfied(formula, a!)).toBe(true);
    }
    const allEight: Formula = {
      n: 3,
      clauses: [0, 1, 2, 3, 4, 5, 6, 7].map((k) => [1, 2, 3].map((v, i) => ((k >> (2 - i)) & 1 ? -v : v))),
    };
    expect(solveViaOV(allEight)).toBeNull();
    const inst = reduceToOV(allEight);
    expect(findOrthogonalPair(inst.U.map((h) => h.bits), inst.V.map((h) => h.bits))).toBeNull();
  });

  it('dot counts shared ones', () => {
    expect(dot([1, 0, 1, 1], [1, 1, 0, 1])).toBe(2);
    expect(dot([1, 0, 0], [0, 1, 1])).toBe(0);
  });
});
