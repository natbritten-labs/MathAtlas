import { describe, expect, it } from 'vitest';
import { binomial, catalan, determinant, digits, factorial, frac, kernel, log10Big, multinomial, ratio, show } from '@/lib/combinatorics/exact';
import { bigBelow, makeRng, shuffled } from '@/lib/combinatorics/random';
import { choiceTree, codeBook, type Rule, type SlotKind } from '@/lib/combinatorics/words';
import { mirror, sameTable, standardSeating, turn } from '@/lib/combinatorics/tables';
import { chainShare, comparablePairs, completeNoThree, contains, CONWAY_GUY, equalSums, popcount, safeSpots, SMALLEST_TOP, sumCounts, symmetricChains, triplesInLine } from '@/lib/combinatorics/pigeons';
import { crossings, firstBad, legalFence, randomRoute, reflectTail, routesFrom, routesTo } from '@/lib/combinatorics/routes';

describe('exact numbers', () => {
  it('has the usual identities', () => {
    for (let n = 0; n < 20; n++) {
      let s = BigInt(0);
      for (let k = 0; k <= n; k++) s += binomial(n, k);
      expect(s).toBe(BigInt(2) ** BigInt(n));
      expect(factorial(n)).toBe(multinomial(new Array(n).fill(1)));
    }
    expect([0, 1, 2, 3, 4, 5, 10].map((n) => Number(catalan(n)))).toEqual([1, 1, 2, 5, 14, 42, 16796]);
    expect(binomial(5, 7)).toBe(BigInt(0));
  });
  it('finds determinants, with zero pivots and singular matrices', () => {
    expect(determinant([])).toBe(BigInt(1));
    expect(determinant([[BigInt(0), BigInt(1)], [BigInt(1), BigInt(0)]])).toBe(-BigInt(1));
    expect(determinant([[BigInt(1), BigInt(2)], [BigInt(2), BigInt(4)]])).toBe(BigInt(0));
    expect(determinant([[BigInt(2), BigInt(0), BigInt(1)], [BigInt(1), BigInt(3), BigInt(2)], [BigInt(1), BigInt(1), BigInt(1)]])).toBe(BigInt(0) * BigInt(1) + BigInt(2) * BigInt(1) - BigInt(2));
    // Hankel determinants of Catalan numbers are all 1.
    for (let n = 1; n < 8; n++) expect(determinant(Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => catalan(i + j))))).toBe(BigInt(1));
  });
  it('prints and compares numbers of any size', () => {
    expect(show(1234567)).toBe('1,234,567');
    expect(show(BigInt(10) ** BigInt(30))).toBe('1.00 × 10^{30}');
    expect(show(BigInt(9999) * BigInt(10) ** BigInt(30))).toBe('1.00 × 10^{34}');
    expect(show(-BigInt(5))).toBe('−5');
    expect(digits(BigInt(1000))).toBe(4);
    expect(log10Big(BigInt(10) ** BigInt(500))).toBeCloseTo(500, 10);
    expect(ratio(BigInt(1), BigInt(3))).toBeCloseTo(1 / 3, 14);
    expect(ratio(BigInt(10) ** BigInt(400), BigInt(10) ** BigInt(399))).toBeCloseTo(10, 12);
    expect(ratio(BigInt(1), BigInt(10) ** BigInt(250))).toBeCloseTo(0, 200);
    expect(ratio(-BigInt(6), BigInt(4))).toBeCloseTo(-1.5, 14);
  });
  it('solves linear systems exactly', () => {
    const m = [[1, 1, -3], [2, -1, 0]].map((r) => r.map((v) => frac(v)));
    expect(kernel(m, 3)).toEqual([[BigInt(1), BigInt(2), BigInt(1)]]);
  });
  it('draws big random numbers evenly', () => {
    const rng = makeRng(4);
    const seen = [0, 0, 0, 0, 0];
    for (let i = 0; i < 5000; i++) seen[Number(bigBelow(BigInt(5), rng))]++;
    for (const c of seen) expect(Math.abs(c - 1000)).toBeLessThan(150);
    expect([...shuffled(30, rng)].sort((a, b) => a - b)).toEqual(Array.from({ length: 30 }, (_, i) => i));
  });
});

describe('codes', () => {
  const slots: SlotKind[][] = [['digit', 'digit', 'digit'], ['vowel', 'digit', 'vowel'], ['either', 'vowel'], ['letter', 'vowel', 'digit'], []];
  const rules: Rule[] = ['none', 'different', 'neighbours', 'rising'];
  it('counts what listing would count, and finds each code at its own place', () => {
    for (const s of slots) for (const rule of rules) {
      const book = codeBook(s, rule);
      const all = Array.from({ length: Number(book.total) }, (_, k) => book.at(BigInt(k)));
      expect(new Set(all).size).toBe(all.length);
      expect([...all].sort()).toEqual(all);
      const ok = (c: string) => rule === 'none' || (rule === 'different' ? new Set(c).size === c.length : [...c].every((v, i) => !i || (rule === 'rising' ? v > c[i - 1] : v !== c[i - 1])));
      expect(all.every(ok)).toBe(true);
      for (let k = 0; k < all.length; k += 97) expect(book.rank(all[k])).toBe(BigInt(k));
    }
    expect(codeBook(['digit', 'digit', 'digit'], 'different').total).toBe(BigInt(720));
    expect(codeBook(['digit', 'digit', 'digit'], 'rising').total).toBe(binomial(10, 3));
  });
  it('knows when the product rule applies', () => {
    expect(codeBook(['digit', 'digit'], 'different').factors).toEqual([10, 9]);
    expect(codeBook(['vowel', 'letter'], 'different').factors).toEqual([5, 25]);
    // A letter first may or may not use up a vowel.
    expect(codeBook(['letter', 'vowel'], 'different').factors).toBeNull();
    expect(codeBook(['digit', 'digit'], 'rising').factors).toBeNull();
  });
  it('handles billions, and codes that do not exist', () => {
    const book = codeBook(['letter', 'letter', 'letter', 'digit', 'digit', 'digit', 'digit'], 'none');
    expect(book.total).toBe(BigInt(175_760_000));
    expect(book.at(book.total - BigInt(1))).toBe('ZZZ9999');
    expect(book.at(book.total)).toBe('');
    expect(book.rank('ZZZ9999')).toBe(BigInt(175_759_999));
    expect(book.rank('ZZZ999')).toBeNull();
    expect(codeBook(new Array(6).fill('vowel') as SlotKind[], 'different').total).toBe(BigInt(0));
    expect(codeBook(new Array(8).fill('either') as SlotKind[], 'different').total).toBe(factorial(36) / factorial(28));
  });
  it('grows trees whose leaves are the outcomes', () => {
    expect(choiceTree([3, 4, 2], 'none').leaves).toBe(24);
    expect(choiceTree([4, 4, 4], 'different').leaves).toBe(24);
    expect(choiceTree([4, 4, 4], 'neighbours').leaves).toBe(36);
    expect(choiceTree([2, 2, 2], 'different').leaves).toBe(0);
  });
});

describe('round tables', () => {
  it('gathers n or 2n seatings', () => {
    const seats = [0, 1, 2, 3, 4];
    expect(sameTable(seats, false)).toHaveLength(5);
    expect(sameTable(seats, true)).toHaveLength(10);
    expect(sameTable([0, 1], true)).toHaveLength(2);
    expect(turn(seats, 1)).toEqual([4, 0, 1, 2, 3]);
    for (const s of sameTable([3, 1, 4, 0, 2], true)) expect(standardSeating(s, true)).toEqual(standardSeating([3, 1, 4, 0, 2], true));
    expect(mirror(seats)).toEqual([0, 4, 3, 2, 1]);
  });
});

describe('extremal questions', () => {
  it('splits all subsets into symmetric chains', () => {
    for (let n = 0; n <= 7; n++) {
      const chains = symmetricChains(n);
      expect(BigInt(chains.length)).toBe(binomial(n, Math.floor(n / 2)));
      expect(chains.flat().sort((a, b) => a - b)).toEqual(Array.from({ length: 1 << n }, (_, i) => i));
      for (const c of chains) {
        expect(popcount(c[0]) + popcount(c[c.length - 1])).toBe(n);
        c.slice(1).forEach((m, i) => expect(contains(m, c[i]) && popcount(m) === popcount(c[i]) + 1).toBe(true));
      }
    }
  });
  it('never finds an antichain whose shares pass one', () => {
    const rng = makeRng(9);
    for (let t = 0; t < 200; t++) {
      const family: number[] = [];
      for (const m of shuffled(32, rng)) if (!comparablePairs([...family, m]).length) family.push(m);
      const share = family.reduce((s, m) => s + chainShare(5, m), 0);
      expect(share).toBeLessThanOrEqual(1 + 1e-12);
      expect(family.length).toBeLessThanOrEqual(10);
    }
  });
  it('finds equal sums exactly when they exist', () => {
    const brute = (a: number[]) => {
      const sums = Array.from({ length: 1 << a.length }, (_, m) => a.reduce((s, v, i) => (m & (1 << i) ? s + v : s), 0));
      return new Set(sums).size === sums.length;
    };
    const rng = makeRng(2);
    for (let t = 0; t < 300; t++) {
      const a = Array.from({ length: 2 + (t % 6) }, () => 1 + Math.floor(rng() * 40));
      const e = equalSums(a);
      expect(e === null).toBe(brute(a));
      if (e) {
        const add = (x: number[]) => x.reduce((p, q) => p + q, 0);
        expect(add(e.first)).toBe(e.sum);
        expect(add(e.second)).toBe(e.sum);
      }
    }
  });
  it('has the record sets right', () => {
    for (const [n, set] of Object.entries(CONWAY_GUY)) {
      expect(set).toHaveLength(Number(n));
      expect(equalSums(set)).toBeNull();
      expect(Math.max(...set)).toBe(SMALLEST_TOP[Number(n)]);
      expect(Math.max(...sumCounts(set))).toBe(1);
    }
    // No set of n ≤ 6 numbers does better: check every set with a smaller top.
    const exists = (n: number, top: number): boolean => {
      const go = (from: number, sums: Set<number>, k: number): boolean => {
        if (k === 0) return true;
        for (let v = from; v >= k; v--) {
          const more = [...sums].map((s) => s + v);
          if (more.some((s) => sums.has(s))) continue;
          if (go(v - 1, new Set([...sums, ...more]), k - 1)) return true;
        }
        return false;
      };
      return go(top, new Set([0]), n);
    };
    for (let n = 1; n <= 6; n++) {
      expect(exists(n, SMALLEST_TOP[n])).toBe(true);
      expect(exists(n, SMALLEST_TOP[n] - 1)).toBe(false);
    }
  });
  it('places 2n points with no three in line, and knows when it cannot', () => {
    for (const n of [2, 3, 5, 8, 10]) {
      const s = completeNoThree(n, [], 2_000_000, makeRng(n));
      expect(s.points).toHaveLength(2 * n);
      expect(triplesInLine(s.points!)).toEqual([]);
      expect(safeSpots(n, s.points!)).toEqual([]);
    }
    expect(completeNoThree(4, [[0, 0], [1, 1], [2, 2]])).toEqual({ points: null, proved: true });
    const free = safeSpots(4, [[0, 0], [1, 1]]);
    expect(free).not.toContainEqual([2, 2]);
    expect(free).toContainEqual([0, 1]);
    // All 11 solutions of the 4 × 4 board are reached from their own points.
    let solutions = 0;
    for (let m = 0; m < 1 << 16; m++) if (popcount(m) === 8) {
      const p = Array.from({ length: 16 }, (_, k) => k).filter((k) => m & (1 << k)).map((k): [number, number] => [k % 4, Math.floor(k / 4)]);
      if (triplesInLine(p).length) continue;
      solutions++;
      expect(completeNoThree(4, p.slice(0, 3)).points).not.toBeNull();
    }
    expect(solutions).toBe(11);
  });
});

describe('routes', () => {
  it('counts free grids by binomials and blocked ones by listing', () => {
    const w = routesFrom(5, 4);
    for (let y = 0; y <= 4; y++) for (let x = 0; x <= 5; x++) expect(w[y * 6 + x]).toBe(binomial(x + y, x));
    const closed = new Set([8, 15]);
    const list = (x: number, y: number): bigint => (x > 5 || y > 4 || closed.has(y * 6 + x) ? BigInt(0) : x === 5 && y === 4 ? BigInt(1) : list(x + 1, y) + list(x, y + 1));
    expect(routesFrom(5, 4, closed)[29]).toBe(list(0, 0));
    expect(routesTo(5, 4, closed)[0]).toBe(list(0, 0));
    expect(routesFrom(3, 3, new Set([0]))[15]).toBe(BigInt(0));
    expect(randomRoute(3, 3, new Set([1, 4]), makeRng(1))).toBeNull();
    const r = randomRoute(5, 4, closed, makeRng(3))!;
    expect(r).toHaveLength(10);
    expect(r.every(([x, y]) => !closed.has(y * 6 + x))).toBe(true);
  });
  it('draws routes evenly', () => {
    const rng = makeRng(8);
    const seen = new Map<string, number>();
    for (let i = 0; i < 6000; i++) {
      const k = randomRoute(2, 2, new Set(), rng)!.join();
      seen.set(k, (seen.get(k) ?? 0) + 1);
    }
    expect(seen.size).toBe(6);
    for (const v of seen.values()) expect(Math.abs(v - 1000)).toBeLessThan(150);
  });
  it('crosses every fence exactly once, so the crossings always add up', () => {
    const rng = makeRng(5);
    for (let t = 0; t < 200; t++) {
      const [w, h] = [1 + (t % 6), 1 + (t % 5)];
      const fence = legalFence(Array.from({ length: w + 1 }, () => rng() * (h + 2)).sort((a, b) => b - a), h);
      const total = crossings(w, h, fence).reduce((s, c) => s + c.ways, BigInt(0));
      expect(total).toBe(binomial(w + h, w));
    }
    // A level fence just below the top gives the hockey stick.
    expect(crossings(4, 3, legalFence([3, 3, 3, 3, 3], 3)).map((c) => c.ways)).toEqual([0, 1, 2, 3, 4].map((x) => binomial(x + 2, 2)));
  });
  it('reflects bad paths onto the paths that end one step off', () => {
    const n = 5;
    const targets = new Set<string>();
    let good = 0;
    for (let m = 0; m < 1 << (2 * n); m++) {
      if (popcount(m) !== n) continue;
      const steps = Array.from({ length: 2 * n }, (_, i) => !!(m & (1 << i)));
      if (firstBad(steps) < 0) {
        good++;
        continue;
      }
      const r = reflectTail(steps);
      expect(r.filter(Boolean)).toHaveLength(n - 1);
      expect(reflectTail(r)).toEqual(steps);
      targets.add(r.join());
    }
    expect(BigInt(good)).toBe(catalan(n));
    expect(BigInt(targets.size)).toBe(binomial(2 * n, n - 1));
  });
});
