import { describe, expect, it } from 'vitest';
import { combination, multiply } from '@/lib/bsd/curve';
import { getEntry } from '@/lib/bsd/catalogue';
import { canonicalHeight, determinant, heightByDoubling, heightMatrix, quadraticForm, regulator } from '@/lib/bsd/heights';
import { doublingSequence, gramToBasis, heightGrowth, latticePoints, lllReduce2, multiplyInt, transformGram } from '@/lib/bsd/lattice';

const dot = (u: number[], v: number[]) => u.reduce((s, x, i) => s + x * v[i], 0);
const E389 = getEntry('389a1');
const M389 = heightMatrix(E389.curve, E389.generators);

describe('gramToBasis', () => {
  it('reproduces the height matrices of 389a1, 5077a1 and 234446a1 to 10⁻¹²', () => {
    for (const label of ['389a1', '5077a1', '234446a1']) {
      const e = getEntry(label);
      const M = heightMatrix(e.curve, e.generators);
      const V = gramToBasis(M);
      expect(V).not.toBeNull();
      for (let i = 0; i < M.length; i++) for (let j = 0; j < M.length; j++) expect(Math.abs(dot(V![i], V![j]) - M[i][j])).toBeLessThan(1e-12);
      // The volume of the cell squared is the regulator.
      const vol = V!.reduce((p, row, i) => p * row[i], 1);
      expect(Math.abs(vol * vol - regulator(e.curve, e.generators))).toBeLessThan(1e-12);
    }
  });

  it('matches the LMFDB regulators of 389a1 and 5077a1', () => {
    for (const label of ['389a1', '5077a1']) {
      const e = getEntry(label);
      expect(Math.abs(determinant(heightMatrix(e.curve, e.generators)) - e.ref!.regulator!)).toBeLessThan(1e-10);
    }
  });

  it('refuses matrices that are not positive definite', () => {
    expect(gramToBasis([[1, 2], [2, 1]])).toBeNull();
    expect(gramToBasis([[0, 0], [0, 1]])).toBeNull();
    expect(gramToBasis([[1, 0.5], [0.4, 1]])).toBeNull();
    expect(gramToBasis([[NaN]])).toBeNull();
    expect(gramToBasis([[1, 0]])).toBeNull();
    expect(gramToBasis([])).toEqual([]);
  });
});

describe('latticePoints', () => {
  it('counts grow like the area of the ellipse nᵀMn ≤ R²', () => {
    const det = determinant(M389);
    for (const R of [4, 8, 16]) {
      const count = latticePoints(M389, R).length;
      const area = (Math.PI * R * R) / Math.sqrt(det);
      expect(Math.abs(count - area) / area).toBeLessThan(R >= 8 ? 0.05 : 0.15);
    }
  });

  it('counts grow like the volume of the ellipsoid for rank 3', () => {
    const e = getEntry('5077a1');
    const M = heightMatrix(e.curve, e.generators);
    const R = 6;
    const vol = ((4 / 3) * Math.PI * R ** 3) / Math.sqrt(determinant(M));
    expect(Math.abs(latticePoints(M, R).length - vol) / vol).toBeLessThan(0.05);
  });

  it('every height from the actual point equals the quadratic form to 10⁻⁹ (|a|, |b| ≤ 3)', () => {
    const pts = latticePoints(M389, 10).filter((p) => Math.abs(p.n[0]) <= 3 && Math.abs(p.n[1]) <= 3);
    expect(pts.length).toBe(49);
    for (const p of pts) {
      const R = combination(E389.curve, p.n, E389.generators);
      expect(Math.abs(canonicalHeight(E389.curve, R) - p.height)).toBeLessThan(1e-9);
    }
  });

  it('is sorted, starts at zero, and is symmetric under n → −n', () => {
    const pts = latticePoints(M389, 3);
    expect(pts[0].n).toEqual([0, 0]);
    expect(pts[0].height).toBe(0);
    for (let i = 1; i < pts.length; i++) expect(pts[i].height).toBeGreaterThanOrEqual(pts[i - 1].height);
    const keys = new Set(pts.map((p) => p.n.join(',')));
    for (const p of pts) expect(keys.has(p.n.map((x) => -x).join(','))).toBe(true);
  });

  it('handles degenerate input without NaN', () => {
    expect(latticePoints(M389, 0)).toEqual([{ n: [0, 0], height: 0 }]);
    expect(latticePoints(M389, -1)).toEqual([]);
    expect(latticePoints(M389, NaN)).toEqual([]);
    expect(latticePoints([[1, 2], [2, 1]], 3)).toEqual([]);
    expect(latticePoints([], 3)).toEqual([{ n: [], height: 0 }]);
  });
});

describe('changes of basis and Lagrange–Gauss', () => {
  const moves = [
    [[1, 1], [0, 1]],
    [[1, 0], [1, 1]],
    [[0, 1], [-1, 0]],
    [[1, -1], [0, 1]],
    [[1, 0], [-3, 1]],
  ];

  it('unimodular changes keep the determinant to 10⁻¹²', () => {
    const det = determinant(M389);
    let U = [[1, 0], [0, 1]];
    for (let i = 0; i < 40; i++) {
      U = multiplyInt(moves[(i * 7) % moves.length], U);
      expect(Math.abs(determinant(transformGram(M389, U)) - det)).toBeLessThan(1e-12 * Math.max(1, Math.abs(U[0][0] * U[1][1])));
    }
  });

  it('a new basis has the heights of the actual new points', () => {
    const U = [[2, -1], [3, -1]]; // det = 1
    const G = transformGram(M389, U);
    for (let i = 0; i < 2; i++) {
      const R = combination(E389.curve, U[i], E389.generators);
      expect(Math.abs(canonicalHeight(E389.curve, R) - G[i][i])).toBeLessThan(1e-9);
    }
  });

  it('reduces to a basis with |v₁| ≤ |v₂| ≤ |v₂ ± v₁| from many starting bases', () => {
    const det = determinant(M389);
    let U = [[1, 0], [0, 1]];
    let minimum = Infinity;
    for (const p of latticePoints(M389, 3)) if (p.height > 0) minimum = Math.min(minimum, p.height);
    for (let i = 0; i < 25; i++) {
      U = multiplyInt(moves[(i * 3 + 1) % moves.length], U);
      const start = transformGram(M389, U);
      const red = lllReduce2(start)!;
      const G = red.gram;
      expect(G[0][0]).toBeLessThanOrEqual(G[1][1] + 1e-12);
      expect(G[1][1]).toBeLessThanOrEqual(G[1][1] + G[0][0] + 2 * G[0][1] + 1e-12);
      expect(G[1][1]).toBeLessThanOrEqual(G[1][1] + G[0][0] - 2 * G[0][1] + 1e-12);
      // The first vector is a shortest vector of the whole lattice.
      expect(Math.abs(G[0][0] - minimum)).toBeLessThan(1e-9);
      expect(Math.abs(determinant(G) - det)).toBeLessThan(1e-12 * Math.max(1, ...start.flat().map(Math.abs)));
      // Every step stays in SL₂(ℤ), and the last step's basis is the one returned.
      for (const s of red.steps) expect(s.U[0][0] * s.U[1][1] - s.U[0][1] * s.U[1][0]).toBe(1);
      expect(red.steps[red.steps.length - 1].U).toEqual(red.U);
    }
  });

  it('reduces the generators of 389a1 to (Q, −P − Q)', () => {
    const red = lllReduce2(M389)!;
    expect(red.U).toEqual([[0, 1], [-1, -1]]);
    expect(lllReduce2([[1, 2], [2, 1]])).toBeNull();
    expect(lllReduce2([[1]])).toBeNull();
  });
});

describe('heightGrowth and doubling', () => {
  it('h(nP) − n²ĥ(P) stays within a band of width < 5 for 37a1, n ≤ 30', () => {
    const e = getEntry('37a1');
    const rows = heightGrowth(e.curve, e.generators[0], 30);
    expect(rows.length).toBe(30);
    const diffs = rows.map((r) => r.difference);
    expect(Math.max(...diffs) - Math.min(...diffs)).toBeLessThan(5);
    // h(nP)/n² → ĥ(P): by n = 30 the error is below 10⁻³.
    expect(Math.abs(rows[29].naive / 900 - canonicalHeight(e.curve, e.generators[0]))).toBeLessThan(1e-3);
    // The multiples are the true multiples.
    expect(rows[6].point).toEqual(multiply(e.curve, 7, e.generators[0]));
  });

  it('stays bounded for the other rank-1 curves', () => {
    for (const label of ['43a1', '53a1', '65a1']) {
      const e = getEntry(label);
      const diffs = heightGrowth(e.curve, e.generators[0], 30).map((r) => r.difference);
      expect(diffs.every(Number.isFinite)).toBe(true);
      expect(Math.max(...diffs) - Math.min(...diffs)).toBeLessThan(5);
    }
  });

  it('doubling agrees with heightByDoubling and closes on the LMFDB height of 37a1', () => {
    const e = getEntry('37a1');
    const P = e.generators[0];
    const rows = doublingSequence(e.curve, P, 7);
    for (const r of rows) expect(Math.abs(r.value - heightByDoubling(e.curve, P, r.k))).toBeLessThan(1e-12);
    expect(Math.abs(rows[7].value - e.ref!.regulator!)).toBeLessThan(1e-4);
    expect(Math.abs(canonicalHeight(e.curve, P) - e.ref!.regulator!)).toBeLessThan(1e-12);
    // Errors shrink by about a factor of 4 per doubling, on average.
    const err = rows.map((r) => Math.abs(r.value - e.ref!.regulator!));
    expect(err[7]).toBeLessThan(err[2] / 50);
  });

  it('returns nothing for O and finite values for a torsion point', () => {
    const e = getEntry('65a1');
    expect(heightGrowth(e.curve, null, 10)).toEqual([]);
    const T = { x: { num: BigInt(0), den: BigInt(1) }, y: { num: BigInt(0), den: BigInt(1) } }; // order 2 on 65a1
    const rows = heightGrowth(e.curve, T, 4);
    expect(rows[1].point).toBeNull();
    expect(rows.every((r) => Number.isFinite(r.difference))).toBe(true);
    expect(doublingSequence(e.curve, T, 3).map((r) => r.value)).toEqual([0, 0, 0, 0]);
  });

  it('the quadratic form gives ĥ(nP) = n²ĥ(P)', () => {
    const e = getEntry('53a1');
    const h = canonicalHeight(e.curve, e.generators[0]);
    for (const n of [2, 5, 9]) expect(Math.abs(canonicalHeight(e.curve, multiply(e.curve, n, e.generators[0])) - quadraticForm([[h]], [n]))).toBeLessThan(1e-9 * n * n);
  });
});
