import { describe, expect, it } from 'vitest';
import {
  EQUAL_BLOCKS, GUESS_PAIR, INCREMENT, MACHINES, PALINDROME, history, isDeterministic, run, runNondeterministic,
  statesOf, symbolsOf, tapeContents,
} from '@/lib/pnp/turing';
import {
  PETERSEN, chromaticNumber, completeGraph, cycleGraph, findColouring, findHamiltonianPath, findIsomorphism,
  isClique, isHamiltonianCycle, isHamiltonianPath, isIndependentSet, isIsomorphism, isProperColouring, isVertexCover,
  maxClique, maxIndependentSet, minVertexCover, permuteGraph, randomGraph, randomPermutation,
} from '@/lib/pnp/graphs';
import { countRoots, finv, fmul, fpow, interpolate, interpolateAt, polyDegree, polyEval, polyMul } from '@/lib/pnp/field';
import {
  andTable, depth, evaluate, majorityTable, minimalFormulaSizes, parityTable, truthTable, variableTable, type Circuit,
} from '@/lib/pnp/circuits';
import { mulberry32 } from '@/lib/complexity/cnf';

describe('Turing machines', () => {
  it('palindromes', () => {
    for (const [s, want] of [['', true], ['0', true], ['0110', true], ['10101', true], ['01', false], ['1101', false]] as const) {
      expect(run(PALINDROME, s).accepted).toBe(want);
    }
    // Quadratic time: doubling the input roughly quadruples the steps.
    const t20 = run(PALINDROME, '01'.repeat(5) + '10'.repeat(5)).steps;
    const t40 = run(PALINDROME, '01'.repeat(10) + '10'.repeat(10)).steps;
    expect(t40 / t20).toBeGreaterThan(3.3);
    expect(t40 / t20).toBeLessThan(4.3);
  });
  it('binary increment', () => {
    for (let n = 0; n < 40; n++) {
      const r = run(INCREMENT, n.toString(2));
      expect(r.accepted).toBe(true);
      expect(parseInt(tapeContents(r.final), 2)).toBe(n + 1);
    }
  });
  it('equal blocks', () => {
    expect(run(EQUAL_BLOCKS, 'aaabbb').accepted).toBe(true);
    expect(run(EQUAL_BLOCKS, '').accepted).toBe(true);
    for (const s of ['aab', 'abb', 'ba', 'abab', 'b']) expect(run(EQUAL_BLOCKS, s).accepted).toBe(false);
  });
  it('history ends in a halting state and counts steps', () => {
    const h = history(PALINDROME, '0110');
    expect(h[h.length - 1].state).toBe('accept');
    expect(h.length - 1).toBe(run(PALINDROME, '0110').steps);
  });
  it('nondeterminism', () => {
    expect(isDeterministic(PALINDROME)).toBe(true);
    expect(isDeterministic(GUESS_PAIR)).toBe(false);
    const brute = (s: string) => [...s].some((c, i) => s[i + 3] === c);
    for (let x = 0; x < 256; x++) {
      const s = x.toString(2).padStart(8, '0');
      expect(runNondeterministic(GUESS_PAIR, s).accepted).toBe(brute(s));
    }
    expect(runNondeterministic(GUESS_PAIR, '0100').acceptingChoices).not.toBeNull();
  });
  it('describes its own alphabet and states', () => {
    for (const m of MACHINES) {
      expect(statesOf(m)).toContain('accept');
      expect(symbolsOf(m)).toContain('_');
    }
  });
});

describe('graphs', () => {
  it('Petersen graph facts', () => {
    expect(PETERSEN.edges.length).toBe(15);
    expect(maxClique(PETERSEN).length).toBe(2);
    expect(maxIndependentSet(PETERSEN).length).toBe(4);
    expect(minVertexCover(PETERSEN).length).toBe(6);
    expect(chromaticNumber(PETERSEN)).toBe(3);
    expect(findHamiltonianPath(PETERSEN)).not.toBeNull();
    expect(findHamiltonianPath(PETERSEN, true)).toBeNull();
  });
  it('solvers return certificates the verifiers accept', () => {
    const rng = mulberry32(11);
    for (let trial = 0; trial < 40; trial++) {
      const g = randomGraph(9, 0.2 + 0.6 * rng(), rng);
      const clique = maxClique(g);
      expect(isClique(g, clique)).toBe(true);
      const ind = maxIndependentSet(g);
      expect(isIndependentSet(g, ind)).toBe(true);
      const cover = minVertexCover(g);
      expect(isVertexCover(g, cover)).toBe(true);
      expect(cover.length + ind.length).toBe(g.n);
      const k = chromaticNumber(g);
      expect(isProperColouring(g, findColouring(g, k)!)).toBe(true);
      expect(findColouring(g, k - 1)).toBeNull();
      expect(k).toBeGreaterThanOrEqual(clique.length);
      const path = findHamiltonianPath(g);
      if (path) expect(isHamiltonianPath(g, path)).toBe(true);
      const cyc = findHamiltonianPath(g, true);
      if (cyc) expect(isHamiltonianCycle(g, cyc)).toBe(true);
    }
  });
  it('brute-force agreement on tiny graphs', () => {
    const rng = mulberry32(5);
    for (let trial = 0; trial < 30; trial++) {
      const g = randomGraph(6, 0.5, rng);
      let best = 0;
      for (let mask = 0; mask < 64; mask++) {
        const vs = [0, 1, 2, 3, 4, 5].filter((v) => mask & (1 << v));
        if (isClique(g, vs)) best = Math.max(best, vs.length);
      }
      expect(maxClique(g).length).toBe(best);
    }
    expect(findHamiltonianPath(cycleGraph(7), true)).not.toBeNull();
    expect(chromaticNumber(cycleGraph(7))).toBe(3);
    expect(chromaticNumber(cycleGraph(8))).toBe(2);
    expect(chromaticNumber(completeGraph(5))).toBe(5);
  });
  it('isomorphism', () => {
    const rng = mulberry32(9);
    for (let trial = 0; trial < 20; trial++) {
      const g = randomGraph(8, 0.4, rng);
      const perm = randomPermutation(8, rng);
      const h = permuteGraph(g, perm);
      expect(isIsomorphism(g, h, perm)).toBe(true);
      const found = findIsomorphism(g, h);
      expect(found).not.toBeNull();
      expect(isIsomorphism(g, h, found!)).toBe(true);
    }
    // Two 6-vertex, 2-regular graphs that are not isomorphic: a hexagon and two triangles.
    const twoTriangles = { n: 6, edges: [[0, 1], [1, 2], [0, 2], [3, 4], [4, 5], [3, 5]] as Array<[number, number]> };
    expect(findIsomorphism(cycleGraph(6), twoTriangles)).toBeNull();
  });
});

describe('finite fields', () => {
  const p = 101;
  it('inverses and powers', () => {
    for (let a = 1; a < p; a++) expect(fmul(a, finv(a, p), p)).toBe(1);
    expect(fpow(2, 100, p)).toBe(1);
  });
  it('interpolation recovers a polynomial', () => {
    const f = [7, 0, 3, 99, 5];
    const pts = [0, 1, 2, 3, 4].map((x) => [x, polyEval(f, x, p)] as const);
    expect(interpolate(pts, p)).toEqual(f);
    for (let x = 0; x < p; x++) expect(interpolateAt(pts, x, p)).toBe(polyEval(f, x, p));
  });
  it('a non-zero polynomial of degree d has at most d roots', () => {
    const f = polyMul(polyMul([p - 3, 1], [p - 20, 1], p), [1, 0, 1], p); // (x − 3)(x − 20)(x² + 1)
    expect(polyDegree(f)).toBe(4);
    expect(countRoots(f, p)).toBe(4); // −1 is a square mod 101, so x² + 1 has two roots
    expect(countRoots([1, 0, 1], 103)).toBe(0);
  });
});

describe('Boolean circuits', () => {
  it('evaluates a hand-built circuit', () => {
    // XOR from AND, OR, NOT: (a OR b) AND NOT (a AND b)
    const xor: Circuit = {
      inputs: 2,
      gates: [{ op: 'OR', a: 0, b: 1 }, { op: 'AND', a: 0, b: 1 }, { op: 'NOT', a: 3 }, { op: 'AND', a: 2, b: 4 }],
    };
    expect(truthTable(xor)).toBe(parityTable(2));
    expect(evaluate(xor, [1, 0])).toBe(true);
    expect(evaluate(xor, [1, 1])).toBe(false);
    expect(depth(xor)).toBe(3);
    expect(variableTable(0, 2)).toBe(0b1010);
    expect(variableTable(1, 2)).toBe(0b1100);
  });
  it('minimal formula sizes for 2 and 3 inputs', () => {
    const two = minimalFormulaSizes(2);
    expect(two.complete).toBe(true);
    expect(two.size.size).toBe(16);
    expect(two.size.get(andTable(2))).toBe(1);
    expect(two.size.get(parityTable(2))).toBe(3);
    expect(two.maxSize).toBe(3);
    const three = minimalFormulaSizes(3);
    expect(three.complete).toBe(true);
    expect(three.size.size).toBe(256);
    expect(three.histogram.reduce((a, b) => a + b, 0)).toBe(256);
    expect(three.size.get(andTable(3))).toBe(2);
    expect(three.size.get(majorityTable(3))).toBe(4);
    // Parity is the hardest function of three inputs for AND/OR formulas.
    expect(three.size.get(parityTable(3))).toBe(three.maxSize);
  });
  it('with XOR gates parity becomes cheap', () => {
    const three = minimalFormulaSizes(3, ['AND', 'OR', 'XOR']);
    expect(three.size.get(parityTable(3))).toBe(2);
  });
});
