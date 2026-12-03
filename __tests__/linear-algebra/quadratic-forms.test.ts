import { describe, expect, it } from 'vitest';
import { seededRng } from '@/lib/crypto/random';
import { approxEqual, det, matMul, matVec, maxAbs, matSub, transpose, type Matrix, type Vec } from '@/lib/linear-algebra/dense';
import {
  ballEnergy,
  ballStep,
  chainEigenvalueExact,
  chainEnergy,
  chainModes,
  chainPosition,
  chainVelocity,
  cholesky,
  classify,
  imageEllipse,
  inertia,
  isSymmetric,
  leadingMinors,
  modeCoefficients,
  modeEnergies,
  quadForm,
  rebuild,
  spectral,
  spectral2,
  spectralStage,
  stiffnessMatrix,
  surfaceShape,
  sylvester,
  sym2,
} from '@/lib/linear-algebra/quadratic-forms';

const randSym = (rng: () => number, n: number, spread = 3): Matrix => {
  const a: Matrix = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++)
    for (let j = i; j < n; j++) {
      const x = rng() * 2 * spread - spread;
      a[i][j] = x;
      a[j][i] = x;
    }
  return a;
};
const randMatrix = (rng: () => number, n: number): Matrix => Array.from({ length: n }, () => Array.from({ length: n }, () => rng() * 4 - 2));

describe('spectral decomposition', () => {
  it('rebuilds A = QΛQᵀ with orthonormal Q, for random symmetric matrices of size 1 to 5', () => {
    const rng = seededRng(11);
    for (let trial = 0; trial < 200; trial++) {
      const n = 1 + (trial % 5);
      const a = randSym(rng, n);
      const sp = spectral(a)!;
      expect(sp).not.toBeNull();
      expect(approxEqual(rebuild(sp.Q, sp.values), a, 1e-9)).toBe(true);
      const qtq = matMul(transpose(sp.Q), sp.Q)!;
      expect(maxAbs(matSub(qtq, Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)))))).toBeLessThan(1e-10);
      for (let k = 1; k < n; k++) expect(sp.values[k]).toBeLessThanOrEqual(sp.values[k - 1]);
      // Av = λv column by column.
      for (let k = 0; k < n; k++) {
        const v = sp.Q.map((r) => r[k]);
        const av = matVec(a, v)!;
        av.forEach((x, i) => expect(x).toBeCloseTo(sp.values[k] * v[i], 9));
      }
    }
  });

  it('refuses a matrix that is not symmetric', () => {
    expect(spectral([[1, 2], [0, 1]])).toBeNull();
    expect(isSymmetric([[1, 2, 3]])).toBe(false);
    expect(isSymmetric([[2, -1], [-1, 2]])).toBe(true);
  });

  it('gives a proper rotation in 2D, and the animation ends at A', () => {
    const rng = seededRng(5);
    for (let trial = 0; trial < 200; trial++) {
      const [a, b, c] = [rng() * 6 - 3, rng() * 6 - 3, rng() * 6 - 3];
      const sp = spectral2(a, b, c);
      expect(det(sp.Q)).toBeCloseTo(1, 12);
      expect(sp.angle).toBeGreaterThan(-Math.PI / 2 - 1e-12);
      expect(sp.angle).toBeLessThanOrEqual(Math.PI / 2 + 1e-12);
      expect(approxEqual(rebuild(sp.Q, sp.values), sym2(a, b, c), 1e-9)).toBe(true);
      expect(approxEqual(spectralStage(sp, 3), sym2(a, b, c), 1e-9)).toBe(true);
      expect(approxEqual(spectralStage(sp, 0), [[1, 0], [0, 1]], 1e-12)).toBe(true);
      // After the first turn, q₁ lies along e₁ and q₂ along e₂.
      const turned = spectralStage(sp, 1);
      const t1 = matVec(turned, sp.q1)!;
      const t2 = matVec(turned, sp.q2)!;
      expect(t1[0]).toBeCloseTo(1, 10);
      expect(t1[1]).toBeCloseTo(0, 10);
      expect(t2[1]).toBeCloseTo(1, 10);
      // After the stretch, the map is ΛQᵀ: q₁ ↦ λ₁e₁.
      const s1 = matVec(spectralStage(sp, 2), sp.q1)!;
      expect(s1[0]).toBeCloseTo(sp.values[0], 10);
      expect(s1[1]).toBeCloseTo(0, 10);
      // Stages join continuously.
      for (const edge of [1, 2]) expect(approxEqual(spectralStage(sp, edge - 1e-9), spectralStage(sp, edge), 1e-6)).toBe(true);
    }
  });

  it('handles A = λI and the zero matrix', () => {
    const sp = spectral2(2, 0, 2);
    expect(sp.values).toEqual([2, 2]);
    expect(sp.angle).toBe(0);
    const z = spectral2(0, 0, 0);
    expect(z.values).toEqual([0, 0]);
    expect(Number.isFinite(z.angle)).toBe(true);
  });

  it('matches a hand computation: [[2, 1], [1, 2]] has eigenvalues 3 and 1 along the diagonals', () => {
    const sp = spectral2(2, 1, 2);
    expect(sp.values[0]).toBeCloseTo(3, 12);
    expect(sp.values[1]).toBeCloseTo(1, 12);
    expect(sp.angle).toBeCloseTo(Math.PI / 4, 12);
  });
});

describe('the image of the unit circle', () => {
  it('has semi-axes |λ| along the eigenvectors for a symmetric matrix', () => {
    const rng = seededRng(21);
    for (let trial = 0; trial < 200; trial++) {
      const [a, b, c] = [rng() * 6 - 3, rng() * 6 - 3, rng() * 6 - 3];
      const e = imageEllipse(sym2(a, b, c));
      const sp = spectral2(a, b, c);
      const mags = sp.values.map(Math.abs).sort((x, y) => y - x);
      expect(e.axes[0].length).toBeCloseTo(mags[0], 9);
      expect(e.axes[1].length).toBeCloseTo(mags[1], 9);
      expect(e.area).toBeCloseTo(Math.PI * Math.abs(a * c - b * b), 8);
      expect(Math.abs(e.axes[0].dir[0] * e.axes[1].dir[0] + e.axes[0].dir[1] * e.axes[1].dir[1])).toBeLessThan(1e-9);
    }
  });

  it('puts every image point of the circle on the ellipse, for any matrix', () => {
    const rng = seededRng(3);
    for (let trial = 0; trial < 100; trial++) {
      const a = randMatrix(rng, 2);
      if (Math.abs(det(a)) < 1e-3) continue;
      const e = imageEllipse(a);
      for (let k = 0; k < 12; k++) {
        const t = (k * Math.PI) / 6;
        const p = matVec(a, [Math.cos(t), Math.sin(t)])!;
        const u = (p[0] * e.axes[0].dir[0] + p[1] * e.axes[0].dir[1]) / e.axes[0].length;
        const w = (p[0] * e.axes[1].dir[0] + p[1] * e.axes[1].dir[1]) / e.axes[1].length;
        expect(u * u + w * w).toBeCloseTo(1, 8);
      }
    }
  });

  it('flattens to a segment for a singular matrix and to a point for zero', () => {
    const flat = imageEllipse([[1, 2], [2, 4]]);
    expect(flat.axes[0].length).toBeCloseTo(5, 12);
    expect(flat.axes[1].length).toBe(0);
    const zero = imageEllipse([[0, 0], [0, 0]]);
    expect(zero.axes[0].length).toBe(0);
    expect(zero.area).toBe(0);
  });
});

describe('definiteness: eigenvalues, Sylvester and Cholesky agree', () => {
  it('on random symmetric matrices of size 1 to 4', () => {
    const rng = seededRng(99);
    let pd = 0;
    let nd = 0;
    for (let trial = 0; trial < 2000; trial++) {
      const n = 1 + (trial % 4);
      // Mix in some matrices built to be positive definite (BᵀB + small multiple of I).
      let a = randSym(rng, n);
      if (trial % 3 === 0) {
        const b = randMatrix(rng, n);
        a = matMul(transpose(b), b)!.map((r, i) => r.map((x, j) => x + (i === j ? 0.05 : 0)));
      }
      if (trial % 7 === 0) a = a.map((r) => r.map((x) => -x));
      const kind = classify(spectral(a)!.values);
      const syl = sylvester(a);
      const L = cholesky(a);
      expect(syl === 'positive definite').toBe(kind === 'positive definite');
      expect(syl === 'negative definite').toBe(kind === 'negative definite');
      expect(L !== null).toBe(kind === 'positive definite');
      if (L) {
        expect(approxEqual(matMul(L, transpose(L))!, a, 1e-9)).toBe(true);
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) expect(L[i][j]).toBe(0);
        pd++;
      }
      if (kind === 'negative definite') nd++;
    }
    expect(pd).toBeGreaterThan(300);
    expect(nd).toBeGreaterThan(30);
  });

  it('classifies the borderline cases by hand', () => {
    expect(classify(spectral(sym2(1, 1, 1))!.values)).toBe('positive semi-definite');
    expect(classify(spectral(sym2(-1, 1, -1))!.values)).toBe('negative semi-definite');
    expect(classify(spectral(sym2(0, 0, 0))!.values)).toBe('zero');
    expect(classify(spectral(sym2(1, 0, -1))!.values)).toBe('indefinite');
    expect(classify(spectral(sym2(0, 1, 0))!.values)).toBe('indefinite');
    expect(surfaceShape('indefinite')).toBe('a saddle');
    // Leading minors miss semi-definiteness: [[0, 0], [0, −1]] has minors 0, 0 but is negative semi-definite.
    expect(leadingMinors(sym2(0, 0, -1))).toEqual([0, 0]);
    expect(sylvester(sym2(0, 0, -1))).toBe('neither');
    expect(cholesky(sym2(1, 1, 1))).toBeNull();
    expect(cholesky([[1, 2], [0, 1]])).toBeNull();
  });

  it('gives a = minor 1 and ac − b² = minor 2 for [[a, b], [b, c]]', () => {
    const m = leadingMinors(sym2(2, 1.5, 3));
    expect(m[0]).toBe(2);
    expect(m[1]).toBeCloseTo(6 - 2.25, 12);
  });

  it('obeys Sylvester’s law of inertia: SᵀAS has the same sign counts for invertible S', () => {
    const rng = seededRng(7);
    for (let trial = 0; trial < 300; trial++) {
      const n = 2 + (trial % 3);
      const a = randSym(rng, n);
      const s = randMatrix(rng, n);
      if (Math.abs(det(s)) < 0.05) continue;
      const b = matMul(matMul(transpose(s), a)!, s)!;
      const sym = b.map((r, i) => r.map((_, j) => (b[i][j] + b[j][i]) / 2));
      expect(inertia(spectral(sym)!.values)).toEqual(inertia(spectral(a)!.values));
    }
  });

  it('evaluates xᵀAx', () => {
    expect(quadForm(sym2(2, 1, 3), [1, 2])).toBe(2 + 4 + 12);
  });
});

describe('a ball on the surface', () => {
  it('loses energy to friction and settles at the bottom of a bowl', () => {
    const a = sym2(1, 0.3, 0.6);
    let ball = { x: [1.2, -0.8] as Vec, v: [0, 0] as Vec };
    let e = ballEnergy(a, ball);
    for (let i = 0; i < 4000; i++) {
      ball = ballStep(a, ball, 0.01, 0.8);
      const next = ballEnergy(a, ball);
      expect(next).toBeLessThanOrEqual(e + 1e-6);
      e = next;
    }
    expect(Math.hypot(ball.x[0], ball.x[1])).toBeLessThan(1e-3);
  });

  it('rolls off a saddle along the downhill direction and stops at the edge', () => {
    const a = sym2(1, 0, -1);
    let ball = { x: [0.5, 0.01] as Vec, v: [0, 0] as Vec };
    for (let i = 0; i < 3000; i++) ball = ballStep(a, ball, 0.01, 0.5, 2);
    expect(Math.abs(ball.x[1])).toBe(2);
    expect(Math.abs(ball.x[0])).toBeLessThan(0.05);
  });
});

describe('the chain of masses and springs', () => {
  it('builds the tridiagonal stiffness matrix', () => {
    expect(stiffnessMatrix(3)).toEqual([
      [2, -1, 0],
      [-1, 2, -1],
      [0, -1, 2],
    ]);
  });

  it('has eigenvalues (k/m)(2 − 2cos(jπ/(n + 1))) and sine-shaped modes', () => {
    for (let n = 1; n <= 8; n++) {
      for (const [k, m] of [
        [1, 1],
        [3, 2],
      ]) {
        const chain = chainModes(n, k, m);
        chain.modes.forEach((mode, idx) => {
          const j = idx + 1;
          expect(mode.lambda).toBeCloseTo(chainEigenvalueExact(n, j, k, m), 10);
          expect(mode.omega).toBeCloseTo(Math.sqrt(chainEigenvalueExact(n, j, k, m)), 10);
          // Mode j is proportional to sin(i j π/(n + 1)), i = 1 … n.
          const exact = Array.from({ length: n }, (_, i) => Math.sin(((i + 1) * j * Math.PI) / (n + 1)));
          const len = Math.hypot(...exact);
          exact.forEach((x, i) => expect(mode.shape[i]).toBeCloseTo(x / len, 9));
        });
      }
    }
  });

  it('starts where it was put, from rest, and recovers the mode amounts', () => {
    const chain = chainModes(5);
    const x0 = [0.3, -0.2, 0.8, 0, -0.5];
    const c = modeCoefficients(chain, x0);
    chainPosition(chain, c, 0).forEach((x, i) => expect(x).toBeCloseTo(x0[i], 12));
    chainVelocity(chain, c, 0).forEach((v) => expect(v).toBeCloseTo(0, 12));
  });

  it('solves m x″ = −Kx (checked by finite differences)', () => {
    const chain = chainModes(4, 2, 1.5);
    const c = modeCoefficients(chain, [1, -0.4, 0.2, 0.7]);
    const h = 1e-4;
    for (const t of [0.3, 1.7, 5.2]) {
      const acc = chainPosition(chain, c, t + h).map((x, i) => (x - 2 * chainPosition(chain, c, t)[i] + chainPosition(chain, c, t - h)[i]) / (h * h));
      const force = matVec(chain.K, chainPosition(chain, c, t))!.map((f) => -f / chain.m);
      acc.forEach((a, i) => expect(a).toBeCloseTo(force[i], 4));
    }
  });

  it('conserves total energy and the energy of each mode separately', () => {
    const rng = seededRng(42);
    for (let n = 2; n <= 8; n++) {
      const chain = chainModes(n);
      const x0 = Array.from({ length: n }, () => rng() * 2 - 1);
      const c = modeCoefficients(chain, x0);
      const e0 = chainEnergy(chain, x0, new Array(n).fill(0));
      const m0 = modeEnergies(chain, x0, new Array(n).fill(0));
      expect(m0.reduce((s, e) => s + e, 0)).toBeCloseTo(e0, 10);
      for (const t of [0.5, 3.1, 17.9, 123.4]) {
        const x = chainPosition(chain, c, t);
        const v = chainVelocity(chain, c, t);
        expect(chainEnergy(chain, x, v)).toBeCloseTo(e0, 10);
        modeEnergies(chain, x, v).forEach((e, j) => expect(e).toBeCloseTo(m0[j], 10));
      }
    }
  });

  it('moves a pure mode rigidly in shape', () => {
    const chain = chainModes(6);
    const c = new Array(6).fill(0);
    c[2] = 0.7;
    const shape = chain.modes[2].shape;
    for (const t of [0.4, 2.2, 9.9]) {
      const x = chainPosition(chain, c, t);
      const f = 0.7 * Math.cos(chain.modes[2].omega * t);
      x.forEach((xi, i) => expect(xi).toBeCloseTo(f * shape[i], 12));
    }
  });
});
