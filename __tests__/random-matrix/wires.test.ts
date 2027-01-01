import { describe, expect, it } from 'vitest';
import { mulberry32 } from '@/lib/rl/random';
import { embedHermitian, symmetricEigenvalues, undoubleSpectrum } from '@/lib/random-matrix/eigen';
import { semicircleDensity } from '@/lib/random-matrix/ensembles';
import { poissonSpacing, unfoldSemicircle, wignerSurmise } from '@/lib/random-matrix/statistics';
import { WIRES_SAMPLE, WIRES_SEED } from '@/lib/random-matrix/wires-sample';
import { bigSpectrum, bigTable, makeTable, pack, places, realForm, stack, tallest, unpack, yieldTo, type Fill, type Push } from '@/lib/random-matrix/wires';
import { hermiteEquilibrium } from '@/components/RandomMatrix/Spectrum/coulombGas';
import { catenary, Near } from '@/components/RandomMatrix/Room/near';

const FILLS: Fill[] = ['gaussian', 'rademacher', 'uniform'];
const rowsOf = (a: Float64Array, n: number) => Array.from({ length: n }, (_, i) => Array.from(a.subarray(i * n, i * n + n)));
const sum = (x: ArrayLike<number>, f = (v: number) => v) => Array.from(x).reduce((s, v) => s + f(v), 0);
/** Share of a half circle’s area to the left of x */
const below = (x: number) => 0.5 + (x * Math.sqrt(Math.max(0, 4 - x * x))) / (4 * Math.PI) + Math.asin(Math.max(-1, Math.min(1, x / 2))) / Math.PI;
/** Largest distance between the share of places up to x and the share that the half circle has there */
const farthest = (x: number[]) => Math.max(...x.map((v, i) => Math.max(Math.abs((i + 1) / x.length - below(v)), Math.abs(i / x.length - below(v)))));

/** How far det(A − λ) is from zero, by the smallest pivot of elimination with pivoting, for a check that shares no code with the solver */
function smallestPivot(a: number[][], x: number): number {
  const m = a.map((r, i) => r.map((v, j) => v - (i === j ? x : 0)));
  const n = m.length;
  let least = Infinity;
  for (let k = 0; k < n; k++) {
    let [pi, pj] = [k, k];
    for (let i = k; i < n; i++) for (let j = k; j < n; j++) if (Math.abs(m[i][j]) > Math.abs(m[pi][pj])) [pi, pj] = [i, j];
    [m[k], m[pi]] = [m[pi], m[k]];
    for (const r of m) [r[k], r[pj]] = [r[pj], r[k]];
    least = Math.min(least, Math.abs(m[k][k]));
    if (least < 1e-14) return least;
    for (let i = k + 1; i < n; i++) { const f = m[i][k] / m[k][k]; for (let j = k; j < n; j++) m[i][j] -= f * m[k][j]; }
  }
  return least;
}

describe('eigenvalues of the tables', () => {
  it('agree with Jacobi, the trace, the trace of the square, and a vanishing determinant', () => {
    for (const fill of FILLS) {
      for (const n of [5, 16, 32]) {
        const t = makeTable(n, 1, fill, mulberry32(n));
        const a = rowsOf(realForm(t, 0.7), n);
        const x = places(t, 0.7);
        symmetricEigenvalues(a).forEach((v, i) => expect(x[i]).toBeCloseTo(v, 9));
        expect(sum(x)).toBeCloseTo(a.reduce((s, r, i) => s + r[i], 0), 9);
        expect(sum(x, (v) => v * v)).toBeCloseTo(a.flat().reduce((s, v) => s + v * v, 0), 9);
        for (const v of x) expect(smallestPivot(a, v)).toBeLessThan(1e-9);
      }
    }
  });

  it('with pairs of numbers are those of a complex Hermitian matrix', () => {
    const n = 9;
    const t = makeTable(n, 2, 'gaussian', mulberry32(4));
    const part = (c: number) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (__, j) => {
      const v = t.first[(Math.max(i, j) * n + Math.min(i, j)) * 2 + c] / Math.sqrt(2 * n);
      return c ? (i === j ? 0 : j > i ? -v : v) : v;
    }));
    const real = undoubleSpectrum(symmetricEigenvalues(embedHermitian(part(0), part(1))));
    places(t).forEach((v, i) => expect(v).toBeCloseTo(real[i], 9));
  });

  it('with four numbers each appear four times', () => {
    const n = 7;
    const t = makeTable(n, 4, 'gaussian', mulberry32(8));
    const all = symmetricEigenvalues(rowsOf(realForm(t, 0), 4 * n));
    places(t).forEach((v, i) => { for (let k = 0; k < 4; k++) expect(all[4 * i + k]).toBeCloseTo(v, 9); });
  });

  it('a table of coin flips holds only 1 and −1', () => {
    const t = makeTable(8, 1, 'rademacher', mulberry32(2));
    for (let i = 0; i < 8; i++) for (let j = 0; j <= i; j++) expect(Math.abs(t.first[i * 8 + j])).toBe(1);
  });
});

describe('gaps', () => {
  const gaps = (push: Push, tables: number, fill: Fill = 'gaussian') => {
    const random = mulberry32(99 + push);
    return Array.from({ length: tables }, () => unfoldSemicircle(places(makeTable(32, push, fill, random)).sort((a, b) => a - b))).flat();
  };
  const share = (x: number[], s: number) => x.filter((v) => v < s).length / x.length;
  const area = (f: (s: number) => number, s: number) => { let t = 0; for (let i = 0; i < 1000; i++) t += f(((i + 0.5) * s) / 1000) * (s / 1000); return t; };

  it('have the same average on both wires, but tiny ones are rare only for tables', () => {
    const [chance, one, two, four] = [gaps(0, 900), gaps(1, 900), gaps(2, 400), gaps(4, 150)];
    for (const g of [chance, one, two, four]) expect(Math.abs(sum(g) / g.length - 1)).toBeLessThan(0.06);
    expect(share(chance, 0.25)).toBeGreaterThan(area(poissonSpacing, 0.25) - 0.02);
    expect(share(chance, 0.25)).toBeLessThan(area(poissonSpacing, 0.25) + 0.03);
    expect(Math.abs(share(one, 0.25) - area((s) => wignerSurmise(s, 1), 0.25))).toBeLessThan(0.012);
    expect(Math.abs(share(two, 0.4) - area((s) => wignerSurmise(s, 2), 0.4))).toBeLessThan(0.012);
    expect(Math.abs(share(four, 0.6) - area((s) => wignerSurmise(s, 4), 0.6))).toBeLessThan(0.02);
    expect(share(one, 0.1)).toBeLessThan(share(chance, 0.1) / 6);
  });

  it('are as rare with coin flips and flat numbers', () => {
    for (const fill of FILLS) expect(Math.abs(share(gaps(1, 500, fill), 0.25) - area((s) => wignerSurmise(s, 1), 0.25))).toBeLessThan(0.02);
  });
});

describe('a sliding table', () => {
  /**
   * No eigenvalue moves further than the change of the table, measured by the root of the sum of its squares (Weyl).
   * So two that are further apart than twice that cannot have met. Steps are halved until this holds for every pair.
   */
  const certified = (rows: number, seed: number, end: number) => {
    const t = makeTable(rows, 1, 'gaussian', mulberry32(seed));
    const [a, b] = [realForm(t, 0), realForm(t, Math.PI / 2)];
    const size = Math.sqrt(sum(a, (v) => v * v) + sum(b, (v) => v * v));
    let least = Infinity;
    for (let at = 0; at < end;) {
      const x = places(t, at);
      const gap = Math.min(...x.slice(1).map((v, i) => v - x[i]));
      least = Math.min(least, gap);
      if (gap < 1e-4) return 0;
      // The table’s speed is never more than `size` for each radian
      at += (gap * 0.49) / size;
    }
    return least;
  };
  it('never lets two birds meet in the opening, on either screen', () => {
    expect(certified(16, 6175, 1.3)).toBeGreaterThan(0.03);
    expect(certified(9, 2583, 1.3)).toBeGreaterThan(0.05);
  });
  it('lets birds of pure chance walk past each other', () => {
    const t = makeTable(16, 0, 'gaussian', mulberry32(3));
    const order = (angle: number) => places(t, angle).map((x, i) => [x, i]).sort((p, q) => p[0] - q[0]).map((p) => p[1]).join();
    expect(order(1)).not.toBe(order(0));
  });
  it('keeps to the half circle when chance places slide', () => {
    const t = makeTable(4000, 0, 'gaussian', mulberry32(6));
    for (const angle of [0, 1, 2.5]) expect(farthest(places(t, angle).sort((p, q) => p - q))).toBeLessThan(0.03);
  });
});

describe('a bird in the hand', () => {
  it('settles where Hermite polynomials say when nobody pulls', () => {
    let x = places(makeTable(12, 1, 'gaussian', mulberry32(1)));
    for (let i = 0; i < 60; i++) x = yieldTo(x, 0, 0, 0);
    hermiteEquilibrium(12).forEach((v, i) => expect(x[i]).toBeCloseTo(v, 8));
  });
  it('pushes the others along but never through', () => {
    let x = places(makeTable(12, 1, 'gaussian', mulberry32(1)));
    for (let i = 0; i < 80; i++) { x = yieldTo(x, 4, 2.2, 60); for (let j = 0; j < 11; j++) expect(x[j + 1]).toBeGreaterThan(x[j]); }
  });
});

describe('the great crowd', () => {
  it('was worked out from its tables', () => {
    for (const fill of FILLS) {
      const x = unpack(WIRES_SAMPLE[fill][700]);
      bigSpectrum(700, fill, WIRES_SEED).forEach((v, i) => { if (Math.abs(x[i] - v) > 4e-5) throw new Error(`${fill} ${i}`); });
    }
  });
  it.each(FILLS)('in %s matches the trace and the squares of all 2,000 rows', (fill) => {
    const n = 2000;
    const a = bigTable(n, fill, WIRES_SEED);
    let [trace, squares] = [0, 0];
    for (let i = 0; i < n; i++) { trace += a[i * n + i]; for (let j = 0; j <= i; j++) squares += (i === j ? 1 : 2) * a[i * n + j] ** 2; }
    const x = unpack(WIRES_SAMPLE[fill][2000]);
    expect(x.length).toBe(n);
    expect(Math.abs(sum(x) - trace)).toBeLessThan(0.005);
    expect(Math.abs(sum(x, (v) => v * v) - squares)).toBeLessThan(0.01);
  });
  it('fills a half circle, far more evenly than chance', () => {
    for (const fill of FILLS) {
      const x = Array.from(unpack(WIRES_SAMPLE[fill][2000]));
      expect(farthest(x)).toBeLessThan(0.004);
      const w = 4.2 / 100;
      const off = (y: number[]) => { let t = 0; for (let k = -40; k <= 40; k++) t += Math.abs(y.filter((v) => Math.abs(v - k * w) < w / 2).length - 2000 * w * semicircleDensity(k * w)); return t / 81; };
      expect(off(x)).toBeLessThan(1.6);
      expect(off(places(makeTable(2000, 0, fill, mulberry32(3))))).toBeGreaterThan(2.5);
    }
    expect(farthest(places(makeTable(2000, 0, 'gaussian', mulberry32(3))).sort((p, q) => p - q))).toBeGreaterThan(0.008);
  });
  it('packs and unpacks, and stacks one bird to a place', () => {
    const x = [-2.1, -0.5, 0, 1.23456];
    unpack(pack(x)).forEach((v, i) => expect(Math.abs(v - x[i])).toBeLessThan(4e-5));
    const y = unpack(WIRES_SAMPLE.gaussian[2000]);
    const rows = stack(y, 0.042);
    const spots = new Set(Array.from(rows, (r, i) => `${Math.floor(y[i] / 0.042 + 0.5)} ${r}`));
    expect(spots.size).toBe(2000);
    expect(tallest(2000, 0.042)).toBeCloseTo(2000 * 0.042 * semicircleDensity(0), 9);
  });
});

describe('the birds near us', () => {
  it('stand exactly at their places, one each, on a wire that hangs as a chain does', () => {
    const near = new Near(mulberry32(1));
    near.hang({ half: 2.5, height: [4, 3], sag: 0.1 });
    for (const push of [0, 1] as const) {
      const x = places(makeTable(16, push, 'gaussian', mulberry32(3)));
      near.settle(push, x, false);
      for (let i = 0; i < 300; i++) near.step(1 / 60, i / 60, false);
      expect(near.birds[push].length).toBe(16);
      near.birds[push].forEach((b, i) => { expect(b.at.x).toBe(x[i]); expect(b.at.y).toBeCloseTo(near.wireAt(x[i], push), 12); });
    }
    const f = catenary(2.5, 0.1);
    expect(f(2.5)).toBeCloseTo(0.1, 10);
    // A catenary is the curve whose bending is in proportion to the length of wire
    const bend = (x: number) => (f(x + 1e-3) - 2 * f(x) + f(x - 1e-3)) / 1e-6 / Math.hypot(1, (f(x + 1e-3) - f(x - 1e-3)) / 2e-3);
    expect(bend(2)).toBeCloseTo(bend(0), 5);
  });
});
