import { describe, expect, it } from 'vitest';
import { MAX_SEARCH, PREDICATES, checkCase, divideOut, evaluate, formatPoly, fourWay, holds, relatives, substituteLinear } from '@/lib/proofs/implications';

describe('the four related statements', () => {
  it('finds no counterexample either way for “n² even ⇔ n even”', () => {
    const r = fourWay('sq-even', 'even', 10_000);
    expect(r.counterexamples.implication).toEqual([]);
    expect(r.counterexamples.converse).toEqual([]);
    expect(r.cells.pq).toBe(5_000);
  });

  it('refutes “n prime → n odd” at 2 and its converse at 1, 9, 15, …', () => {
    const r = fourWay('prime', 'odd', 100);
    expect(r.counterexamples.implication).toEqual([2]);
    expect(r.counterexamples.converse.slice(0, 4)).toEqual([1, 9, 15, 21]);
  });

  it('pairs the implication with its contrapositive and the converse with the inverse', () => {
    for (const p of PREDICATES) {
      for (const q of PREDICATES) {
        const r = fourWay(p.id, q.id, 500);
        expect(r.counterexamples.contrapositive).toEqual(r.counterexamples.implication);
        expect(r.counterexamples.inverse).toEqual(r.counterexamples.converse);
        const { pq, pNotQ, notPQ, neither } = r.cells;
        expect(pq + pNotQ + notPQ + neither).toBe(500);
      }
    }
  });

  it('agrees with a direct recount of the truth table', () => {
    const r = fourWay('one-mod4', 'two-squares', 2_000);
    let pNotQ = 0;
    for (let n = 1; n <= 2_000; n++) if (holds('one-mod4', n) && !holds('two-squares', n)) pNotQ++;
    expect(r.cells.pNotQ).toBe(pNotQ);
    expect(r.counterexamples.implication[0]).toBe(21);
    expect(r.counterexamples.converse[0]).toBe(2);
  });

  it('computes the predicates correctly', () => {
    expect([1, 2, 3, 4, 5, 9, 10, 25].filter((n) => holds('two-squares', n))).toEqual([1, 2, 4, 5, 9, 10, 25]);
    expect([1, 2, 3, 4, 97, 91].filter((n) => holds('prime', n))).toEqual([2, 3, 97]);
    expect(holds('square', 316 * 316)).toBe(true);
    expect(holds('square', MAX_SEARCH)).toBe(false);
    expect(holds('sq-div4', 6)).toBe(true);
    expect(holds('div4', 6)).toBe(false);
  });

  it('clamps the search range at both ends', () => {
    expect(fourWay('even', 'odd', 0).limit).toBe(1);
    expect(fourWay('even', 'odd', 1e9).limit).toBe(MAX_SEARCH);
    expect(() => fourWay('even', 'nonsense', 10)).toThrow();
  });

  it('words the relatives from the predicates', () => {
    const [even, odd] = PREDICATES;
    expect(relatives(even, odd).inverse).toBe('If n is odd, then n is even.');
    const sq = PREDICATES.find((p) => p.id === 'sq-even')!;
    expect(relatives(sq, even).contrapositive).toBe('If n is odd, then n² is odd.');
    expect(relatives(sq, even).converse).toBe('If n is even, then n² is even.');
  });
});

describe('algebra checked coefficient by coefficient', () => {
  it('expands f(mk + a)', () => {
    expect(substituteLinear([5, 0, 0, 1], 2, 1)).toEqual([6, 6, 12, 8]);
    expect(substituteLinear([0, 0, 1], 3, 2)).toEqual([4, 12, 9]);
    expect(formatPoly(substituteLinear([5, 0, 0, 1], 2, 1))).toBe('8k³ + 12k² + 6k + 6');
  });

  it('agrees with evaluating at many integers', () => {
    const f = [-3, 2, 0, 5, -1];
    for (const [m, a] of [
      [2, 1],
      [4, 3],
      [7, -2],
    ]) {
      const g = substituteLinear(f, m, a);
      for (let k = -30; k <= 30; k++) expect(evaluate(g, k)).toBe(evaluate(f, m * k + a));
    }
  });

  it('proves the contrapositive steps and rejects the one-case attempt at 8 | n² − 1', () => {
    expect(checkCase([0, 0, 1], { mul: 2, add: 1, modulus: 2, residue: 1 }).quotient).toEqual([0, 2, 2]);
    expect(checkCase([5, 0, 0, 1], { mul: 2, add: 1, modulus: 2, residue: 0 }).quotient).toEqual([3, 3, 6, 4]);
    expect(checkCase([-1, 0, 1], { mul: 2, add: 1, modulus: 8, residue: 0 }).quotient).toBeNull();
    expect(checkCase([-1, 0, 1], { mul: 4, add: 1, modulus: 8, residue: 0 }).quotient).toEqual([0, 1, 2]);
    expect(checkCase([-1, 0, 1], { mul: 4, add: 3, modulus: 8, residue: 0 }).quotient).toEqual([1, 3, 2]);
    expect(divideOut([3, 10], 2, 1)).toEqual([1, 5]);
  });
});
