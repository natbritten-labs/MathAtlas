import { describe, expect, it } from 'vitest';
import { seededRng } from '@/lib/crypto/random';
import {
  allSubsets,
  bitString,
  complement,
  difference,
  formatSet,
  fromMembers,
  fullMask,
  has,
  intersection,
  isProperSubset,
  isSubset,
  members,
  size,
  subsetsOf,
  symmetricDifference,
  union,
  vennRegions,
} from '@/lib/set-theory/finite';
import {
  bell,
  binomial,
  catalan,
  derangements,
  factorial,
  fallingFactorial,
  formatBig,
  functionCount,
  stirling2,
  surjectionCount,
} from '@/lib/set-theory/counting';
import {
  allFunctions,
  classify,
  compose,
  cycles,
  identityFunction,
  image,
  imageOf,
  injectiveProbability,
  injectiveProbabilityWeighted,
  inverse,
  leftInverse,
  preimage,
  rightInverse,
} from '@/lib/set-theory/functions';
import {
  allPartitions,
  antisymmetric,
  asFunction,
  blocksOf,
  divisibility,
  equivalenceClasses,
  equivalenceClosure,
  extremes,
  fromPairs,
  hasseEdges,
  hasseLevels,
  inclusion,
  isEquivalence,
  isPartialOrder,
  isTotal,
  reflexive,
  relationFrom,
  relationFromPartition,
  symmetric,
  topologicalOrder,
  transitive,
  transitiveClosure,
} from '@/lib/set-theory/relations';
import {
  OMEGA,
  ONE_ORD,
  ZERO_ORD,
  add,
  compare,
  equals,
  evaluate,
  format,
  formatHereditary,
  goodstein,
  hereditary,
  isLimit,
  isSuccessor,
  mul,
  nat,
  omegaPow,
  successor,
  type Ordinal,
} from '@/lib/set-theory/ordinals';

describe('finite sets as masks', () => {
  it('round-trips members and counts them', () => {
    const m = fromMembers([3, 0, 2, 3]);
    expect(m).toBe(13);
    expect(members(m)).toEqual([0, 2, 3]);
    expect(size(m)).toBe(3);
    expect(has(m, 2)).toBe(true);
    expect(has(m, 1)).toBe(false);
    expect(formatSet(m, ['a', 'b', 'c', 'd'])).toBe('{a, c, d}');
    expect(formatSet(0)).toBe('∅');
    expect(bitString(m, 5)).toBe('10110');
    expect(fullMask(30)).toBe(2 ** 30 - 1);
  });

  it('satisfies De Morgan, absorption and distributivity on random sets', () => {
    const rng = seededRng(7);
    const n = 12;
    for (let t = 0; t < 300; t++) {
      const a = Math.floor(rng() * 4096);
      const b = Math.floor(rng() * 4096);
      const c = Math.floor(rng() * 4096);
      expect(complement(union(a, b), n)).toBe(intersection(complement(a, n), complement(b, n)));
      expect(complement(intersection(a, b), n)).toBe(union(complement(a, n), complement(b, n)));
      expect(union(a, intersection(a, b))).toBe(a);
      expect(intersection(a, union(b, c))).toBe(union(intersection(a, b), intersection(a, c)));
      expect(symmetricDifference(a, b)).toBe(union(difference(a, b), difference(b, a)));
      expect(size(union(a, b))).toBe(size(a) + size(b) - size(intersection(a, b)));
    }
  });

  it('lists all subsets by size, and the subsets of a set', () => {
    const all = allSubsets(4);
    expect(all.length).toBe(16);
    expect(all.map(size)).toEqual([0, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 4]);
    const sub = subsetsOf(fromMembers([1, 4, 6]));
    expect(sub.length).toBe(8);
    expect(sub.every((s) => isSubset(s, fromMembers([1, 4, 6])))).toBe(true);
    expect(isProperSubset(5, 5)).toBe(false);
    expect(isProperSubset(1, 5)).toBe(true);
  });

  it('splits the universe into Venn regions', () => {
    const a = fromMembers([0, 1, 2, 3]);
    const b = fromMembers([2, 3, 4, 5]);
    const regions = vennRegions(8, [a, b]);
    expect(regions.map(members)).toEqual([[6, 7], [0, 1], [4, 5], [2, 3]]);
  });
});

describe('exact counting', () => {
  it('matches known sequences', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => Number(bell(n)))).toEqual([1, 1, 2, 5, 15, 52, 203, 877, 4140, 21147]);
    expect([0, 1, 2, 3, 4, 5, 6, 7, 8].map((n) => Number(derangements(n)))).toEqual([1, 0, 1, 2, 9, 44, 265, 1854, 14833]);
    expect([0, 1, 2, 3, 4, 5, 6].map((n) => Number(catalan(n)))).toEqual([1, 1, 2, 5, 14, 42, 132]);
    expect(Number(stirling2(5, 2))).toBe(15);
    expect(Number(stirling2(10, 5))).toBe(42525);
    expect(stirling2(3, 5)).toBe(BigInt(0));
    expect(factorial(20).toString()).toBe('2432902008176640000');
    expect(binomial(52, 5).toString()).toBe('2598960');
    expect(fallingFactorial(365, 3).toString()).toBe(String(365 * 364 * 363));
    expect(fallingFactorial(2, 3)).toBe(BigInt(0));
    expect(functionCount(0, 0)).toBe(BigInt(1));
    expect(functionCount(3, 0)).toBe(BigInt(0));
  });

  it('counts injections and surjections like brute force does', () => {
    for (let n = 0; n <= 5; n++)
      for (let m = 0; m <= 5; m++) {
        const fs = allFunctions(n, m);
        expect(BigInt(fs.length)).toBe(functionCount(n, m));
        expect(BigInt(fs.filter((f) => classify(f, m).injective).length)).toBe(fallingFactorial(m, n));
        expect(BigInt(fs.filter((f) => classify(f, m).surjective).length)).toBe(surjectionCount(n, m));
      }
  });

  it('formats big numbers with thin spaces and a real minus', () => {
    expect(formatBig(factorial(15))).toBe('1 307 674 368 000');
    expect(formatBig(-1234)).toBe('−1 234');
    expect(formatBig(12)).toBe('12');
  });
});

describe('functions between finite sets', () => {
  it('classifies with witnesses', () => {
    const c = classify([0, 1, 1], 3);
    expect(c.injective).toBe(false);
    expect(c.collision).toEqual([1, 2]);
    expect(c.missed).toEqual([2]);
    expect(classify([2, 0, 1], 3).bijective).toBe(true);
    const partial = classify([0, null, 1], 2);
    expect(partial.total).toBe(false);
    expect(partial.surjective).toBe(false);
    expect(partial.undrawn).toEqual([1]);
    expect(classify([], 0).bijective).toBe(true); // the empty function
    expect(classify([], 2).surjective).toBe(false);
  });

  it('computes images, preimages and compositions', () => {
    const f = [2, 0, 2, 3];
    expect(image(f)).toEqual([0, 2, 3]);
    expect(preimage(f, [2])).toEqual([0, 2]);
    expect(imageOf(f, [0, 2])).toEqual([2]);
    expect(compose([1, 1, 0, 2], f)).toEqual([0, 1, 0, 2]);
    expect(compose([0], [1])).toBeNull();
  });

  it('builds inverses exactly when the theory says they exist', () => {
    const rng = seededRng(11);
    for (let t = 0; t < 400; t++) {
      const n = 1 + Math.floor(rng() * 5);
      const m = 1 + Math.floor(rng() * 5);
      const f = Array.from({ length: n }, () => Math.floor(rng() * m));
      const c = classify(f, m);
      const g = leftInverse(f, m);
      const h = rightInverse(f, m);
      expect(g !== null).toBe(c.injective);
      expect(h !== null).toBe(c.surjective);
      if (g) expect(compose(g, f)).toEqual(identityFunction(n));
      if (h) expect(compose(f, h)).toEqual(identityFunction(m));
      const inv = inverse(f, m);
      expect(inv !== null).toBe(c.bijective);
      if (inv) {
        expect(compose(inv, f)).toEqual(identityFunction(n));
        expect(compose(f, inv)).toEqual(identityFunction(m));
      }
    }
  });

  it('finds the cycles of a permutation', () => {
    expect(cycles([1, 2, 0, 4, 3, 5])).toEqual([[0, 1, 2], [3, 4], [5]]);
    expect(cycles([0, 0])).toBeNull();
  });

  it('gives the birthday probabilities', () => {
    // 23 people: 1 − 0.507297… (the classic figure).
    expect(injectiveProbability(23, 365)).toBeCloseTo(0.492702765676, 10);
    expect(injectiveProbability(366, 365)).toBe(0);
    const equal = new Array(365).fill(1);
    expect(injectiveProbabilityWeighted(23, equal)).toBeCloseTo(injectiveProbability(23, 365), 12);
    expect(injectiveProbabilityWeighted(3, [1, 1, 0])).toBe(0);
    // Unequal weights make a collision more likely (Munford 1977).
    const skew = equal.map((_, i) => (i < 180 ? 1.1 : 0.9));
    expect(injectiveProbabilityWeighted(23, skew)).toBeLessThan(injectiveProbability(23, 365));
  });
});

describe('relations', () => {
  it('checks properties with witnesses', () => {
    const lt = relationFrom(4, (a, b) => a < b);
    expect(reflexive(lt)).toEqual({ holds: false, witness: [0] });
    expect(transitive(lt).holds).toBe(true);
    expect(antisymmetric(lt).holds).toBe(true);
    const r = fromPairs(3, 3, [[0, 1], [1, 2]]);
    expect(transitive(r)).toEqual({ holds: false, witness: [0, 1, 2] });
    expect(symmetric(r)).toEqual({ holds: false, witness: [0, 1] });
    expect(isTotal(relationFrom(4, (a, b) => a <= b))).toBe(true);
    expect(asFunction(fromPairs(2, 3, [[0, 2], [1, 2]]))).toEqual([2, 2]);
    expect(asFunction(fromPairs(2, 3, [[0, 2]]))).toBeNull();
  });

  it('closures are the smallest relations with the property', () => {
    const rng = seededRng(3);
    for (let t = 0; t < 100; t++) {
      const n = 1 + Math.floor(rng() * 6);
      const r = relationFrom(n, () => rng() < 0.25);
      const tc = transitiveClosure(r);
      expect(transitive(tc).holds).toBe(true);
      expect(transitiveClosure(tc)).toEqual(tc);
      const ec = equivalenceClosure(r);
      expect(isEquivalence(ec)).toBe(true);
      for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (r[a][b]) expect(ec[a][b]).toBe(true);
    }
  });

  it('matches partitions with equivalence relations, Bell(n) of each', () => {
    for (let n = 0; n <= 7; n++) {
      const ps = allPartitions(n);
      expect(BigInt(ps.length)).toBe(bell(n));
      for (const p of ps.slice(0, 40)) {
        const blocks = blocksOf(p);
        expect(equivalenceClasses(relationFromPartition(n, blocks))).toEqual(blocks);
      }
    }
    expect(equivalenceClasses(relationFrom(3, (a, b) => a <= b))).toBeNull();
    const mod3 = relationFrom(9, (a, b) => (a - b) % 3 === 0);
    expect(equivalenceClasses(mod3)).toEqual([[0, 3, 6], [1, 4, 7], [2, 5, 8]]);
  });

  it('draws Hasse diagrams for divisibility and inclusion', () => {
    const values = [1, 2, 3, 4, 6, 12];
    const div = divisibility(values);
    expect(isPartialOrder(div)).toBe(true);
    const edges = hasseEdges(div)!.map(([a, b]) => [values[a], values[b]]);
    expect(edges).toEqual([[1, 2], [1, 3], [2, 4], [2, 6], [3, 6], [4, 12], [6, 12]]);
    expect(hasseLevels(div)).toEqual([0, 1, 1, 2, 2, 3]);
    expect(extremes(div)).toEqual({ minimal: [0], maximal: [5], least: 0, greatest: 5 });
    const ex = extremes(divisibility([2, 3, 4, 5, 6]))!;
    expect(ex.minimal).toEqual([0, 1, 3]);
    expect(ex.least).toBeNull();
    const subsets = allSubsets(3);
    expect(hasseEdges(inclusion(subsets))!.length).toBe(12); // edges of a cube
    expect(hasseEdges(relationFrom(3, (a, b) => a !== b))).toBeNull();
  });

  it('finds topological orders and spots cycles', () => {
    const r = fromPairs(4, 4, [[2, 0], [0, 1], [3, 1]]);
    const order = topologicalOrder(r)!;
    expect(order).toEqual([2, 0, 3, 1]);
    expect(topologicalOrder(fromPairs(2, 2, [[0, 1], [1, 0]]))).toBeNull();
  });
});

describe('ordinals below ε₀', () => {
  const w = OMEGA;
  const w2 = omegaPow(nat(2));

  it('is not commutative', () => {
    expect(equals(add(ONE_ORD, w), w)).toBe(true);
    expect(compare(add(w, ONE_ORD), w)).toBeGreaterThan(0);
    expect(equals(mul(nat(2), w), w)).toBe(true);
    expect(format(mul(w, nat(2)))).toBe('ω·2');
    expect(equals(mul(w, nat(2)), add(w, w))).toBe(true);
    expect(format(mul(add(w, ONE_ORD), nat(2)))).toBe('ω·2 + 1');
    expect(equals(mul(add(w, ONE_ORD), w), w2)).toBe(true);
    expect(format(mul(w, add(w, ONE_ORD)))).toBe('ω^2 + ω');
    expect(format(add(w, w2))).toBe('ω^2');
    expect(format(omegaPow(w))).toBe('ω^(ω)');
    expect(format(omegaPow(add(w, ONE_ORD)))).toBe('ω^(ω + 1)');
    expect(format(ZERO_ORD)).toBe('0');
  });

  it('classifies successors and limits', () => {
    expect(isSuccessor(nat(5))).toBe(true);
    expect(isLimit(w)).toBe(true);
    expect(isLimit(ZERO_ORD)).toBe(false);
    expect(isSuccessor(successor(w2))).toBe(true);
    expect(isLimit(mul(w, nat(3)))).toBe(true);
  });

  const randomOrdinal = (rng: () => number, depth: number): Ordinal => {
    const k = Math.floor(rng() * 3);
    const terms: { exp: Ordinal; coeff: number }[] = [];
    for (let i = 0; i < k; i++) terms.push({ exp: depth > 0 ? randomOrdinal(rng, depth - 1) : ZERO_ORD, coeff: 1 + Math.floor(rng() * 3) });
    terms.sort((a, b) => compare(b.exp, a.exp));
    const out: { exp: Ordinal; coeff: number }[] = [];
    for (const t of terms) {
      const last = out[out.length - 1];
      if (last && equals(last.exp, t.exp)) last.coeff += t.coeff;
      else out.push({ ...t });
    }
    return out;
  };

  it('satisfies the ordinal laws on random ordinals', () => {
    const rng = seededRng(19);
    for (let t = 0; t < 300; t++) {
      const a = randomOrdinal(rng, 2);
      const b = randomOrdinal(rng, 2);
      const c = randomOrdinal(rng, 2);
      expect(equals(add(add(a, b), c), add(a, add(b, c)))).toBe(true);
      expect(equals(mul(mul(a, b), c), mul(a, mul(b, c)))).toBe(true);
      expect(equals(mul(a, add(b, c)), add(mul(a, b), mul(a, c)))).toBe(true);
      expect(compare(add(a, b), a)).toBeGreaterThanOrEqual(0);
      if (!b.length) continue;
      expect(compare(add(a, b), a)).toBeGreaterThan(0); // adding on the right strictly increases
      expect(Math.sign(compare(add(c, a), add(c, b)))).toBe(Math.sign(compare(a, b))); // left addition is strictly monotone
    }
  });

  it('agrees with natural-number arithmetic on finite ordinals', () => {
    for (let a = 0; a < 6; a++)
      for (let b = 0; b < 6; b++) {
        expect(equals(add(nat(a), nat(b)), nat(a + b))).toBe(true);
        expect(equals(mul(nat(a), nat(b)), nat(a * b))).toBe(true);
        expect(Math.sign(compare(nat(a), nat(b)))).toBe(Math.sign(a - b));
      }
  });
});

describe('hereditary notation and Goodstein sequences', () => {
  it('writes and evaluates hereditary base b', () => {
    const rng = seededRng(5);
    for (let t = 0; t < 200; t++) {
      const n = BigInt(Math.floor(rng() * 1e6));
      const b = BigInt(2 + Math.floor(rng() * 8));
      expect(evaluate(hereditary(n, b), b)).toBe(n);
    }
    // 266 = 2^(2^(2+1)) + 2^(2+1) + 2
    expect(formatHereditary(hereditary(BigInt(266), BigInt(2)), BigInt(2))).toBe('2^(2^(2 + 1)) + 2^(2 + 1) + 2');
  });

  it('reproduces G(3) and the start of G(4) (OEIS A056193)', () => {
    const g3 = goodstein(3);
    expect(g3.reachedZero).toBe(true);
    expect(g3.steps.map((s) => Number(s.value))).toEqual([3, 3, 3, 2, 1, 0]);
    const g4 = goodstein(4, 11);
    expect(g4.steps.map((s) => Number(s.value))).toEqual([4, 26, 41, 60, 83, 109, 139, 173, 211, 253, 299, 348]);
  });

  it('attaches a strictly decreasing ordinal to each step', () => {
    for (const n of [4, 5, 6, 19]) {
      const { steps } = goodstein(n, 40, 400);
      for (let i = 1; i < steps.length; i++) expect(compare(steps[i].ordinal, steps[i - 1].ordinal)).toBeLessThan(0);
    }
    expect(format(goodstein(4, 0).steps[0].ordinal)).toBe('ω^(ω)');
  });

  it('stops before computing astronomically large values', () => {
    const t0 = Date.now();
    // 65536 = 2^2^2^2: the next value would be 3^3^3^3 − 1, with about 3.6 trillion digits.
    const r = goodstein(65536, 20, 3000);
    expect(r.truncated).toBe(true);
    expect(r.steps.length).toBe(1);
    const slow = goodstein(16, 30, 60);
    expect(slow.truncated).toBe(true);
    expect(slow.steps[slow.steps.length - 1].value.toString().length).toBeLessThanOrEqual(60);
    expect(Date.now() - t0).toBeLessThan(2000);
  });
});
