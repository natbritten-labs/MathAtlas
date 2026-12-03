import { describe, expect, it } from 'vitest';
import { randomInt, seededRng } from '@/lib/crypto/random';
import { allSubsets, fullMask, has } from '@/lib/set-theory/finite';
import {
  antidiagonal,
  binaryPoint,
  binaryTwin,
  bisection,
  cantorWitnesses,
  coverLength,
  diagonalSet,
  differences,
  expansion,
  formatReal,
  formatUnit,
  approxBig,
  flipDigit,
  hitBy,
  hotelShift,
  hotelUnshift,
  stairInverse,
  stairMap,
  stringsUpTo,
  subsetMembers,
  tanInverse,
  tanMap,
  unitFractions,
  type Rational,
} from '@/lib/set-theory/diagonal';

describe('the diagonal', () => {
  it('flips binary digits and uses only 4 and 5 in decimal', () => {
    expect([0, 1].map((d) => flipDigit(d, 'binary'))).toEqual([1, 0]);
    for (let d = 0; d <= 9; d++) {
      const e = flipDigit(d, 'decimal');
      expect(e).not.toBe(d);
      expect([4, 5]).toContain(e);
    }
  });

  it('builds a row that differs from every row of a random list, at or before the diagonal', () => {
    const rng = seededRng(2024);
    for (const mode of ['binary', 'decimal'] as const) {
      for (let trial = 0; trial < 500; trial++) {
        const R = 1 + randomInt(rng, 16);
        const base = mode === 'binary' ? 2 : 10;
        const rows = Array.from({ length: R }, () => Array.from({ length: R + randomInt(rng, 4) }, () => randomInt(rng, base)));
        const fresh = antidiagonal(rows, mode)!;
        expect(fresh).toHaveLength(R);
        const diffs = differences(rows, fresh);
        diffs.forEach((pos, n) => {
          expect(pos).not.toBeNull();
          expect(pos!).toBeLessThanOrEqual(n);
          expect(rows[n][pos!]).not.toBe(fresh[pos!]);
        });
        rows.forEach((row) => expect(row.slice(0, R)).not.toEqual(fresh));
      }
    }
  });

  it('defeats a list of identical rows and the list with its own antidiagonal added on top', () => {
    const rows = Array.from({ length: 8 }, () => [0, 1, 0, 1, 0, 1, 0, 1, 0]);
    const first = antidiagonal(rows, 'binary')!;
    const longer = [first.concat([0]), ...rows];
    const second = antidiagonal(longer, 'binary')!;
    expect(differences(longer, second).every((p) => p !== null)).toBe(true);
    expect(second.slice(0, 8)).not.toEqual(first);
  });

  it('returns null when a row is too short, and handles the empty list', () => {
    expect(antidiagonal([[0], [1]], 'binary')).toBeNull();
    expect(antidiagonal([], 'binary')).toEqual([]);
    expect(antidiagonal([[0, 1], [1, 0], [1, 1]], 'binary', 2)).toEqual([1, 1]);
  });

  it('expands fractions by long division', () => {
    expect(expansion(1, 3, 2, 6)).toEqual([0, 1, 0, 1, 0, 1]);
    expect(expansion(6, 12, 2, 4)).toEqual([1, 0, 0, 0]);
    expect(expansion(1, 7, 10, 7)).toEqual([1, 4, 2, 8, 5, 7, 1]);
    expect(expansion(0, 12, 10, 3)).toEqual([0, 0, 0]);
    expect(expansion(5, 5, 10, 3)).toEqual([9, 9, 9]);
    expect(expansion(3, 2, 10, 3)).toBeNull();
    expect(expansion(1, 0, 10, 3)).toBeNull();
  });
});

describe('Cantor’s theorem for finite sets', () => {
  it('D is missed by every function from an n-set to its subsets, n ≤ 4', () => {
    for (let n = 0; n <= 4; n++) {
      const subsets = 1 << n;
      const total = Math.pow(subsets, n);
      for (let code = 0; code < total; code++) {
        const f: number[] = [];
        let c = code;
        for (let x = 0; x < n; x++) {
          f.push(c % subsets);
          c = Math.floor(c / subsets);
        }
        const d = diagonalSet(f);
        expect(hitBy(f, d)).toBe(false);
        for (const w of cantorWitnesses(f)) expect(w.inImage).not.toBe(w.inD);
      }
    }
  });

  it('gives D = ∅ for x ↦ {x} and D = A for x ↦ ∅', () => {
    expect(diagonalSet([1, 2, 4, 8])).toBe(0);
    expect(diagonalSet([0, 0, 0])).toBe(fullMask(3));
    expect(diagonalSet([])).toBe(0);
  });

  it('a subset hit by f is never D, checked against every subset for n = 3', () => {
    const f = [0b011, 0b100, 0b110];
    const d = diagonalSet(f);
    expect(d).toBe(0b010);
    expect(has(d, 1)).toBe(true);
    expect(allSubsets(3).filter((s) => hitBy(f, s))).not.toContain(d);
  });
});

describe('the interval and the line', () => {
  it('the tangent map round trips and is increasing', () => {
    const rng = seededRng(7);
    let prev = -Infinity;
    for (let i = 1; i < 1000; i++) {
      const x = i / 1000;
      const y = tanMap(x)!;
      expect(y).toBeGreaterThan(prev);
      prev = y;
      expect(tanInverse(y)!).toBeCloseTo(x, 12);
    }
    for (let i = 0; i < 1000; i++) {
      const y = (rng() - 0.5) * 2e6;
      expect(tanMap(tanInverse(y)!)!).toBeCloseTo(y, 3);
    }
    expect(tanMap(0.5)).toBeCloseTo(0, 15);
    expect(tanMap(0)).toBeNull();
    expect(tanMap(1)).toBeNull();
    expect(tanInverse(Infinity)).toBeNull();
  });

  it('the stair map round trips, is increasing, and sends the piece boundaries to whole numbers', () => {
    let prev = -Infinity;
    for (let i = 1; i < 4000; i++) {
      const x = i / 4000;
      const y = stairMap(x)!;
      expect(y).toBeGreaterThan(prev);
      prev = y;
      expect(stairInverse(y)!).toBeCloseTo(x, 12);
    }
    for (let k = 0; k < 30; k++) expect(stairMap(1 - Math.pow(2, -(k + 1)))).toBe(k);
    for (let y = -20; y <= 20; y += 0.37) expect(stairMap(stairInverse(y)!)!).toBeCloseTo(y, 6);
    expect(stairMap(0.5)).toBe(0);
    expect(stairMap(0.25)).toBe(-1);
    expect(stairMap(1)).toBeNull();
    expect(stairInverse(NaN)).toBeNull();
    expect(stairInverse(2000)).toBeNull();
  });
});

describe('Hilbert’s hotel on [0, 1)', () => {
  it('is injective on a window, misses 0, and hits each special point exactly once', () => {
    const window: Rational[] = [];
    for (let q = 1; q <= 60; q++) for (let p = 0; p < q; p++) window.push([p, q]);
    const key = (r: Rational) => `${r[0]}/${r[1]}`;
    const distinct = new Map<string, Rational>();
    for (const r of window) {
      const g = gcdLocal(r[0], r[1]);
      distinct.set(key([r[0] / g, r[1] / g]), [r[0] / g, r[1] / g]);
    }
    const images = new Map<string, number>();
    for (const r of distinct.values()) {
      const s = hotelShift(r)!;
      expect(s[0]).toBeGreaterThan(0);
      expect(hotelUnshift(s)).toEqual(r[0] === 0 ? [0, 1] : r);
      images.set(key(s), (images.get(key(s)) ?? 0) + 1);
    }
    for (const count of images.values()) expect(count).toBe(1);
    expect(images.has('0/1')).toBe(false);
    for (let n = 2; n <= 61; n++) expect(images.get(`1/${n}`)).toBe(1);
  });

  it('fixes ordinary points and rejects points outside the interval', () => {
    expect(hotelShift([0, 5])).toEqual([1, 2]);
    expect(hotelShift([2, 4])).toEqual([1, 3]);
    expect(hotelShift([2, 3])).toEqual([2, 3]);
    expect(hotelShift([1, 1])).toBeNull();
    expect(hotelUnshift([0, 1])).toBeNull();
    expect(hotelUnshift([1, 3])).toEqual([1, 2]);
  });
});

function gcdLocal(a: number, b: number): number {
  return b === 0 ? a : gcdLocal(b, a % b);
}

describe('binary sequences, subsets and points', () => {
  it('reads off the subset and the exact point', () => {
    const s = { bits: [1, 0, 1, 1], tail: 0 as const };
    expect(subsetMembers(s)).toEqual([0, 2, 3]);
    expect(binaryPoint(s)).toEqual([11, 16]);
    expect(binaryPoint({ bits: [0, 1, 1, 1], tail: 1 })).toEqual([8, 16]);
    expect(binaryPoint({ bits: [1, 1], tail: 1 })).toEqual([4, 4]);
  });

  it('finds the twin expansion, which names the same point, on random windows', () => {
    const rng = seededRng(99);
    for (let i = 0; i < 2000; i++) {
      const L = 1 + randomInt(rng, 20);
      const s = { bits: Array.from({ length: L }, () => randomInt(rng, 2)), tail: randomInt(rng, 2) as 0 | 1 };
      const t = binaryTwin(s);
      if (t === null) {
        expect(s.bits.every((b) => b === s.tail)).toBe(true);
        continue;
      }
      const [p1, q1] = binaryPoint(s);
      const [p2, q2] = binaryPoint(t);
      expect(p1 * q2).toBe(p2 * q1);
      expect(t.tail).not.toBe(s.tail);
      expect(binaryTwin(t)).toEqual({ bits: s.bits, tail: s.tail });
    }
  });

  it('nests the bisection intervals around the point', () => {
    const bits = [1, 0, 1, 1, 0, 1];
    const steps = bisection(bits);
    expect(steps).toHaveLength(7);
    const [p, q] = binaryPoint({ bits, tail: 0 });
    for (const [lo, hi] of steps) {
      expect(lo).toBeLessThanOrEqual(p / q);
      expect(hi).toBeGreaterThanOrEqual(p / q);
    }
    expect(steps[6][1] - steps[6][0]).toBe(1 / 64);
  });
});

describe('finite descriptions', () => {
  it('counts strings exactly, agreeing with the geometric series', () => {
    expect(stringsUpTo(0, 100)).toBe(BigInt(1));
    expect(stringsUpTo(2, 100)).toBe(BigInt(10101));
    expect(stringsUpTo(5, 1)).toBe(BigInt(6));
    expect(stringsUpTo(3, 0)).toBe(BigInt(1));
    for (const k of [2, 3, 26, 100]) {
      for (const L of [1, 7, 40]) {
        const K = BigInt(k);
        let pow = BigInt(1);
        for (let i = 0; i <= L; i++) pow *= K;
        expect(stringsUpTo(L, k)).toBe((pow - BigInt(1)) / (K - BigInt(1)));
      }
    }
    expect(stringsUpTo(1000, 100).toString().length).toBe(2001);
    expect(() => stringsUpTo(-1, 2)).toThrow();
  });

  it('lists fractions in (0, 1) in lowest terms without repeats', () => {
    const list = unitFractions(500);
    expect(list.slice(0, 5)).toEqual([
      [1, 2],
      [1, 3],
      [2, 3],
      [1, 4],
      [3, 4],
    ]);
    expect(new Set(list.map(([p, q]) => p / q)).size).toBe(500);
  });

  it('covers any number of listed points with total length at most ε', () => {
    const points = unitFractions(5000).map(([p, q]) => p / q);
    for (const eps of [1, 0.5, 0.1, 0.001]) {
      for (const n of [1, 10, 100, 5000]) {
        const len = coverLength(points.slice(0, n), eps);
        expect(len).toBeGreaterThan(0);
        expect(len).toBeLessThanOrEqual(eps + 1e-12);
      }
    }
    expect(coverLength([], 0.5)).toBe(0);
  });
});

describe('readouts', () => {
  it('formats reals with a real minus and powers of ten', () => {
    expect(formatReal(1.23456)).toBe('1.235');
    expect(formatReal(-2.5, 1)).toBe('−2.5');
    expect(formatReal(-0.0001)).toBe('0.000');
    expect(formatReal(12345.6)).toBe('1.23 × 10⁴');
    expect(formatReal(-9.999e9)).toBe('−1.00 × 10¹⁰');
    expect(formatReal(Infinity)).toBe('—');
    expect(formatReal(NaN)).toBe('—');
  });

  it('writes huge whole numbers honestly', () => {
    expect(approxBig(BigInt(10101))).toBe('10 101');
    expect(approxBig(stringsUpTo(100, 100))).toBe('about 1.01 × 10²⁰⁰');
    expect(approxBig(stringsUpTo(14, 100))).toBe('10 101 010 101 010 101 010 101 010 101');
  });
});

describe('formatUnit', () => {
  it('keeps the distance to an end visible', () => {
    expect(formatUnit(0.8)).toBe('0.8000');
    expect(formatUnit(1e-7)).toBe('1.00 × 10⁻⁷');
    expect(formatUnit(1 - Math.pow(2, -20))).toBe('1 − 9.54 × 10⁻⁷');
    expect(formatUnit(0)).toBe('—');
    expect(formatUnit(1)).toBe('—');
  });
});
