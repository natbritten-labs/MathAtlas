import { describe, expect, it } from 'vitest';
import {
  LocalKakeyaSearch,
  PlaneKakeyaSearch,
  binomial,
  bukhChaoBound,
  decode,
  directionCount,
  directions,
  dvirBound,
  encode,
  evalPoly2,
  formatPoly2,
  fullLines,
  greedyComplete,
  inv,
  isKakeya,
  isPrime,
  lineThrough,
  linesInDirection,
  monomialCount,
  nullspaceMod,
  planeMinimum,
  topPart,
  unionSize,
  vanishingDirections,
  vanishingPolynomial,
} from '@/lib/kakeya/finite-field';

describe('field arithmetic', () => {
  it('recognises the primes offered', () => {
    expect([2, 3, 5, 7, 11, 13].every(isPrime)).toBe(true);
    expect([0, 1, 4, 9, 15].some(isPrime)).toBe(false);
  });

  it('inverts every nonzero element', () => {
    for (const q of [2, 3, 5, 7, 11, 13]) for (let x = 1; x < q; x++) expect((x * inv(x, q)) % q).toBe(1);
    expect(() => inv(0, 5)).toThrow();
  });

  it('encodes and decodes points', () => {
    for (let i = 0; i < 125; i++) expect(encode(decode(i, 5, 3), 5)).toBe(i);
  });
});

describe('lines in F_q^n', () => {
  it('counts directions and parallel lines', () => {
    for (const q of [2, 3, 5, 7]) {
      for (const n of [2, 3]) {
        const dirs = directions(q, n);
        expect(dirs.length).toBe(directionCount(q, n));
        for (const d of dirs) {
          const lines = linesInDirection(d, q);
          expect(lines.length).toBe(q ** (n - 1));
          // Parallel lines partition the space.
          expect(unionSize(lines)).toBe(q ** n);
          for (const l of lines) expect(new Set(l).size).toBe(q);
        }
      }
    }
  });

  it('finds the line through a point', () => {
    const q = 5;
    for (const d of directions(q, 3)) {
      const lines = linesInDirection(d, q);
      for (let p = 0; p < q ** 3; p += 7) expect(lines[lineThrough(p, d, q)]).toContain(p);
    }
  });

  it('distinct lines meet in at most one point', () => {
    const q = 5;
    const all = directions(q, 2).flatMap((d) => linesInDirection(d, q));
    for (let i = 0; i < all.length; i++)
      for (let j = i + 1; j < all.length; j++) expect(all[i].filter((p) => all[j].includes(p)).length).toBeLessThanOrEqual(1);
  });

  it('greedy completion gives a Kakeya set', () => {
    for (const [q, n] of [
      [3, 2],
      [5, 2],
      [3, 3],
    ]) {
      const choice = greedyComplete(new Array(directionCount(q, n)).fill(-1), q, n);
      const dirs = directions(q, n);
      const pts = new Set(choice.flatMap((j, i) => linesInDirection(dirs[i], q)[j]));
      expect(isKakeya(pts, q, n)).toBe(true);
    }
  });
});

describe('bounds', () => {
  it('evaluates Dvir and Bukh–Chao', () => {
    expect(binomial(6, 2)).toBe(15);
    expect(dvirBound(5, 2)).toBe(15);
    expect(dvirBound(7, 2)).toBe(28);
    expect(dvirBound(3, 3)).toBe(10);
    expect(dvirBound(5, 3)).toBe(35);
    expect(bukhChaoBound(5, 2)).toBe(12.5);
    expect(bukhChaoBound(4, 3)).toBe(16);
  });

  it('the plane minimum respects both bounds', () => {
    for (const q of [2, 3, 5, 7, 11, 13]) {
      expect(planeMinimum(q)).toBeGreaterThanOrEqual(dvirBound(q, 2));
      expect(planeMinimum(q)).toBeGreaterThanOrEqual(bukhChaoBound(q, 2));
    }
  });
});

describe('exact smallest Kakeya sets in the plane', () => {
  for (const q of [2, 3, 5, 7]) {
    it(`recomputes the minimum for q = ${q}`, () => {
      const s = new PlaneKakeyaSearch(q).run();
      expect(s.done).toBe(true);
      expect(s.best).toBe(planeMinimum(q));
      const pts = new Set(s.bestPoints());
      expect(pts.size).toBe(s.best);
      expect(isKakeya(pts, q, 2)).toBe(true);
    });
  }

  it('refuses fields it cannot search exactly', () => {
    expect(() => new PlaneKakeyaSearch(11)).toThrow();
    expect(() => new PlaneKakeyaSearch(4)).toThrow();
  });
});

describe('local search in F_q^3', () => {
  it('finds genuine Kakeya sets, never below Dvir’s bound', () => {
    for (const q of [3, 5]) {
      const s = new LocalKakeyaSearch(q, 3, 7);
      s.step(150);
      const pts = new Set(s.bestPoints());
      expect(pts.size).toBe(s.best);
      expect(isKakeya(pts, q, 3)).toBe(true);
      expect(s.best).toBeGreaterThanOrEqual(dvirBound(q, 3));
      expect(s.best).toBeLessThan(q ** 3);
    }
  });
});

describe('Dvir’s argument', () => {
  it('solves linear systems mod q', () => {
    const { rank, basis } = nullspaceMod(
      [
        [1, 2, 3],
        [2, 4, 6],
      ],
      3,
      7
    );
    expect(rank).toBe(1);
    expect(basis.length).toBe(2);
    for (const v of basis) expect((v[0] + 2 * v[1] + 3 * v[2]) % 7).toBe(0);
  });

  it('finds a polynomial vanishing on any set smaller than C(q+1, 2)', () => {
    let seed = 3;
    const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648), seed / 2147483648);
    for (const q of [5, 7]) {
      for (let trial = 0; trial < 20; trial++) {
        const size = Math.floor(rand() * monomialCount(q - 1));
        const S = [...new Set(Array.from({ length: size }, () => Math.floor(rand() * q * q)))];
        const r = vanishingPolynomial(S, q);
        expect(r.poly).not.toBeNull();
        const P = r.poly!;
        expect(r.degree).toBeLessThanOrEqual(q - 1);
        for (const p of S) {
          const [x, y] = decode(p, q, 2);
          expect(evalPoly2(P, x, y, q)).toBe(0);
        }
        // The argument: no full line in a direction where the top part is nonzero.
        const H = topPart(P);
        const bad = vanishingDirections(H, q);
        expect(bad.length).toBeLessThanOrEqual(r.degree);
        const set = new Set(S);
        for (const d of directions(q, 2)) {
          if (bad.some((b) => b[0] === d[0] && b[1] === d[1])) continue;
          expect(fullLines(set, d, q)).toEqual([]);
        }
      }
    }
  });

  it('handles the empty set and a full line', () => {
    expect(formatPoly2(vanishingPolynomial([], 5).poly)).toBe('1');
    const line = linesInDirection([1, 2], 5)[3];
    const r = vanishingPolynomial(line, 5);
    expect(r.degree).toBe(1);
    expect(vanishingDirections(topPart(r.poly!), 5)).toEqual([[1, 2]]);
  });

  it('may find nothing once S is large', () => {
    const all = Array.from({ length: 25 }, (_, i) => i);
    expect(vanishingPolynomial(all, 5).poly).toBeNull();
  });
});
