import { describe, expect, it } from 'vitest';
import { randomInt, seededRng } from '@/lib/crypto/random';
import { factorial } from '@/lib/set-theory/counting';
import { extremes, hasseEdges, isPartialOrder, relationFrom, type Relation } from '@/lib/set-theory/relations';
import {
  antichainPoset,
  available,
  bound,
  chainPoset,
  countLinearExtensions,
  dilworth,
  divisibilityPoset,
  divisorPoset,
  divisors,
  edgeCrossings,
  findCycle,
  gettingDressed,
  hasseLayout,
  isAntichain,
  isChain,
  isLinearExtension,
  linearExtensions,
  longestChain,
  makePoset,
  prefixPoset,
  subsetName,
  subsetPoset,
} from '@/lib/set-theory/posets';

const rng = seededRng(20261207);

/** A random partial order: a random DAG on the natural order 0 < … < n − 1, closed up. */
function randomPoset(n: number, density: number): boolean[][] {
  const pairs: [number, number][] = [];
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (rng() < density) pairs.push([a, b]);
  // Shuffle the names so the poset is not always sorted by index.
  const perm = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = randomInt(rng, i + 1);
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }
  const made = makePoset(
    n,
    pairs.map(([a, b]) => [perm[a], perm[b]] as [number, number]),
  );
  if (!made.leq) throw new Error('random DAG had a cycle');
  return made.leq;
}

/** The size of a largest antichain by trying every subset (n ≤ 12). */
function bruteWidth(r: Relation): number {
  const n = r.length;
  let best = 0;
  for (let s = 0; s < 1 << n; s++) {
    const xs: number[] = [];
    for (let i = 0; i < n; i++) if (s & (1 << i)) xs.push(i);
    if (xs.length > best && isAntichain(r, xs)) best = xs.length;
  }
  return best;
}

/** The length of a longest chain by trying every subset (n ≤ 12). */
function bruteHeight(r: Relation): number {
  const n = r.length;
  let best = 0;
  for (let s = 0; s < 1 << n; s++) {
    const xs: number[] = [];
    for (let i = 0; i < n; i++) if (s & (1 << i)) xs.push(i);
    if (xs.length > best && isChain(r, xs)) best = xs.length;
  }
  return best;
}

describe('the example posets', () => {
  it('lists divisors and orders them by divisibility', () => {
    expect(divisors(12)).toEqual([1, 2, 3, 4, 6, 12]);
    expect(divisors(1)).toEqual([1]);
    expect(divisors(0)).toEqual([]);
    expect(divisors(-4)).toEqual([]);
    expect(divisors(2.5)).toEqual([]);
    // Every n ≤ 120 has at most 16 divisors (120 itself has 16).
    expect(Math.max(...Array.from({ length: 120 }, (_, i) => divisors(i + 1).length))).toBe(16);
    const p = divisorPoset(60);
    expect(isPartialOrder(p.leq)).toBe(true);
    expect(p.names).toEqual(p.values.map(String));
  });

  it('cleans a list of numbers for divisibility', () => {
    expect(divisibilityPoset([6, 2, 2, 0, -3, 12]).values).toEqual([2, 6, 12]);
    expect(divisibilityPoset([]).values).toEqual([]);
  });

  it('builds the subset lattice with short names', () => {
    const p = subsetPoset(3);
    expect(p.names).toEqual(['∅', 'a', 'b', 'c', 'ab', 'ac', 'bc', 'abc']);
    expect(isPartialOrder(p.leq)).toBe(true);
    expect(subsetPoset(0).names).toEqual(['∅']);
    expect(hasseEdges(subsetPoset(4).leq)!.length).toBe(32); // k·2^(k−1) edges of the 4-cube
    expect(() => subsetPoset(7)).toThrow(RangeError);
    expect(subsetName(0b1011)).toBe('abd');
  });

  it('orders words by prefix, with the empty word as ε at the bottom', () => {
    const p = prefixPoset(['ab', '', 'a', 'b', 'ab', 'aba']);
    expect(p.words).toEqual(['', 'a', 'b', 'ab', 'aba']);
    expect(p.names[0]).toBe('ε');
    expect(isPartialOrder(p.leq)).toBe(true);
    expect(extremes(p.leq)!.least).toBe(0);
    // A prefix order is a tree: every element but the root is covered by exactly one element below it.
    const edges = hasseEdges(p.leq)!;
    for (let b = 1; b < p.words.length; b++) expect(edges.filter(([, y]) => y === b).length).toBe(1);
  });
});

describe('making a poset from "before" pairs', () => {
  it('closes the pairs up reflexively and transitively', () => {
    const made = makePoset(3, [
      [0, 1],
      [1, 2],
    ]);
    expect(made.cycle).toBeNull();
    expect(made.leq![0][2]).toBe(true);
    expect(made.leq!.every((row, a) => row[a])).toBe(true);
    expect(isPartialOrder(made.leq!)).toBe(true);
  });

  it('reports a cycle, as a list in which each element comes before the next', () => {
    const pairs: [number, number][] = [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 1],
    ];
    const made = makePoset(4, pairs);
    expect(made.leq).toBeNull();
    const cycle = made.cycle!;
    expect(cycle.length).toBe(3);
    for (let i = 0; i < cycle.length; i++) expect(pairs.some(([a, b]) => a === cycle[i] && b === cycle[(i + 1) % cycle.length])).toBe(true);
    expect(
      findCycle(2, [
        [0, 1],
        [1, 0],
      ]),
    ).toEqual([0, 1]);
  });

  it('ignores loops, and has no cycle in an empty list', () => {
    expect(findCycle(3, [[1, 1]])).toBeNull();
    expect(makePoset(0, []).leq).toEqual([]);
  });
});

describe('linear extensions', () => {
  it('matches the known counts', () => {
    // An antichain of n: n! orders; a chain: 1.
    for (let n = 0; n <= 7; n++) {
      expect(countLinearExtensions(antichainPoset(n))).toBe(Number(factorial(n)));
      expect(linearExtensions(antichainPoset(n))!.length).toBe(Number(factorial(n)));
      expect(countLinearExtensions(chainPoset(n))).toBe(1);
    }
    // The 2 × 2 grid {0, 1}² ordered componentwise: 2.
    const grid = relationFrom(4, (a, b) => (a & 1) <= (b & 1) && (a >> 1) <= (b >> 1));
    expect(countLinearExtensions(grid)).toBe(2);
    // The subset lattice of {a, b, c}: 48, and of a 4-set: 1 680 384 (OEIS A046873).
    expect(countLinearExtensions(subsetPoset(3).leq)).toBe(48);
    expect(linearExtensions(subsetPoset(3).leq)!.length).toBe(48);
    expect(countLinearExtensions(subsetPoset(4).leq)).toBe(1680384);
    // The getting-dressed poset of the third demo, by brute force over all 8! orders.
    const dressed = gettingDressed();
    expect(isPartialOrder(dressed.leq)).toBe(true);
    expect(countLinearExtensions(dressed.leq)).toBe(192);
    expect(linearExtensions(dressed.leq)!.length).toBe(192);
  });

  it('lists only valid, distinct orders, and as many as the count', () => {
    for (let t = 0; t < 40; t++) {
      const n = 1 + randomInt(rng, 8);
      const r = randomPoset(n, rng());
      const list = linearExtensions(r)!;
      expect(list.length).toBe(countLinearExtensions(r));
      expect(new Set(list.map((o) => o.join())).size).toBe(list.length);
      for (const o of list) expect(isLinearExtension(r, o)).toBe(true);
      // Lexicographic order, and the first one is what always taking the smallest available element gives.
      for (let i = 1; i < list.length; i++) expect(list[i - 1].join(',') < list[i].join(',') || list[i - 1].length === 0).toBe(true);
      const greedy: number[] = [];
      while (greedy.length < n) greedy.push(available(r, greedy)[0]);
      expect(list[0]).toEqual(greedy);
    }
  });

  it('counts zero when the "before" graph has a cycle, and Kahn gets stuck', () => {
    const r = relationFrom(3, (a, b) => (b - a + 3) % 3 === 1); // 0 → 1 → 2 → 0
    expect(countLinearExtensions(r)).toBe(0);
    expect(linearExtensions(r)).toEqual([]);
    expect(available(r, [])).toEqual([]);
  });

  it('works on a bare "before" graph without closing it first', () => {
    const before: [number, number][] = [
      [0, 1],
      [1, 2],
      [3, 2],
    ];
    const raw = relationFrom(4, (a, b) => before.some(([x, y]) => x === a && y === b));
    const closed = makePoset(4, before).leq!;
    expect(linearExtensions(raw)).toEqual(linearExtensions(closed));
    expect(available(raw, [0])).toEqual([1, 3]);
  });

  it('refuses to list beyond 8 or count beyond 16', () => {
    expect(linearExtensions(antichainPoset(9))).toBeNull();
    expect(countLinearExtensions(chainPoset(16))).toBe(1);
    expect(countLinearExtensions(chainPoset(17))).toBeNull();
    expect(countLinearExtensions(divisorPoset(120).leq)).toBeGreaterThan(0);
  });

  it('rejects malformed orders', () => {
    const r = chainPoset(3);
    expect(isLinearExtension(r, [0, 1, 2])).toBe(true);
    expect(isLinearExtension(r, [0, 2, 1])).toBe(false);
    expect(isLinearExtension(r, [0, 1])).toBe(false);
    expect(isLinearExtension(r, [0, 0, 1])).toBe(false);
    expect(isLinearExtension(r, [0, 1, 5])).toBe(false);
  });
});

describe('chains, antichains and Dilworth', () => {
  it('finds a longest chain of the right length', () => {
    expect(longestChain(divisorPoset(12).leq).map((i) => divisorPoset(12).values[i])).toEqual([1, 2, 4, 12]);
    expect(longestChain(antichainPoset(4))).toEqual([0]);
    expect(longestChain([])).toEqual([]);
    for (let t = 0; t < 30; t++) {
      const r = randomPoset(1 + randomInt(rng, 10), rng());
      const c = longestChain(r);
      expect(isChain(r, c)).toBe(true);
      expect(c.length).toBe(bruteHeight(r));
      for (let i = 1; i < c.length; i++) expect(r[c[i - 1]][c[i]]).toBe(true);
    }
  });

  it('a maximum antichain is as large as the fewest chains covering the poset', () => {
    for (let t = 0; t < 60; t++) {
      const n = 1 + randomInt(rng, 12);
      const r = randomPoset(n, rng() * 0.7);
      const { antichain, chains } = dilworth(r);
      expect(isAntichain(r, antichain)).toBe(true);
      expect(antichain.length).toBe(chains.length);
      expect(antichain.length).toBe(bruteWidth(r));
      // The chains are chains, listed bottom up, and partition the elements.
      for (const c of chains) {
        expect(isChain(r, c)).toBe(true);
        for (let i = 1; i < c.length; i++) expect(r[c[i - 1]][c[i]]).toBe(true);
      }
      expect(
        chains
          .flat()
          .sort((a, b) => a - b),
      ).toEqual(Array.from({ length: n }, (_, i) => i));
    }
  });

  it('knows the widths of the standard examples', () => {
    expect(dilworth(subsetPoset(4).leq).antichain.length).toBe(6); // Sperner: C(4, 2)
    expect(dilworth(divisibilityPoset([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]).leq).antichain.length).toBe(6);
    expect(dilworth(chainPoset(5)).chains.length).toBe(1);
    expect(dilworth(antichainPoset(5)).antichain.length).toBe(5);
    expect(dilworth([])).toEqual({ antichain: [], chains: [] });
  });
});

describe('meets and joins', () => {
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  it('are gcd and lcm in the divisor lattice', () => {
    for (const n of [12, 36, 60, 72, 97, 120]) {
      const p = divisorPoset(n);
      for (let i = 0; i < p.values.length; i++)
        for (let j = 0; j < p.values.length; j++) {
          const [a, b] = [p.values[i], p.values[j]];
          expect(p.values[bound(p.leq, i, j, 'meet').value!]).toBe(gcd(a, b));
          expect(p.values[bound(p.leq, i, j, 'join').value!]).toBe((a * b) / gcd(a, b));
        }
    }
  });

  it('are intersection and union in the subset lattice', () => {
    const p = subsetPoset(4);
    for (let i = 0; i < p.masks.length; i++)
      for (let j = 0; j < p.masks.length; j++) {
        expect(p.masks[bound(p.leq, i, j, 'meet').value!]).toBe(p.masks[i] & p.masks[j]);
        expect(p.masks[bound(p.leq, i, j, 'join').value!]).toBe(p.masks[i] | p.masks[j]);
      }
  });

  it('report the competing bounds when there is no join or meet', () => {
    // a, b below both c and d (the "bowtie"): no join of a and b, no meet of c and d.
    const bowtie = makePoset(4, [
      [0, 2],
      [0, 3],
      [1, 2],
      [1, 3],
    ]).leq!;
    expect(bound(bowtie, 0, 1, 'join')).toEqual({ value: null, candidates: [2, 3] });
    expect(bound(bowtie, 2, 3, 'meet')).toEqual({ value: null, candidates: [0, 1] });
    expect(bound(bowtie, 0, 2, 'join')).toEqual({ value: 2, candidates: [2] });
    // In an antichain two different elements have no bounds at all; an element is its own join.
    expect(bound(antichainPoset(3), 0, 1, 'join')).toEqual({ value: null, candidates: [] });
    expect(bound(antichainPoset(3), 1, 1, 'meet')).toEqual({ value: 1, candidates: [1] });
    // Words: two words with a common prefix have a meet (the longest common prefix) but no join.
    const w = prefixPoset(['', 'a', 'ab', 'ac']);
    expect(w.words[bound(w.leq, 2, 3, 'meet').value!]).toBe('a');
    expect(bound(w.leq, 2, 3, 'join').candidates).toEqual([]);
  });
});

describe('the Hasse layout', () => {
  it('puts every covering edge upwards and each row inside (0, 1)', () => {
    for (const r of [divisorPoset(60).leq, subsetPoset(4).leq, prefixPoset(['', 'a', 'b', 'aa', 'ab', 'ba', 'aab', 'bab']).leq, randomPoset(10, 0.3)]) {
      const lay = hasseLayout(r)!;
      for (const [a, b] of lay.edges) expect(lay.level[a]).toBeLessThan(lay.level[b]);
      expect(lay.rows.flat().sort((a, b) => a - b)).toEqual(Array.from({ length: r.length }, (_, i) => i));
      for (const x of lay.x) {
        expect(x).toBeGreaterThan(0);
        expect(x).toBeLessThan(1);
      }
    }
  });

  it('never has more crossings than the plain index order, and is deterministic', () => {
    for (let t = 0; t < 30; t++) {
      const r = randomPoset(4 + randomInt(rng, 9), 0.35);
      const lay = hasseLayout(r)!;
      const plain = hasseLayout(r, 0)!;
      expect(edgeCrossings(lay.level, lay.x, lay.edges)).toBeLessThanOrEqual(edgeCrossings(plain.level, plain.x, plain.edges));
      expect(hasseLayout(r)).toEqual(lay);
    }
    // A tree (the prefix order) can always be drawn without crossings.
    const tree = hasseLayout(prefixPoset(['', 'a', 'b', 'aa', 'ab', 'ba', 'bb', 'aab', 'bba']).leq)!;
    expect(edgeCrossings(tree.level, tree.x, tree.edges)).toBe(0);
  });

  it('handles the empty and one-element posets, and refuses a non-order', () => {
    expect(hasseLayout([])).toEqual({ level: [], rows: [], x: [], edges: [] });
    expect(hasseLayout([[true]])!.x).toEqual([0.5]);
    expect(hasseLayout(relationFrom(2, () => true))).toBeNull();
  });
});
