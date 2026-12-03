import { describe, expect, it, vi } from 'vitest';
import { harmonicBasis, hodgeStars, integrate, seededRandom } from '@/lib/hodge/dec';
import { torusMesh } from '@/lib/hodge/mesh';
import { cx } from '@/lib/hodge/lattice';
import {
  applyMatrix, combine, complexStructure, cotanStars, dualCoefficients, eigenvalues, fieldWithPeriods, flatPeriods, flatStar, holomorphicPeriods,
  matMul, periodMatrix, perpendicularity, preparedGenus, preparedTorus, quarterTurn, squareDefect, torusModulus,
} from '@/lib/hodge/complex-structure';

vi.setConfig({ testTimeout: 30_000 });

const randomTaus = (count: number) => {
  const r = seededRandom(17);
  return Array.from({ length: count }, () => cx(-1.5 + 3 * r(), 0.2 + 3 * r()));
};

describe('the quarter-turn on a flat torus', () => {
  it('squares to −1 for many τ, with trace 0 and determinant 1', () => {
    for (const tau of randomTaus(200)) {
      const J = flatStar(tau)!;
      expect(squareDefect(J)).toBeLessThan(1e-9);
      expect(Math.abs(J[0][0] + J[1][1])).toBeLessThan(1e-12);
      expect(Math.abs(J[0][0] * J[1][1] - J[0][1] * J[1][0] - 1)).toBeLessThan(1e-9);
    }
  });

  it('turns periods the way integrating the turned field does', () => {
    const r = seededRandom(3);
    for (const tau of randomTaus(200)) {
      const A = 4 * r() - 2;
      const B = 4 * r() - 2;
      const field = fieldWithPeriods(A, B, tau)!;
      const [a, b] = flatPeriods(field, tau);
      expect(a).toBeCloseTo(A, 10);
      expect(b).toBeCloseTo(B, 10);
      const turned = flatPeriods(quarterTurn(field), tau);
      const predicted = applyMatrix(flatStar(tau)!, [A, B]);
      expect(turned[0]).toBeCloseTo(predicted[0], 9);
      expect(turned[1]).toBeCloseTo(predicted[1], 9);
      // Turning twice reverses the field.
      const twice = quarterTurn(quarterTurn(field));
      expect(twice.p).toBeCloseTo(-field.p, 12);
      expect(twice.q).toBeCloseTo(-field.q, 12);
    }
  });

  it('gives dz the periods 1 and τ, an eigenvector of the star with eigenvalue −i', () => {
    for (const tau of randomTaus(50)) {
      const [p1, p2] = holomorphicPeriods(tau);
      expect(p1.re).toBeCloseTo(1, 12);
      expect(p1.im).toBeCloseTo(0, 12);
      expect(p2.re).toBeCloseTo(tau.re, 12);
      expect(p2.im).toBeCloseTo(tau.im, 12);
      const J = flatStar(tau)!;
      const re = applyMatrix(J, [p1.re, p2.re]);
      const im = applyMatrix(J, [p1.im, p2.im]);
      // J (1, τ) = −i (1, τ): real part of the image is the imaginary part of the vector, and so on.
      expect(re[0]).toBeCloseTo(p1.im, 9);
      expect(re[1]).toBeCloseTo(p2.im, 9);
      expect(im[0]).toBeCloseTo(-p1.re, 9);
      expect(im[1]).toBeCloseTo(-p2.re, 9);
    }
  });

  it('refuses τ off the upper half-plane rather than returning NaN', () => {
    expect(flatStar(cx(0.3, 0))).toBeNull();
    expect(flatStar(cx(0.3, -1))).toBeNull();
    expect(flatStar(cx(NaN, 1))).toBeNull();
    expect(fieldWithPeriods(1, 1, cx(0, 0))).toBeNull();
    expect(torusModulus(1, 1)).toBeNull();
    expect(torusModulus(0.5, 1)).toBeNull();
    expect(torusModulus(1, 0)).toBeNull();
    expect(torusModulus(2, 1)).toBeCloseTo(Math.sqrt(3), 12);
  });
});

describe('eigenvalues of small matrices', () => {
  it('finds known eigenvalues, including repeated ±i', () => {
    const rot = [[0, -1, 0, 0], [1, 0, 0, 0], [0, 0, 0, -1], [0, 0, 1, 0]];
    const e = eigenvalues(rot);
    expect(e.filter((z) => Math.abs(z.im - 1) < 1e-6 && Math.abs(z.re) < 1e-6)).toHaveLength(2);
    expect(e.filter((z) => Math.abs(z.im + 1) < 1e-6 && Math.abs(z.re) < 1e-6)).toHaveLength(2);
    const tri = [[2, 1, 0], [0, -1, 3], [0, 0, 5]];
    const t = eigenvalues(tri).map((z) => z.re).sort((a, b) => a - b);
    expect(t[0]).toBeCloseTo(-1, 8);
    expect(t[1]).toBeCloseTo(2, 8);
    expect(t[2]).toBeCloseTo(5, 8);
    expect(eigenvalues([])).toEqual([]);
  });

  it('agrees with trace and determinant for random 2 × 2 matrices', () => {
    const r = seededRandom(8);
    for (let k = 0; k < 100; k++) {
      const A = [[r() * 4 - 2, r() * 4 - 2], [r() * 4 - 2, r() * 4 - 2]];
      const [a, b] = eigenvalues(A);
      expect(a.re + b.re).toBeCloseTo(A[0][0] + A[1][1], 8);
      expect(a.re * b.re - a.im * b.im).toBeCloseTo(A[0][0] * A[1][1] - A[0][1] * A[1][0], 8);
    }
  });
});

describe('the complex structure on a mesh', () => {
  const torus = preparedTorus(32, 16, 1.6, 0.6);
  const g2 = preparedGenus(2, 12);

  it('has g eigenvalues near +i and g near −i on the torus and on genus 2, and a raw J² near −1', () => {
    for (const [s, g] of [[torus, 1], [g2, 2]] as const) {
      expect(s.basis).toHaveLength(2 * g);
      const cs = complexStructure(s.mesh, s.stars, s.basis)!;
      expect(cs.plus).toBe(g);
      expect(cs.minus).toBe(g);
      for (const z of cs.eigenvalues) expect(Math.abs(Math.hypot(z.re, z.im) - 1)).toBeLessThan(0.02);
      expect(cs.rawSquareDiagonal).toBeGreaterThan(-1.25);
      expect(cs.rawSquareDiagonal).toBeLessThan(-0.95);
      expect(cs.squareError).toBeLessThan(0.02);
    }
  });

  it('gets J² much closer to −1 on the torus than the stars with the 5% floor do', () => {
    const mesh = torusMesh(48, 24);
    const looseStars = hodgeStars(mesh);
    const loose = complexStructure(mesh, looseStars, harmonicBasis(mesh, looseStars))!;
    const s = preparedTorus(48, 24, 1.6, 0.6);
    const tight = complexStructure(s.mesh, s.stars, s.basis)!;
    expect(Math.abs(tight.rawSquareDiagonal + 1)).toBeLessThan(0.01);
    expect(Math.abs(loose.rawSquareDiagonal + 1)).toBeGreaterThan(0.05);
    expect(Math.min(...cotanStars(mesh).star1)).toBeGreaterThan(0);
  });

  it('turns every arrow of a harmonic form by a right angle, anticlockwise, keeping its length', () => {
    for (const s of [torus, g2]) {
      const cs = complexStructure(s.mesh, s.stars, s.basis)!;
      const r = seededRandom(4);
      for (let k = 0; k < 3; k++) {
        const c = s.basis.map(() => 2 * r() - 1);
        const h = combine(s.basis, c, s.mesh.edgeCount);
        const sh = combine(s.basis, applyMatrix(cs.J, c), s.mesh.edgeCount);
        const p = perpendicularity(s.mesh, h, sh)!;
        expect(p.meanAbsCos).toBeLessThan(0.1);
        expect(Math.abs(p.lengthRatio - 1)).toBeLessThan(0.05);
        expect(p.turn).toBeGreaterThan(0.98);
      }
    }
  });

  it('finds the harmonic form dual to each loop', () => {
    for (const s of [torus, g2]) {
      for (let k = 0; k < s.loops.length; k++) {
        const c = dualCoefficients(s.basis, s.loops, k)!;
        const h = combine(s.basis, c, s.mesh.edgeCount);
        s.loops.forEach((loop, i) => expect(integrate(h, loop)).toBeCloseTo(i === k ? 1 : 0, 9));
      }
    }
    expect(dualCoefficients([], [], 0)).toBeNull();
    expect(dualCoefficients(torus.basis, torus.loops, 5)).toBeNull();
  });

  it('returns null for perpendicularity of a zero form, and empty results with no holes', () => {
    const z = new Float64Array(torus.mesh.edgeCount);
    expect(perpendicularity(torus.mesh, z, z)).toBeNull();
    const cs = complexStructure(torus.mesh, torus.stars, [])!;
    expect(cs.eigenvalues).toEqual([]);
    expect(periodMatrix([], [], [])).toBeNull();
  });
});

describe('the period matrix', () => {
  it('matches τ = i√(R² − r²)/r on tori of revolution, within 5% and closer on a finer mesh', () => {
    for (const [R, r] of [[1.6, 0.6], [3, 0.6], [1.3, 1]]) {
      const exact = torusModulus(R, r)!;
      const errors = [[32, 16], [64, 32]].map(([n, m]) => {
        const s = preparedTorus(n, m, R, r);
        const cs = complexStructure(s.mesh, s.stars, s.basis)!;
        const pm = periodMatrix(s.basis, cs.J, s.loops)!;
        expect(pm.normalisationError).toBeLessThan(1e-9);
        const tau = pm.omega[0][0];
        expect(Math.abs(tau.re)).toBeLessThan(1e-6);
        return Math.abs(tau.im / exact - 1);
      });
      expect(errors[0]).toBeLessThan(0.05);
      expect(errors[1]).toBeLessThan(errors[0]);
    }
  });

  it('is symmetric with positive-definite imaginary part on genus 2, and normalised on the a-loops', () => {
    const s = preparedGenus(2, 12);
    const cs = complexStructure(s.mesh, s.stars, s.basis)!;
    const pm = periodMatrix(s.basis, cs.J, s.loops)!;
    expect(pm.g).toBe(2);
    expect(pm.normalisationError).toBeLessThan(1e-9);
    expect(pm.symmetryError).toBeLessThan(0.05 * pm.size);
    expect(pm.imaginaryEigenvalues).toHaveLength(2);
    for (const y of pm.imaginaryEigenvalues) expect(y).toBeGreaterThan(0);
  });

  it('uses matrix products that are associative to rounding', () => {
    const r = seededRandom(2);
    const M = () => [[r(), r()], [r(), r()]];
    const [A, B, C] = [M(), M(), M()];
    const left = matMul(matMul(A, B), C);
    const right = matMul(A, matMul(B, C));
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) expect(left[i][j]).toBeCloseTo(right[i][j], 12);
  });
});
