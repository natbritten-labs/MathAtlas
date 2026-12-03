import { describe, expect, it } from 'vitest';
import { randomInt, seededRng, shuffle } from '@/lib/crypto/random';
import { divisorPoset, longestChain, subsetPoset } from '@/lib/set-theory/posets';
import {
  LETTERS,
  allChoiceFunctions,
  applyRealRule,
  blockedCandidates,
  chainRule,
  checkKeyIdentity,
  checkPartition,
  choiceFunctionCount,
  choiceIndex,
  gf2Combination,
  crossPosition,
  firstMembers,
  fmtReal,
  formatRealSet,
  formatWord,
  gf2Independent,
  gf2Rank,
  gf2Span,
  greedyExtend,
  independentRule,
  inverseWord,
  isMaximal,
  isReduced,
  leastNatural,
  matchingRule,
  maximumMatchingSize,
  multiply,
  parseNatSet,
  parseWord,
  pieceCounts,
  reduceInAnyOrder,
  reduceWord,
  reducedCount,
  reducedWords,
  type Letter,
  type RealSet,
} from '@/lib/set-theory/choice';

const randomWord = (rng: () => number, maxLen: number): string =>
  Array.from({ length: randomInt(rng, maxLen + 1) }, () => LETTERS[randomInt(rng, 4)]).join('');

describe('choice functions for finite families', () => {
  it('counts the product of the sizes, 0 with an empty set, 1 for the empty family', () => {
    expect(choiceFunctionCount([2, 3, 4])).toBe(BigInt(24));
    expect(choiceFunctionCount([5, 0, 2])).toBe(BigInt(0));
    expect(choiceFunctionCount([])).toBe(BigInt(1));
    expect(choiceFunctionCount(new Array(40).fill(2))).toBe(BigInt(2) ** BigInt(40));
    expect(() => choiceFunctionCount([-1])).toThrow(RangeError);
  });

  it('lists every choice function exactly once, matching the count', () => {
    const rng = seededRng(7);
    for (let t = 0; t < 40; t++) {
      const sizes = Array.from({ length: randomInt(rng, 5) }, () => randomInt(rng, 4));
      const all = allChoiceFunctions(sizes)!;
      expect(BigInt(all.length)).toBe(choiceFunctionCount(sizes));
      expect(new Set(all.map((f) => f.join(','))).size).toBe(all.length);
      for (const f of all) f.forEach((pick, k) => expect(pick).toBeLessThan(sizes[k]));
    }
    expect(allChoiceFunctions([])).toEqual([[]]);
    const sizes = [3, 1, 4, 2];
    allChoiceFunctions(sizes)!.forEach((f, i) => expect(choiceIndex(sizes, f)).toBe(BigInt(i)));
    expect(choiceIndex(sizes, [3, 0, 0, 0])).toBeNull();
    expect(choiceIndex(new Array(30).fill(6), new Array(30).fill(5))).toBe(BigInt(6) ** BigInt(30) - BigInt(1));
    expect(allChoiceFunctions([100, 100, 100])).toBeNull();
  });
});

describe('the least-element rule on sets of naturals', () => {
  const least = (text: string) => {
    const r = parseNatSet(text);
    if ('error' in r) throw new Error(r.error);
    return leastNatural(r.set);
  };

  it('picks the least element of typed sets', () => {
    expect(least('{12, 7, 30}')).toBe(7);
    expect(least('primes from 100')).toBe(101);
    expect(least('squares ≥ 50')).toBe(64);
    expect(least('multiples of 7 from 30')).toBe(35);
    expect(least('evens, odds from 9')).toBe(0);
    expect(least('20.., 15..18')).toBe(15);
    expect(least('9..3')).toBeNull();
    expect(least('')).toBeNull();
    expect(least('∅')).toBeNull();
  });

  it('agrees with a brute-force search over members', () => {
    for (const text of ['primes from 1000', 'squares from 17', 'odds from 4, multiples of 11 from 40', '5..9, 2', 'n ≥ 13']) {
      const r = parseNatSet(text);
      if ('error' in r) throw new Error(r.error);
      const first = firstMembers(r.set, 12);
      expect(first[0]).toBe(leastNatural(r.set));
      for (let i = 1; i < first.length; i++) expect(first[i]).toBeGreaterThan(first[i - 1]);
    }
    const p = parseNatSet('primes');
    if ('error' in p) throw new Error(p.error);
    expect(firstMembers(p.set, 10)).toEqual([2, 3, 5, 7, 11, 13, 17, 19, 23, 29]);
    expect(p.set.infinite).toBe(true);
  });

  it('reports what it cannot read', () => {
    expect('error' in parseNatSet('-3')).toBe(true);
    expect('error' in parseNatSet('apples')).toBe(true);
    expect('error' in parseNatSet('multiples of 0')).toBe(true);
    expect('error' in parseNatSet('99999999999999999')).toBe(true);
    expect('error' in parseNatSet('primes from 2000000000')).toBe(true);
    expect(leastNatural((parseNatSet('primes from 1000000000') as { set: Parameters<typeof leastNatural>[0] }).set)).toBe(1000000007);
    const finite = parseNatSet('1, 2, 3..5');
    expect('set' in finite && !finite.set.infinite).toBe(true);
  });
});

describe('rules on sets of reals', () => {
  const I = (lo: number, hi: number, loClosed: boolean, hiClosed: boolean, extra: Partial<RealSet> = {}): RealSet => ({ lo, hi, loClosed, hiClosed, ...extra });

  it('least element works only where the left end is closed and belongs', () => {
    expect(applyRealRule('least', I(0, 1, true, false))).toEqual({ ok: true, value: 0 });
    expect(applyRealRule('least', I(0, 1, false, false)).ok).toBe(false);
    expect(applyRealRule('least', I(-Infinity, Infinity, false, false)).ok).toBe(false);
    expect(applyRealRule('least', I(0, 1, true, true, { only: 'irrationals' })).ok).toBe(false);
    expect(applyRealRule('least', I(0, 1, true, true, { removed: [0] })).ok).toBe(false);
  });

  it('midpoint works for bounded intervals but not for unbounded or holed sets', () => {
    expect(applyRealRule('midpoint', I(0, 1, false, false))).toEqual({ ok: true, value: 0.5 });
    expect(applyRealRule('midpoint', I(2, 2, true, true))).toEqual({ ok: true, value: 2 });
    expect(applyRealRule('midpoint', I(-Infinity, Infinity, false, false, { only: 'rationals', removed: [0] })).ok).toBe(false);
    expect(applyRealRule('midpoint', I(0, 1, false, false, { removed: [0.5] })).ok).toBe(false);
    expect(applyRealRule('midpoint', I(0, 1, false, false, { only: 'irrationals' })).ok).toBe(false);
    expect(applyRealRule('midpoint', I(2, 2, true, false)).ok).toBe(false); // empty
  });

  it('formats sets and numbers without NaN', () => {
    expect(formatRealSet(I(-Infinity, Infinity, false, false, { only: 'rationals', removed: [0] }))).toBe('ℚ ∖ {0}');
    expect(formatRealSet(I(0, 1, false, false, { removed: [0.5] }))).toBe('(0, 1) ∖ {½}');
    expect(formatRealSet(I(0, Infinity, true, false))).toBe('[0, ∞)');
    expect(fmtReal(-1.5)).toBe('−1½');
    expect(fmtReal(NaN)).toBe('—');
  });
});

describe('extend until nothing more fits', () => {
  it('a greedy independent set over GF(2) is maximal, and every one has the rank as its size', () => {
    const rng = seededRng(11);
    for (let t = 0; t < 60; t++) {
      const vectors = Array.from({ length: 2 + randomInt(rng, 8) }, () => randomInt(rng, 16));
      const rule = independentRule(vectors);
      const order = shuffle(rng, Array.from({ length: vectors.length }, (_, i) => i));
      const chosen = greedyExtend(order, rule);
      expect(gf2Independent(chosen.map((c) => vectors[c]))).toBe(true);
      expect(isMaximal(vectors.length, chosen, rule)).toBe(true);
      expect(chosen.length).toBe(gf2Rank(vectors));
      // A maximal independent set spans everything the list spans.
      expect(gf2Span(chosen.map((c) => vectors[c])).size).toBe(gf2Span(vectors).size);
    }
    expect(gf2Independent([0])).toBe(false);
    for (let t = 0; t < 200; t++) {
      const vs = Array.from({ length: randomInt(rng, 5) }, () => randomInt(rng, 16));
      const target = randomInt(rng, 16);
      const combo = gf2Combination(target, vs);
      expect(combo !== null).toBe(gf2Span(vs).has(target));
      if (combo) expect(combo.reduce((s, i) => s ^ vs[i], 0)).toBe(target);
    }
    expect(gf2Combination(0, [5])).toEqual([]);
    expect(gf2Independent([1, 2, 3])).toBe(false);
    expect(gf2Independent([1, 2, 4, 8])).toBe(true);
  });

  it('a greedy matching is maximal, never bigger than a maximum one, and at least half its size', () => {
    const rng = seededRng(5);
    for (let t = 0; t < 60; t++) {
      const n = 3 + randomInt(rng, 5);
      const edges: [number, number][] = [];
      for (let u = 0; u < n; u++) for (let v = u + 1; v < n; v++) if (rng() < 0.4) edges.push([u, v]);
      const rule = matchingRule(edges);
      const chosen = greedyExtend(shuffle(rng, edges.map((_, i) => i)), rule);
      expect(isMaximal(edges.length, chosen, rule)).toBe(true);
      const best = maximumMatchingSize(edges);
      expect(chosen.length).toBeLessThanOrEqual(best);
      expect(2 * chosen.length).toBeGreaterThanOrEqual(best);
    }
    // A path of three edges: taking the middle one first is maximal but not maximum.
    const path: [number, number][] = [
      [0, 1],
      [1, 2],
      [2, 3],
    ];
    expect(greedyExtend([1, 0, 2], matchingRule(path))).toEqual([1]);
    expect(maximumMatchingSize(path)).toBe(2);
    expect(blockedCandidates(3, [1], matchingRule(path))).toEqual([0, 2]);
  });

  it('a greedy chain is a maximal chain, never longer than a longest one', () => {
    const rng = seededRng(3);
    for (const poset of [divisorPoset(60), subsetPoset(3), divisorPoset(36)]) {
      const n = poset.names.length;
      const rule = chainRule(poset.leq);
      for (let t = 0; t < 20; t++) {
        const chosen = greedyExtend(shuffle(rng, Array.from({ length: n }, (_, i) => i)), rule);
        expect(isMaximal(n, chosen, rule)).toBe(true);
        expect(chosen.length).toBeLessThanOrEqual(longestChain(poset.leq).length);
      }
    }
  });
});

describe('the free group on a and b', () => {
  it('reduction is confluent: any order of cancelling gives the same reduced word', () => {
    const rng = seededRng(2024);
    for (let t = 0; t < 500; t++) {
      const w = randomWord(rng, 16);
      const r = reduceWord(w);
      expect(isReduced(r)).toBe(true);
      for (let k = 0; k < 3; k++) expect(reduceInAnyOrder(w, (m) => randomInt(rng, m))).toBe(r);
    }
    expect(reduceWord('aAbBBb')).toBe('');
    expect(() => reduceWord('ac')).toThrow(RangeError);
  });

  it('satisfies the group axioms on random words', () => {
    const rng = seededRng(99);
    for (let t = 0; t < 300; t++) {
      const [u, v, w] = [0, 1, 2].map(() => reduceWord(randomWord(rng, 10)));
      expect(multiply(multiply(u, v), w)).toBe(multiply(u, multiply(v, w)));
      expect(multiply(u, '')).toBe(u);
      expect(multiply('', u)).toBe(u);
      expect(multiply(u, inverseWord(u))).toBe('');
      expect(multiply(inverseWord(u), u)).toBe('');
    }
    expect(multiply('a', 'b')).not.toBe(multiply('b', 'a')); // not commutative
  });

  it('has 4·3^(L−1) reduced words of length L', () => {
    for (let L = 0; L <= 8; L++) {
      const exact = reducedWords(L).filter((w) => w.length === L);
      expect(exact.length).toBe(reducedCount(L));
      expect(exact.every(isReduced)).toBe(true);
      expect(new Set(exact).size).toBe(exact.length);
    }
    expect(reducedCount(6)).toBe(972);
    const counts = pieceCounts(5);
    for (const p of LETTERS) expect(counts[p]).toEqual([0, 1, 3, 9, 27, 81]);
    expect(counts.e).toEqual([1, 0, 0, 0, 0, 0]);
  });

  it('splits into {e} and the four pieces W(a), W(a⁻¹), W(b), W(b⁻¹), disjointly', () => {
    for (let L = 0; L <= 7; L++) {
      const p = checkPartition(L);
      expect(p.ok).toBe(true);
      expect(p.sizes.e + p.sizes.a + p.sizes.A + p.sizes.b + p.sizes.B).toBe(p.total);
    }
  });

  it('satisfies the key identity W(x) ∪ x·W(x⁻¹) = F on all words up to length 7', () => {
    // x·W(x⁻¹) is computed from the words of W(x⁻¹) of length ≤ L + 1, since x cancels their first letter.
    for (const x of LETTERS as Letter[])
      for (let L = 0; L <= 7; L++) {
        const k = checkKeyIdentity(x, L);
        expect(k.ok).toBe(true);
        expect(k.missing).toEqual([]);
        expect(k.overlap).toEqual([]);
      }
    // Truncating both at the same length would be wrong: the longest words would be missing.
    const short = reducedWords(6).filter((w) => w[0] === 'A').map((w) => multiply('a', w));
    expect(short.some((w) => w.length === 6)).toBe(false);
  });

  it('draws distinct words at distinct points of the cross, and formats inverses', () => {
    const words = reducedWords(6);
    const keys = new Set(words.map((w) => crossPosition(w, 0.48).map((c) => c.toFixed(9)).join(',')));
    expect(keys.size).toBe(words.length);
    expect(formatWord('aBA')).toBe('ab⁻¹a⁻¹');
    expect(formatWord('')).toBe('e');
    expect(parseWord('a b⁻¹ a')).toBe('aBa');
    expect(parseWord("a a' b^-1")).toBe('B');
    expect(parseWord('A⁻¹')).toBe('a');
    expect(parseWord('e')).toBe('');
    expect(parseWord('ac')).toBeNull();
    expect(parseWord('⁻¹')).toBeNull();
    const rng = seededRng(8);
    for (let t = 0; t < 100; t++) {
      const w = reduceWord(randomWord(rng, 9));
      expect(parseWord(formatWord(w))).toBe(w);
    }
    // Shifting by a moves a⁻¹w to w: a point of the left arm goes to the point of w.
    expect(crossPosition(multiply('a', 'Ab'))).toEqual(crossPosition('b'));
  });
});
