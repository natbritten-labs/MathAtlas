import { describe, expect, it } from 'vitest';
import { seededRng } from '@/lib/crypto/random';
import { det, matVec, trace, type Matrix, type Vec } from '@/lib/linear-algebra/dense';
import {
  canonicalDirection,
  charPoly2,
  eigen2,
  eigenLines,
  lineAngle,
  orbit,
  orbitType,
  rotationScaling,
  shift,
  turnAngle,
  withEigen,
} from '@/lib/linear-algebra/eigen-explore';

const rand = (rng: () => number, n: number, spread = 6): Matrix =>
  Array.from({ length: n }, () => Array.from({ length: n }, () => (rng() - 0.5) * spread));
const close = (a: number, b: number, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));

/** ‖Av − λv‖ relative to the size of A. */
function residual(a: Matrix, v: Vec, lambda: number): number {
  const av = matVec(a, v)!;
  const s = Math.max(1, ...a.flat().map(Math.abs));
  return Math.hypot(...av.map((x, i) => x - lambda * v[i])) / s;
}

describe('eigen2', () => {
  it('satisfies Av = λv with unit eigenvectors for random 2 × 2 matrices with real eigenvalues', () => {
    const rng = seededRng(7);
    let checked = 0;
    for (let t = 0; t < 2000; t++) {
      const a = rand(rng, 2);
      const e = eigen2(a);
      if (e.kind !== 'distinct') continue;
      checked++;
      expect(e.values[0].re).toBeGreaterThan(e.values[1].re);
      e.vectors.forEach((v, i) => {
        expect(Math.hypot(v[0], v[1])).toBeCloseTo(1, 12);
        expect(residual(a, v, e.values[i].re)).toBeLessThan(1e-9);
        expect(v[0] > 0 || (v[0] === 0 && v[1] > 0)).toBe(true);
      });
    }
    expect(checked).toBeGreaterThan(500);
  });

  it('has λ₁ + λ₂ = trace and λ₁λ₂ = det, real or complex', () => {
    const rng = seededRng(11);
    for (let t = 0; t < 2000; t++) {
      const a = rand(rng, 2);
      const e = eigen2(a);
      const [l1, l2] = e.values;
      expect(close(l1.re + l2.re, trace(a), 1e-9)).toBe(true);
      expect(close(l1.im + l2.im, 0)).toBe(true);
      // (a + bi)(c + di) = (ac − bd) + (ad + bc)i
      expect(close(l1.re * l2.re - l1.im * l2.im, det(a), 1e-8)).toBe(true);
      expect(close(l1.re * l2.im + l1.im * l2.re, 0, 1e-8)).toBe(true);
      expect(close(e.discriminant, trace(a) ** 2 - 4 * det(a), 1e-8)).toBe(true);
    }
  });

  it('agrees with the general eigenvalue routine', () => {
    const rng = seededRng(3);
    for (let t = 0; t < 300; t++) {
      const a = rand(rng, 2);
      const e = eigen2(a);
      const lines = eigenLines(a);
      if (e.kind === 'distinct') {
        expect(lines).toHaveLength(2);
        expect(lines[0].value.re).toBeCloseTo(e.values[0].re, 8);
        expect(lines[1].value.re).toBeCloseTo(e.values[1].re, 8);
      } else if (e.kind === 'complex') {
        expect(lines[0].value.re).toBeCloseTo(e.values[0].re, 8);
        expect(Math.abs(lines[0].value.im)).toBeCloseTo(e.values[0].im, 8);
      }
    }
  });

  it('finds the shear has λ = 1 with a single eigenvector line', () => {
    const e = eigen2([
      [1, 1],
      [0, 1],
    ]);
    expect(e.kind).toBe('repeated-defective');
    expect(e.values[0]).toEqual({ re: 1, im: 0 });
    expect(e.vectors).toEqual([[1, 0]]);
    expect(e.discriminant).toBe(0);
  });

  it('finds every direction is an eigenvector of a multiple of I, including the zero matrix', () => {
    for (const k of [0, 1.1, -2.5, 3]) {
      const e = eigen2([
        [k, 0],
        [0, k],
      ]);
      expect(e.kind).toBe('repeated-full');
      expect(e.values[0].re).toBe(k);
      expect(e.vectors).toHaveLength(2);
    }
  });

  it('recognises a repeated eigenvalue despite decimal rounding', () => {
    // λ = 1.1 twice; 1.1² is not exact in binary.
    const e = eigen2([
      [1.1, 0.3],
      [0, 1.1],
    ]);
    expect(e.kind).toBe('repeated-defective');
    expect(e.values[0].re).toBeCloseTo(1.1, 12);
  });

  it('gives rotation by θ the eigenvalues cos θ ± i sin θ', () => {
    for (const theta of [0.3, 1, Math.PI / 2, 2.5, 3]) {
      const e = eigen2(rotationScaling(1, theta));
      expect(e.kind).toBe('complex');
      expect(e.values[0].re).toBeCloseTo(Math.cos(theta), 12);
      expect(e.values[0].im).toBeCloseTo(Math.sin(theta), 12);
      expect(e.values[1].im).toBeCloseTo(-Math.sin(theta), 12);
      expect(e.vectors).toHaveLength(0);
    }
  });

  it('gives a symmetric 2 × 2 matrix real eigenvalues and perpendicular eigenvectors', () => {
    const rng = seededRng(19);
    for (let t = 0; t < 2000; t++) {
      const [x, y, z] = [rng() * 6 - 3, rng() * 6 - 3, rng() * 6 - 3];
      const e = eigen2([
        [x, y],
        [y, z],
      ]);
      expect(e.kind).not.toBe('complex');
      expect(e.discriminant).toBeGreaterThanOrEqual(0);
      if (e.kind === 'distinct') expect(Math.abs(e.vectors[0][0] * e.vectors[1][0] + e.vectors[0][1] * e.vectors[1][1])).toBeLessThan(1e-9);
    }
  });

  it('gets the presets right', () => {
    const stretch = eigen2([
      [1.5, 1],
      [0.5, 1],
    ]);
    expect(stretch.values.map((v) => v.re)).toEqual([2, 0.5]);
    expect(stretch.vectors[0][0] / stretch.vectors[0][1]).toBeCloseTo(2, 12);
    const reflect = eigen2([
      [0.6, 0.8],
      [0.8, -0.6],
    ]);
    expect(reflect.values[0].re).toBeCloseTo(1, 12);
    expect(reflect.values[1].re).toBeCloseTo(-1, 12);
    const project = eigen2([
      [0.8, 0.4],
      [0.4, 0.2],
    ]);
    expect(project.values[0].re).toBeCloseTo(1, 12);
    expect(project.values[1].re).toBe(0);
  });

  it('copes with huge and tiny entries without NaN', () => {
    for (const s of [1e-12, 1e-6, 1e6, 1e12]) {
      const a = [
        [1.5 * s, s],
        [0.5 * s, s],
      ];
      const e = eigen2(a);
      expect(e.kind).toBe('distinct');
      expect(e.values[0].re / s).toBeCloseTo(2, 6);
      e.vectors.forEach((v, i) => expect(residual(a, v, e.values[i].re) / Math.max(s, 1e-300)).toBeLessThan(1e-6));
    }
  });
});

describe('characteristic polynomial and A − λI', () => {
  it('vanishes at the eigenvalues, where A − λI is singular', () => {
    const rng = seededRng(5);
    for (let t = 0; t < 500; t++) {
      const a = rand(rng, 2);
      const e = eigen2(a);
      expect(close(charPoly2(a, 0), det(a))).toBe(true);
      if (e.kind === 'complex') continue;
      for (const v of e.values) {
        expect(Math.abs(charPoly2(a, v.re))).toBeLessThan(1e-8);
        expect(Math.abs(det(shift(a, v.re)))).toBeLessThan(1e-8);
      }
    }
  });
});

describe('turnAngle', () => {
  it('is zero on the eigenvectors and nowhere else for distinct eigenvalues', () => {
    const a = [
      [1.5, 1],
      [0.5, 1],
    ];
    const e = eigen2(a);
    for (const v of e.vectors) expect(turnAngle(a, lineAngle(v))).toBeCloseTo(0, 12);
    // Away from them it is not zero.
    let zeros = 0;
    const n = 3600;
    let prev = turnAngle(a, 0)!;
    for (let i = 1; i <= n; i++) {
      const t = turnAngle(a, (Math.PI * i) / n)!;
      if (t === 0 || (t * prev < 0 && Math.abs(t - prev) < 1)) zeros++;
      prev = t;
    }
    expect(zeros).toBe(2);
  });

  it('counts a negative eigenvalue as no turn, and returns null on the null space', () => {
    const reflect = [
      [0.6, 0.8],
      [0.8, -0.6],
    ];
    const e = eigen2(reflect);
    expect(turnAngle(reflect, lineAngle(e.vectors[1]))).toBeCloseTo(0, 12);
    const project = [
      [0.8, 0.4],
      [0.4, 0.2],
    ];
    expect(turnAngle(project, lineAngle([-1, 2]))).toBeNull();
  });

  it('is constant and never zero for a rotation', () => {
    for (const theta of [0.5, Math.PI / 2]) {
      const a = rotationScaling(1, theta);
      for (let i = 0; i < 100; i++) {
        const t = turnAngle(a, (i / 100) * 2 * Math.PI)!;
        expect(t).toBeCloseTo(theta, 9);
      }
    }
  });
});

describe('eigenLines for 3 × 3', () => {
  it('satisfies Av = λv for every real eigenvalue of random 3 × 3 matrices', () => {
    const rng = seededRng(23);
    for (let t = 0; t < 300; t++) {
      const a = rand(rng, 3);
      const lines = eigenLines(a);
      const real = lines.filter((l) => l.value.im === 0);
      const complex = lines.filter((l) => l.value.im !== 0);
      // A real 3 × 3 matrix has 1 or 3 real eigenvalues; complex ones come in pairs.
      expect(real.length === 1 || real.length === 3).toBe(true);
      expect(complex.length % 2).toBe(0);
      for (const l of real) {
        expect(l.vectors.length).toBeGreaterThanOrEqual(1);
        for (const v of l.vectors) expect(residual(a, v, l.value.re)).toBeLessThan(1e-6);
      }
      const sum = lines.reduce((s, l) => s + l.value.re, 0);
      if (lines.length === 3) expect(close(sum, trace(a), 1e-7)).toBe(true);
    }
  });

  it('finds a plane of eigenvectors for a repeated eigenvalue with a full eigenspace', () => {
    const lines = eigenLines([
      [2, 0, 0],
      [0, 2, 0],
      [0, 0, 5],
    ]);
    expect(lines).toHaveLength(2);
    expect(lines[0].value.re).toBeCloseTo(5, 9);
    expect(lines[1].value.re).toBeCloseTo(2, 6);
    expect(lines[1].vectors).toHaveLength(2);
  });

  it('merges a triple root, which the polynomial solver returns as three nearby values', () => {
    const a = [
      [1, 1, 0],
      [0, 1, 0],
      [0, 0, 1],
    ];
    const lines = eigenLines(a);
    expect(lines).toHaveLength(1);
    expect(lines[0].value.im).toBe(0);
    expect(lines[0].value.re).toBeCloseTo(1, 4);
    // λ = 1 three times, but only a plane of eigenvectors (e₁ and e₃): one short of a full set.
    expect(lines[0].vectors).toHaveLength(2);
    for (const v of lines[0].vectors) expect(residual(a, v, 1)).toBeLessThan(1e-5);
  });

  it('finds one line for a 3 × 3 rotation about an axis', () => {
    const c = Math.cos(0.7);
    const s = Math.sin(0.7);
    const lines = eigenLines([
      [c, -s, 0],
      [s, c, 0],
      [0, 0, 1],
    ]);
    const real = lines.filter((l) => l.value.im === 0);
    expect(real).toHaveLength(1);
    expect(real[0].value.re).toBeCloseTo(1, 9);
    expect(Math.abs(real[0].vectors[0][2])).toBeCloseTo(1, 9);
  });
});

describe('orbits', () => {
  it('iterates x ↦ Ax and stops once points leave the cap', () => {
    const a = [
      [2, 0],
      [0, 3],
    ];
    const pts = orbit(a, [1, 1], 5);
    expect(pts).toEqual([
      [1, 1],
      [2, 3],
      [4, 9],
      [8, 27],
      [16, 81],
      [32, 243],
    ]);
    expect(orbit(a, [1, 1], 100, 1000).length).toBeLessThan(10);
    expect(orbit(a, [0, 0], 4)).toHaveLength(5);
  });

  it('classifies sinks, sources, saddles, spirals and centres', () => {
    const u = [2, 1];
    const w = [-1, 1];
    expect(orbitType(withEigen(0.8, 0.5, u, w)!)).toBe('sink');
    expect(orbitType(withEigen(1.2, 1.05, u, w)!)).toBe('source');
    expect(orbitType(withEigen(1.2, 0.7, u, w)!)).toBe('saddle');
    expect(orbitType(withEigen(-0.9, 0.5, u, w)!)).toBe('sink');
    expect(orbitType(withEigen(1, 0.5, u, w)!)).toBe('neutral');
    expect(orbitType(rotationScaling(0.9, 0.4))).toBe('spiral-in');
    expect(orbitType(rotationScaling(1.1, 0.4))).toBe('spiral-out');
    expect(orbitType(rotationScaling(1, 0.4))).toBe('centre');
  });

  it('pulls orbits of a sink with a dominant direction onto that line', () => {
    const u = [2, 1];
    const a = withEigen(0.95, 0.5, u, [-1, 1])!;
    const pts = orbit(a, [0.3, 2], 60);
    const last = pts[pts.length - 1];
    const dir = canonicalDirection(last)!;
    const ud = canonicalDirection(u)!;
    expect(Math.abs(dir[0] * ud[1] - dir[1] * ud[0])).toBeLessThan(1e-6);
  });

  it('builds a matrix with the given eigenvalues and eigenvectors', () => {
    const rng = seededRng(29);
    for (let t = 0; t < 200; t++) {
      const u = [rng() - 0.5, rng() - 0.5];
      const w = [rng() - 0.5, rng() - 0.5];
      const l1 = rng() * 4 - 2;
      const l2 = rng() * 4 - 2;
      const a = withEigen(l1, l2, u, w);
      if (!a) continue;
      if (Math.abs(u[0] * w[1] - u[1] * w[0]) < 1e-3) continue;
      expect(residual(a, u, l1)).toBeLessThan(1e-8 * (1 + Math.hypot(...u)));
      expect(residual(a, w, l2)).toBeLessThan(1e-8 * (1 + Math.hypot(...w)));
    }
    expect(withEigen(1, 2, [1, 1], [2, 2])).toBeNull();
  });
});

describe('canonicalDirection', () => {
  it('normalises, fixes the sign, and returns null for zero', () => {
    expect(canonicalDirection([-3, -4])).toEqual([0.6, 0.8]);
    expect(canonicalDirection([0, -2])).toEqual([0, 1]);
    expect(canonicalDirection([0, 0])).toBeNull();
  });
});
