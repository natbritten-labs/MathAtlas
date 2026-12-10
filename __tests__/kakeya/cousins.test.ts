import { describe, expect, it } from 'vitest';
import {
  AnnulusSearch,
  AnnulusUnionJob,
  NikodymSearch,
  annulusSum,
  annulusUnionArea,
  circlesFor,
  gridFurstenberg,
  isKakeya,
  isNikodym,
  lineComplement,
  lineThrough,
  minKakeyaSize,
  nikodymWitnesses,
  parabolaKakeya,
  radiiFor,
  renWangBound,
  renWangBranch,
  setSize,
} from '@/lib/kakeya/cousins';

describe('lines in F_q²', () => {
  it('has q points on each line, starting at the given point', () => {
    const L = lineThrough(7, 2, 5);
    expect(L.length).toBe(5);
    expect(L[0]).toBe(7);
    expect(new Set(L).size).toBe(5);
    expect(lineThrough(0, 5, 5)).toEqual([0, 5, 10, 15, 20]);
  });
});

describe('Nikodym sets', () => {
  it('recognises the whole plane and the complement of a line', () => {
    for (const q of [3, 5, 7, 11]) {
      expect(isNikodym(new Uint8Array(q * q).fill(1), q)).toBe(true);
      const N = lineComplement(q);
      expect(setSize(N)).toBe(q * q - q);
      expect(isNikodym(N, q)).toBe(true);
      expect(isNikodym(new Uint8Array(q * q), q)).toBe(false);
    }
  });

  it('gives a witness line that really lies in the set', () => {
    const q = 5;
    const N = lineComplement(q);
    const w = nikodymWitnesses(N, q);
    for (let p = 0; p < q * q; p++) {
      expect(w[p]).toBeGreaterThanOrEqual(0);
      expect(lineThrough(p, w[p], q).slice(1).every((x) => N[x])).toBe(true);
    }
  });

  it('finds the exact minimum for q = 3 by search, matching exhaustive enumeration', () => {
    const q = 3;
    let min = Infinity;
    for (let mask = 0; mask < 1 << 9; mask++) {
      const N = Uint8Array.from({ length: 9 }, (_, i) => (mask >> i) & 1);
      if (isNikodym(N, q)) min = Math.min(min, setSize(N));
    }
    const s = new NikodymSearch(q, 2);
    while (s.step(1e9, 60));
    expect(s.bestSize).toBe(min);
    expect(isNikodym(s.best, q)).toBe(true);
  });

  it('finds Nikodym sets for larger q that stay much bigger than Kakeya sets', () => {
    for (const q of [7, 11]) {
      const s = new NikodymSearch(q, 1);
      while (s.step(1e9, 10));
      expect(isNikodym(s.best, q)).toBe(true);
      expect(s.bestSize).toBeLessThanOrEqual(q * q - q);
      expect(s.bestSize).toBeGreaterThan(minKakeyaSize(q));
    }
  });
});

describe('Kakeya sets from a parabola', () => {
  it('have the minimum size for odd q and contain a line in every direction', () => {
    for (const q of [3, 5, 7, 11]) {
      const K = parabolaKakeya(q);
      expect(isKakeya(K, q)).toBe(true);
      expect(setSize(K)).toBe(minKakeyaSize(q));
      expect(setSize(K)).toBe((q * (q + 1)) / 2 + (q - 1) / 2);
    }
    expect(minKakeyaSize(4)).toBe(10);
    // The complement of y = 0 has no vertical line, so it is Nikodym but not Kakeya.
    expect(isKakeya(lineComplement(5), 5)).toBe(false);
    expect(isKakeya(new Uint8Array(25), 5)).toBe(false);
  });
});

describe('Furstenberg sets', () => {
  it('evaluates the Ren–Wang bound on each branch', () => {
    expect(renWangBound(0.5, 0.2)).toBeCloseTo(0.7, 14);
    expect(renWangBranch(0.5, 0.2)).toBe('s + t');
    expect(renWangBound(0.5, 1.5)).toBeCloseTo(1.5, 14);
    expect(renWangBound(0.2, 1.5)).toBeCloseTo(1.05, 14);
    expect(renWangBranch(0.2, 1.5)).toBe('(3s + t)/2');
    expect(renWangBound(0.9, 2)).toBeCloseTo(1.9, 14);
    expect(renWangBranch(0.9, 2)).toBe('s + 1');
    expect(renWangBound(1, 2)).toBe(2);
    expect(renWangBound(Number.NaN, 1)).toBeNaN();
  });

  it('builds the grid example with m points per line on about 2m³ points', () => {
    const m = 8;
    const g = gridFurstenberg(m, m, m, m * m);
    expect(g.lines).toBe(m ** 3);
    expect(g.incidences).toBe(m ** 4);
    expect(g.points).toBeLessThanOrEqual(2 * m ** 3);
    expect(g.points).toBeGreaterThan(1.3 * m ** 3);
    expect(g.sEst).toBeCloseTo(0.5, 12);
    expect(g.tEst).toBeCloseTo(1.5, 12);
    // Measured dimension sits just above the Ren–Wang bound 3/2 at (1/2, 3/2).
    expect(g.dimEst).toBeGreaterThanOrEqual(renWangBound(g.sEst, g.tEst));
    expect(g.dimEst).toBeLessThan(1.5 + Math.log(2) / Math.log(m * m) + 1e-9);
  });

  it('clamps its parameters and handles a single line', () => {
    const g = gridFurstenberg(100, 100, 1, 1);
    expect(g.lines).toBe(1);
    expect(g.points).toBe(12);
    expect(g.incidences).toBe(12);
    expect(g.richest).toBe(1);
  });
});

describe('annuli', () => {
  it('measures one annulus and concentric (disjoint) annuli exactly enough', () => {
    const d = 0.02;
    expect(annulusUnionArea([{ cx: 0, cy: 0, r: 1 }], d, d / 20)).toBeCloseTo(2 * Math.PI * d, 4);
    const conc = circlesFor('concentric', radiiFor(50), 1);
    expect(annulusUnionArea(conc, d, d / 8) / annulusSum(conc, d)).toBeCloseTo(1, 2);
  });

  it('keeps a positive fraction of the total area for random centres as δ shrinks', () => {
    const fr = [8, 32].map((N) => {
      const c = circlesFor('random', radiiFor(N), 3);
      return annulusUnionArea(c, 1 / N) / annulusSum(c, 1 / N);
    });
    expect(fr[1]).toBeGreaterThan(0.3);
    expect(fr[1]).toBeLessThanOrEqual(1 + 1e-9);
  });

  it('searches for overlapping centres and beats random centres', () => {
    const N = 16;
    const s = new AnnulusSearch(radiiFor(N), 1 / N, 16, 1);
    let guard = 0;
    while (s.step(0) && guard++ < 1000);
    expect(s.done).toBe(true);
    expect(s.circles.length).toBe(N);
    const searched = annulusUnionArea(s.circles, 1 / N);
    const random = annulusUnionArea(circlesFor('random', radiiFor(N), 1), 1 / N);
    expect(searched).toBeLessThan(random);
  });

  it('computes the same area in chunks and handles no circles', () => {
    const c = circlesFor('tangent', radiiFor(10), 1);
    const job = new AnnulusUnionJob(c, 0.1);
    let guard = 0;
    while (job.step(0) && guard++ < 1e5);
    expect(job.area).toBeCloseTo(annulusUnionArea(c, 0.1), 12);
    expect(annulusUnionArea([], 0.1)).toBe(0);
  });
});
