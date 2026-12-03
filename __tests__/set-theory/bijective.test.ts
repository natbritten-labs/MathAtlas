import { describe, expect, it, vi } from 'vitest';
import { seededRng } from '@/lib/crypto/random';
import { binomial, catalan, derangements, factorial } from '@/lib/set-theory/counting';
import { fullMask } from '@/lib/set-theory/finite';
import {
  allDerangements,
  bestSpread,
  bitsToSubset,
  bracketsToPath,
  closestPair,
  countDerangementsBruteForce,
  dyckWords,
  factorialOverE,
  firstBadStep,
  fixedPoints,
  heights,
  holeCounts,
  inclusionExclusionTerms,
  isBalanced,
  latticeWords,
  layoutTree,
  oddPart,
  oddPartHoles,
  pairIds,
  pathToBrackets,
  pigeonholeBound,
  pointsToWord,
  positionsToWord,
  quarterOf,
  randomDrop,
  randomPermutation,
  reflect,
  reflectionCounts,
  simulateNights,
  stepSequences,
  subsetToBits,
  treeSize,
  treeToWord,
  wordToPoints,
  wordToPositions,
  wordToTree,
} from '@/lib/set-theory/bijective';

vi.setConfig({ testTimeout: 30_000 });

describe('subsets and bit strings', () => {
  it('is a bijection between the 2ⁿ subsets and the 2ⁿ bit strings, n ≤ 10', () => {
    for (let n = 0; n <= 10; n++) {
      const seen = new Set<string>();
      for (let m = 0; m <= fullMask(n); m++) {
        const bits = subsetToBits(m, n);
        expect(bits).toHaveLength(n);
        expect(bitsToSubset(bits)).toBe(m);
        seen.add(bits);
      }
      expect(seen.size).toBe(2 ** n);
    }
  });

  it('rejects strings that are not bit strings', () => {
    expect(bitsToSubset('10a')).toBeNull();
    expect(bitsToSubset('')).toBe(0);
  });
});

describe('brackets, Dyck paths and binary trees', () => {
  it('lists Catalan many distinct balanced words for n ≤ 8', () => {
    for (let n = 0; n <= 8; n++) {
      const words = dyckWords(n);
      expect(BigInt(words.length)).toBe(catalan(n));
      expect(new Set(words).size).toBe(words.length);
      for (const w of words) {
        expect(w).toHaveLength(2 * n);
        expect(isBalanced(w)).toBe(true);
      }
    }
    expect(dyckWords(3)).toEqual(['((()))', '(()())', '(())()', '()(())', '()()()']);
  });

  it('brackets ↔ path is the identity both ways, and paths never go below the axis', () => {
    for (let n = 0; n <= 8; n++)
      for (const w of dyckWords(n)) {
        const p = bracketsToPath(w);
        expect(pathToBrackets(p)).toBe(w);
        const h = heights(p);
        expect(Math.min(...h)).toBe(0);
        expect(h[h.length - 1]).toBe(0);
      }
  });

  it('word ↔ binary tree composes to the identity and the trees are distinct with n nodes', () => {
    for (let n = 0; n <= 8; n++) {
      const seen = new Set<string>();
      for (const w of dyckWords(n)) {
        const t = wordToTree(w);
        expect(t).not.toBeUndefined();
        expect(treeSize(t ?? null)).toBe(n);
        expect(treeToWord(t ?? null)).toBe(w);
        seen.add(JSON.stringify(t, (k, v) => (k === 'pair' ? undefined : v)));
      }
      expect(BigInt(seen.size)).toBe(catalan(n));
    }
    expect(wordToTree('())(')).toBeUndefined();
  });

  it('every tree with n nodes comes from a word: building all trees recursively gives the same set', () => {
    const trees = (n: number): string[] => {
      if (n === 0) return [''];
      const out: string[] = [];
      for (let k = 0; k < n; k++) for (const l of trees(k)) for (const r of trees(n - 1 - k)) out.push(`(${l})${r}`);
      return out;
    };
    for (let n = 0; n <= 7; n++) expect(trees(n).sort()).toEqual(dyckWords(n).slice().sort());
  });

  it('pair numbers match each "(" to its ")" and each tree node to its pair', () => {
    for (let n = 1; n <= 7; n++)
      for (const w of dyckWords(n)) {
        const ids = pairIds(w) ?? [];
        for (let p = 0; p < n; p++) {
          const at = ids.flatMap((id, i) => (id === p ? [i] : []));
          expect(at).toHaveLength(2);
          expect(w[at[0]]).toBe('(');
          expect(w[at[1]]).toBe(')');
          expect(isBalanced(w.slice(at[0] + 1, at[1]))).toBe(true);
        }
        const { nodes, leaves, width } = layoutTree(wordToTree(w) ?? null);
        expect(nodes.map((x) => x.pair).sort((a, b) => a - b)).toEqual([...Array(n).keys()]);
        expect(leaves).toHaveLength(n + 1);
        expect(width).toBe(2 * n + 1);
      }
    expect(pairIds(')(')).toBeNull();
    expect(layoutTree(null).leaves).toHaveLength(1);
  });
});

describe('lattice paths', () => {
  it('words ↔ paths ↔ positions are bijections counted by C(a + b, a)', () => {
    for (let a = 0; a <= 7; a++)
      for (let b = 0; b <= 7; b++) {
        const words = latticeWords(a, b);
        expect(BigInt(words.length)).toBe(binomial(a + b, a));
        expect(new Set(words).size).toBe(words.length);
        const subsets = new Set<string>();
        for (const w of words) {
          const pts = wordToPoints(w);
          expect(pts[pts.length - 1]).toEqual([a, b]);
          expect(pointsToWord(pts)).toBe(w);
          const pos = wordToPositions(w);
          expect(pos).toHaveLength(a);
          expect(positionsToWord(pos, a + b)).toBe(w);
          subsets.add(pos.join(','));
        }
        expect(subsets.size).toBe(words.length);
      }
    expect(pointsToWord([[0, 0], [1, 1]])).toBeNull();
  });
});

describe('the reflection principle', () => {
  it('maps the bad paths bijectively onto the paths ending at −2, for n ≤ 7', () => {
    for (let n = 1; n <= 7; n++) {
      const paths = stepSequences(n, n);
      const bad = paths.filter((p) => firstBadStep(p) >= 0);
      const images = new Set<string>();
      for (const p of bad) {
        const r = reflect(p);
        expect(r).not.toBeNull();
        const h = heights(r ?? []);
        expect(h[h.length - 1]).toBe(-2);
        expect(reflect(r ?? [])).toEqual(p); // an involution, so it is its own inverse
        images.add((r ?? []).join(','));
      }
      const targets = stepSequences(n - 1, n + 1);
      expect(images.size).toBe(targets.length); // injective and onto
      for (const t of targets) expect(images.has(t.join(','))).toBe(true);
      const counts = reflectionCounts(n);
      expect(BigInt(paths.length)).toBe(counts.all);
      expect(BigInt(bad.length)).toBe(counts.bad);
      expect(counts.good).toBe(catalan(n));
      // The good ones are exactly the Dyck paths.
      expect(paths.filter((p) => firstBadStep(p) < 0).map(pathToBrackets).sort()).toEqual(dyckWords(n).slice().sort());
    }
  });

  it('leaves good paths alone', () => {
    expect(reflect([1, -1, 1, -1])).toBeNull();
    expect(firstBadStep([1, -1, -1, 1])).toBe(2);
  });
});

describe('pigeonholes', () => {
  it('the best spread meets the bound ⌈n/m⌉ exactly, and every random drop reaches it', () => {
    const rng = seededRng(5);
    for (let n = 0; n <= 12; n++)
      for (let m = 1; m <= 8; m++) {
        const bound = pigeonholeBound(n, m) ?? -1;
        expect(Math.max(0, ...holeCounts(bestSpread(n, m), m))).toBe(bound);
        for (let t = 0; t < 30; t++) expect(Math.max(0, ...holeCounts(randomDrop(rng, n, m), m))).toBeGreaterThanOrEqual(bound);
      }
    expect(pigeonholeBound(3, 0)).toBeNull();
    expect(bestSpread(3, 0)).toEqual([]);
    expect(holeCounts([0, null, 1, 1], 2)).toEqual([1, 2]);
  });

  it('five random points in the unit square: two share a quarter and lie within √2/2', () => {
    const rng = seededRng(9);
    for (let t = 0; t < 2000; t++) {
      const pts = Array.from({ length: 5 }, () => [rng(), rng()] as [number, number]);
      const q = pts.map(([x, y]) => quarterOf(x, y));
      expect(new Set(q).size).toBeLessThan(5);
      expect((closestPair(pts) ?? { d: 9 }).d).toBeLessThanOrEqual(Math.SQRT2 / 2 + 1e-12);
    }
    // The four corners and the centre attain √2/2 exactly.
    const tight: [number, number][] = [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]];
    expect((closestPair(tight) ?? { d: 0 }).d).toBeCloseTo(Math.SQRT2 / 2, 12);
    expect(closestPair([[0, 0]])).toBeNull();
  });

  it('n + 1 numbers from 1…2n always contain a pair dividing one another', () => {
    const rng = seededRng(3);
    expect(oddPart(12)).toBe(3);
    expect(oddPart(1)).toBe(1);
    for (let n = 1; n <= 10; n++) {
      for (let t = 0; t < 200; t++) {
        const pool = Array.from({ length: 2 * n }, (_, i) => i + 1);
        const chosen: number[] = [];
        for (let k = 0; k <= n; k++) chosen.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
        const { pair } = oddPartHoles(chosen, n);
        expect(pair).not.toBeNull();
        const [a, b] = pair ?? [1, 3];
        expect(b % a).toBe(0);
      }
      // n + 1, …, 2n: n numbers with no such pair.
      const top = Array.from({ length: n }, (_, i) => n + 1 + i);
      expect(oddPartHoles(top, n).pair).toBeNull();
    }
  });
});

describe('derangements', () => {
  it('the inclusion–exclusion sum equals !n, with terms n!/k!, for n ≤ 20', () => {
    for (let n = 0; n <= 20; n++) {
      const terms = inclusionExclusionTerms(n);
      expect(terms).toHaveLength(n + 1);
      expect(terms[n].running).toBe(derangements(n));
      for (const t of terms) expect(t.size).toBe(factorial(n) / factorial(t.k));
      expect(terms[0].running).toBe(factorial(n));
    }
  });

  it('agrees with brute force over every permutation and with the list, n ≤ 8', () => {
    const known = [1, 0, 1, 2, 9, 44, 265, 1854, 14833]; // OEIS A000166
    for (let n = 0; n <= 8; n++) {
      expect(countDerangementsBruteForce(n)).toBe(known[n]);
      expect(BigInt(known[n])).toBe(derangements(n));
      const list = allDerangements(n);
      expect(list).toHaveLength(known[n]);
      expect(new Set(list.map((p) => p.join())).size).toBe(list.length);
      for (const p of list) {
        expect(fixedPoints(p)).toEqual([]);
        expect([...p].sort((a, b) => a - b)).toEqual([...Array(n).keys()]);
      }
    }
  });

  it('!n is the nearest whole number to n!/e for 1 ≤ n ≤ 20', () => {
    for (let n = 1; n <= 20; n++) expect(factorialOverE(n).rounded).toBe(derangements(n));
    expect(factorialOverE(4).text).toBe('8.829');
    expect(factorialOverE(0).text).toBe('0.368');
    expect(factorialOverE(1, 4).text).toBe('0.3679');
  });

  it('random permutations are permutations, and the simulated proportion is near !n/n!', () => {
    const rng = seededRng(21);
    for (let t = 0; t < 200; t++) {
      const p = randomPermutation(rng, 9);
      expect([...p].sort((a, b) => a - b)).toEqual([...Array(9).keys()]);
    }
    const nights = 20000;
    const hits = simulateNights(seededRng(4), 8, nights);
    expect(Math.abs(hits / nights - 14833 / 40320)).toBeLessThan(0.015);
    expect(simulateNights(seededRng(1), 1, 100)).toBe(0);
    expect(simulateNights(seededRng(1), 0, 10)).toBe(10);
  });
});
