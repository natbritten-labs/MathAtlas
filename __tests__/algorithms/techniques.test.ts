import { describe, expect, it } from 'vitest';
import { counterexampleBound, fewestCoinsTable, greedyChange, greedyCounterexamples, greedySchedule, huffman, INTERVAL_RULES, maxDisjointBrute, optimalChange, overlaps, randomIntervals, symbolCounts } from '@/lib/algorithms/core/greedy';
import { countCalls, editAlignment, editDistanceBrute, editDistanceTable, fibCallTree, fibonacci, isSubsequence, knapsackBrute, knapsackChoice, knapsackTable, lcsTable, lcsTraceback, naiveFibCalls, subsetSumTable } from '@/lib/algorithms/core/dp';
import { failureFunction, horspoolSearch, kmpSearch, naiveSearch, rabinKarpSearch } from '@/lib/algorithms/core/strings';
import { evaluateAt, fftMultiply, fftStages, fromDigits, karatsuba, randomDigits, schoolbook, toDigits } from '@/lib/algorithms/core/multiply';
import { advanceBrute, bruteForceTour, distinctTours, doubleTreeTour, heldKarp, nearestNeighbourTour, startBrute, tourLength, twoOpt } from '@/lib/algorithms/core/tsp';
import { randomPoints } from '@/lib/algorithms/core/mst';
import { seededRng } from '@/lib/algorithms/core/random';
import { fft } from '@/lib/fourier/fft';
import { ALICE_CHAPTER_ONE } from '@/lib/algorithms/core/alice';

describe('greedy', () => {
  it('earliest finish is always optimal; the other rules are not', () => {
    const beaten = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
      const iv = randomIntervals(10, seed);
      const best = maxDisjointBrute(iv);
      for (const { value } of INTERVAL_RULES) {
        const chosen = greedySchedule(iv, value);
        for (let a = 0; a < chosen.length; a++) for (let b = a + 1; b < chosen.length; b++) expect(overlaps(iv[chosen[a]], iv[chosen[b]])).toBe(false);
        if (value === 'earliest-finish') expect(chosen.length).toBe(best);
        else if (chosen.length < best) beaten.add(value);
      }
    }
    expect(beaten).toEqual(new Set(['earliest-start', 'shortest']));
  });

  it('fewest clashes fails on the classic counterexample', () => {
    // Four disjoint intervals fit, but the middle of the second gap has the fewest clashes.
    const iv = [
      { start: 0, end: 2 },
      { start: 3, end: 5 },
      { start: 6, end: 8 },
      { start: 9, end: 11 },
      { start: 1, end: 4 },
      { start: 1, end: 4 },
      { start: 1, end: 4 },
      { start: 7, end: 10 },
      { start: 7, end: 10 },
      { start: 7, end: 10 },
      { start: 4, end: 7 },
    ];
    expect(maxDisjointBrute(iv)).toBe(4);
    expect(greedySchedule(iv, 'fewest-conflicts').length).toBe(3);
  });

  it('Huffman codes are prefix-free, within one bit of the entropy, and no worse than any other tree', () => {
    for (const text of ['abracadabra', 'aaaaaaab', ALICE_CHAPTER_ONE.slice(0, 3000)]) {
      const counts = symbolCounts(text);
      const h = huffman(counts);
      const codes = [...h.codes.values()];
      for (const a of codes) for (const b of codes) if (a !== b) expect(b.startsWith(a)).toBe(false);
      const n = Array.from(text).length;
      expect(h.bits / n).toBeGreaterThanOrEqual(h.entropy - 1e-9);
      expect(h.bits / n).toBeLessThan(h.entropy + 1);
      // Kraft equality for a full binary tree.
      expect(codes.reduce((s, c) => s + 2 ** -c.length, 0)).toBeCloseTo(1, 12);
    }
    expect(huffman(symbolCounts('aaaa')).codes.get('a')).toBe('0');
    expect(huffman([]).root).toBeNull();
    // abracadabra: a×5 b×2 r×2 c d → 23 bits.
    expect(huffman(symbolCounts('abracadabra')).bits).toBe(23);
  });

  it('greedy change works for pounds and pence, fails for pre-decimal coins and 1, 3, 4', () => {
    const decimal = [1, 2, 5, 10, 20, 50, 100, 200];
    expect(greedyCounterexamples(decimal, 1000)).toEqual([]);
    expect(greedyCounterexamples([1, 3, 4], 100)[0]).toBe(6);
    // Pence before 1971: penny, threepence, sixpence, shilling, florin, half crown.
    const old = [1, 3, 6, 12, 24, 30];
    const bad = greedyCounterexamples(old, 200);
    expect(bad[0]).toBe(48);
    expect(greedyChange(48, old)).toEqual([30, 12, 6]);
    expect(optimalChange(48, fewestCoinsTable(48, old))).toEqual([24, 24]);
    // Kozen–Zaks: the first counterexample is below the sum of the two largest coins.
    const rng = seededRng(12);
    for (let t = 0; t < 40; t++) {
      const coins = [1, ...Array.from({ length: 3 }, () => 2 + Math.floor(rng() * 30))];
      const all = greedyCounterexamples(coins, 300);
      const bound = counterexampleBound(coins);
      if (all.length) expect(all[0]).toBeLessThan(bound);
      else expect(greedyCounterexamples(coins, bound)).toEqual([]);
    }
    // The first failure can lie past the demo's 400 amounts while still below the bound.
    const wide = [1, 300, 450, 500];
    expect(greedyCounterexamples(wide, 400)).toEqual([]);
    expect(greedyCounterexamples(wide, counterexampleBound(wide))[0]).toBe(600);
    expect(greedyChange(3, [2])).toBeNull();
    expect(optimalChange(3, fewestCoinsTable(3, [2]))).toBeNull();
  });
});

describe('dynamic programming', () => {
  it('counts Fibonacci calls: 2F(n+1) − 1 naive, 2n − 1 memoised', () => {
    for (let n = 0; n <= 12; n++) {
      expect(countCalls(fibCallTree(n, false))).toBe(naiveFibCalls(n));
      expect(naiveFibCalls(n)).toBe(2 * Number(fibonacci(n + 1)) - 1);
      expect(countCalls(fibCallTree(n, true))).toBe(Math.max(1, 2 * n - 1));
    }
    expect(fibonacci(100).toString()).toBe('354224848179261915075');
  });

  it('edit distance and LCS agree with brute force, and the tracebacks are consistent', () => {
    const rng = seededRng(21);
    const word = () => Array.from({ length: Math.floor(rng() * 7) }, () => 'abc'[Math.floor(rng() * 3)]).join('');
    for (let t = 0; t < 200; t++) {
      const a = word();
      const b = word();
      const D = editDistanceTable(a, b);
      expect(D[a.length][b.length]).toBe(editDistanceBrute(a, b));
      const { ops } = editAlignment(a, b, D);
      expect(ops.filter((o) => o.op !== 'match').length).toBe(D[a.length][b.length]);
      const rebuilt = ops.map((o) => (o.op === 'delete' ? '' : o.op === 'insert' ? o.b : o.b)).join('');
      expect(rebuilt).toBe(b);
      const L = lcsTable(a, b);
      const { lcs } = lcsTraceback(a, b, L);
      expect(lcs.length).toBe(L[a.length][b.length]);
      expect(isSubsequence(lcs, a) && isSubsequence(lcs, b)).toBe(true);
    }
    expect(editDistanceTable('kitten', 'sitting')[6][7]).toBe(3);
  });

  it('knapsack table matches brute force, and the chosen items fit and add up', () => {
    const rng = seededRng(33);
    for (let t = 0; t < 50; t++) {
      const items = Array.from({ length: 1 + Math.floor(rng() * 10) }, () => ({ weight: 1 + Math.floor(rng() * 9), value: 1 + Math.floor(rng() * 20) }));
      const cap = Math.floor(rng() * 25);
      const K = knapsackTable(items, cap);
      const take = knapsackChoice(items, cap, K);
      expect(K[items.length][cap]).toBe(knapsackBrute(items, cap).best);
      expect(take.reduce((s, i) => s + items[i].weight, 0)).toBeLessThanOrEqual(cap);
      expect(take.reduce((s, i) => s + items[i].value, 0)).toBe(K[items.length][cap]);
    }
  });

  it('subset sum DP finds exactly the reachable totals', () => {
    const nums = [3, 5, 9];
    const { reachable } = subsetSumTable(nums, 20);
    const truth = new Set([0, 3, 5, 9, 8, 12, 14, 17]);
    reachable.forEach((r, s) => expect(r).toBe(truth.has(s)));
  });
});

describe('string matching', () => {
  it('KMP, Rabin–Karp and Horspool find exactly what the naive search finds', () => {
    const rng = seededRng(9);
    for (let t = 0; t < 300; t++) {
      const alpha = t % 2 ? 'ab' : 'abcd';
      const text = Array.from({ length: Math.floor(rng() * 60) }, () => alpha[Math.floor(rng() * alpha.length)]).join('');
      const pattern = Array.from({ length: 1 + Math.floor(rng() * 4) }, () => alpha[Math.floor(rng() * alpha.length)]).join('');
      const truth = naiveSearch(text, pattern).matches;
      expect(kmpSearch(text, pattern).matches).toEqual(truth);
      expect(horspoolSearch(text, pattern).matches).toEqual(truth);
      expect(rabinKarpSearch(text, pattern).matches).toEqual(truth);
      expect(rabinKarpSearch(text, pattern, 7).matches).toEqual(truth);
      expect(kmpSearch(text, pattern).comparisons).toBeLessThanOrEqual(2 * text.length);
    }
  });

  it('computes the failure function', () => {
    expect(failureFunction('abacabab')).toEqual([0, 0, 1, 0, 1, 2, 3, 2]);
    expect(failureFunction('aaaa')).toEqual([0, 1, 2, 3]);
  });

  it('the naive search is quadratic on aaa…ab, KMP linear', () => {
    const text = 'a'.repeat(2000);
    const pattern = 'a'.repeat(99) + 'b';
    expect(naiveSearch(text, pattern).comparisons).toBe(1901 * 100);
    expect(kmpSearch(text, pattern).comparisons).toBeLessThan(4000);
  });

  it('a small modulus causes false alarms, a large one hardly any', () => {
    const text = ALICE_CHAPTER_ONE;
    expect(rabinKarpSearch(text, 'rabbit', 13).spurious).toBeGreaterThan(100);
    expect(rabinKarpSearch(text, 'rabbit', 1_000_003).spurious).toBeLessThan(5);
    expect(rabinKarpSearch(text, 'Rabbit', 2 ** 31 - 1).matches).toEqual(naiveSearch(text, 'Rabbit').matches);
  });

  it('handles empty and oversized patterns and records attempts', () => {
    expect(naiveSearch('abc', '').matches).toEqual([]);
    expect(kmpSearch('ab', 'abc').matches).toEqual([]);
    expect(rabinKarpSearch('ab', 'abc').matches).toEqual([]);
    const r = kmpSearch('abababc', 'ababc', true);
    expect(r.attempts.at(-1)).toMatchObject({ shift: 2, match: true });
    expect(naiveSearch('ééé', 'é').matches).toEqual([0, 1, 2]);
  });
});

describe('multiplication', () => {
  it('schoolbook, Karatsuba and FFT agree with BigInt', () => {
    const rng = seededRng(77);
    for (const [da, db] of [
      [1, 1],
      [3, 5],
      [17, 17],
      [64, 50],
      [300, 300],
      [2000, 1999],
    ]) {
      const a = randomDigits(da, rng);
      const b = randomDigits(db, rng);
      const truth = (BigInt(a) * BigInt(b)).toString();
      const A = toDigits(a);
      const B = toDigits(b);
      expect(fromDigits(schoolbook(A, B).digits)).toBe(truth);
      expect(fromDigits(karatsuba(A, B).digits)).toBe(truth);
      const f = fftMultiply(A, B);
      expect(fromDigits(f.digits)).toBe(truth);
      expect(f.roundingError).toBeLessThan(0.1);
    }
    expect(fromDigits(schoolbook(toDigits('0'), toDigits('123')).digits)).toBe('0');
    expect(() => toDigits('12a')).toThrow();
  });

  it('Karatsuba uses 3^k single-digit products on 2^k digits', () => {
    for (let k = 0; k <= 8; k++) {
      const a = toDigits('9'.repeat(2 ** k));
      expect(karatsuba(a, a).multiplications).toBe(3 ** k);
      expect(schoolbook(a, a).multiplications).toBe(4 ** k);
    }
  });

  it('the stage-by-stage FFT matches the atlas FFT, and evaluation at the roots of unity', () => {
    const x = [3, 1, 4, 1, 5, 9, 2, 6];
    const stages = fftStages(x);
    const last = stages[stages.length - 1];
    const ref = fft(x);
    for (let k = 0; k < 8; k++) {
      expect(last.re[k]).toBeCloseTo(ref.re[k], 10);
      expect(last.im[k]).toBeCloseTo(ref.im[k], 10);
      const [re, im] = evaluateAt(x, Math.cos((-2 * Math.PI * k) / 8), Math.sin((-2 * Math.PI * k) / 8));
      expect(re).toBeCloseTo(ref.re[k], 10);
      expect(im).toBeCloseTo(ref.im[k], 10);
    }
    expect(stages).toHaveLength(4);
    expect(stages.slice(1).every((s) => s.pairs.length === 4)).toBe(true);
    expect(() => fftStages([1, 2, 3])).toThrow();
  });
});

describe('travelling salesman', () => {
  it('brute force and Held–Karp agree; heuristics are never better and double-tree is within 2×', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const pts = randomPoints(8, seed);
      const bf = bruteForceTour(pts);
      const hk = heldKarp(pts);
      expect(bf.checked).toBe(5040);
      expect(hk.length).toBeCloseTo(bf.length, 9);
      expect(tourLength(pts, hk.tour)).toBeCloseTo(hk.length, 9);
      expect(new Set(hk.tour).size).toBe(8);
      const nn = nearestNeighbourTour(pts);
      const opt = twoOpt(pts, nn).tour;
      const dt = doubleTreeTour(pts);
      for (const t of [nn, opt, dt.tour]) {
        expect(new Set(t).size).toBe(8);
        expect(tourLength(pts, t)).toBeGreaterThanOrEqual(bf.length - 1e-9);
      }
      expect(tourLength(pts, opt)).toBeLessThanOrEqual(tourLength(pts, nn) + 1e-9);
      expect(tourLength(pts, dt.tour)).toBeLessThanOrEqual(2 * dt.treeLength + 1e-9);
      expect(dt.treeLength).toBeLessThan(bf.length);
    }
  });

  it('counts (n − 1)!/2 tours and resumes the brute force in chunks', () => {
    expect([3, 4, 5, 10].map(distinctTours)).toEqual([1, 3, 12, 181440]);
    const pts = randomPoints(7, 2);
    let s = startBrute(7);
    while (!s.done) s = advanceBrute(pts, s, 37);
    expect(s.checked).toBe(720);
    expect(s.bestLength).toBeCloseTo(bruteForceTour(pts).length, 12);
    expect(heldKarp([]).length).toBe(0);
    expect(heldKarp(randomPoints(1, 1)).tour).toEqual([0]);
  });
});
