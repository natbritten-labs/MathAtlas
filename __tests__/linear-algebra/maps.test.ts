import { describe, expect, it } from 'vitest';
import { seededRng } from '@/lib/crypto/random';
import { approxEqual, det, identity, matMul, matVec, norm, vApproxEqual, type Matrix } from '@/lib/linear-algebra/dense';
import {
  PLANE_MAPS,
  checkLinearity,
  combineColumns,
  ease,
  interpolateFromIdentity,
  matrixFromImages,
  passesOnSamples,
  projection2,
  projectionOntoPlane,
  reflection2,
  reflectionInPlane,
  rotation2,
  rotationAxis,
  rotationZ,
  scaling2,
  scaling3,
  shear2,
  shear3,
  squashTowardsPlane,
  zeroMap,
} from '@/lib/linear-algebra/maps';

const rng = seededRng(42);
const r = (s = 4) => (rng() - 0.5) * 2 * s;
const square = (a: Matrix) => matMul(a, a) as Matrix;

describe('named 2 × 2 maps', () => {
  it('rotations keep lengths, have determinant 1 and compose by adding angles', () => {
    for (let i = 0; i < 50; i++) {
      const theta = r(7);
      const R = rotation2(theta);
      const x = [r(), r()];
      expect(norm(matVec(R, x)!)).toBeCloseTo(norm(x), 12);
      expect(det(R)).toBeCloseTo(1, 12);
      const phi = r(7);
      expect(approxEqual(matMul(R, rotation2(phi))!, rotation2(theta + phi), 1e-12)).toBe(true);
    }
    expect(approxEqual(rotation2(Math.PI / 2), [[0, -1], [1, 0]], 1e-15)).toBe(true);
  });

  it('a reflection squared is the identity, has determinant −1 and fixes its line', () => {
    for (let i = 0; i < 50; i++) {
      const phi = r(4);
      const F = reflection2(phi);
      expect(approxEqual(square(F), identity(2), 1e-12)).toBe(true);
      expect(det(F)).toBeCloseTo(-1, 12);
      const onLine = [Math.cos(phi), Math.sin(phi)];
      expect(vApproxEqual(matVec(F, onLine)!, onLine, 1e-12)).toBe(true);
      const across = [-Math.sin(phi), Math.cos(phi)];
      expect(vApproxEqual(matVec(F, across)!, [-across[0], -across[1]], 1e-12)).toBe(true);
    }
  });

  it('a projection squared is itself, kills the perpendicular direction and has determinant 0', () => {
    for (let i = 0; i < 50; i++) {
      const phi = r(4);
      const P = projection2(phi);
      expect(approxEqual(square(P), P, 1e-12)).toBe(true);
      expect(det(P)).toBeCloseTo(0, 12);
      expect(norm(matVec(P, [-Math.sin(phi), Math.cos(phi)])!)).toBeLessThan(1e-12);
    }
  });

  it('shear, scaling and the zero map have the expected matrices', () => {
    expect(shear2(1.5)).toEqual([[1, 1.5], [0, 1]]);
    expect(scaling2(2, -3)).toEqual([[2, 0], [0, -3]]);
    expect(det(shear2(7))).toBeCloseTo(1, 12);
    expect(zeroMap(3)).toEqual([[0, 0, 0], [0, 0, 0], [0, 0, 0]]);
  });

  it('the columns of each matrix are the images of e₁ and e₂', () => {
    for (const m of [rotation2(0.7), reflection2(1.1), projection2(-0.4), shear2(-1.3), scaling2(0.5, 2)]) {
      expect(matVec(m, [1, 0])).toEqual([m[0][0], m[1][0]]);
      expect(matVec(m, [0, 1])).toEqual([m[0][1], m[1][1]]);
    }
  });
});

describe('named 3 × 3 maps', () => {
  it('rotation about an axis keeps lengths, has determinant 1 and fixes the axis', () => {
    for (let i = 0; i < 50; i++) {
      const axis = [r(), r(), r()];
      const theta = r(7);
      const R = rotationAxis(axis, theta)!;
      expect(det(R)).toBeCloseTo(1, 10);
      expect(vApproxEqual(matVec(R, axis)!, axis, 1e-10)).toBe(true);
      const x = [r(), r(), r()];
      expect(norm(matVec(R, x)!)).toBeCloseTo(norm(x), 10);
      // Rᵀ R = I
      const Rt = R[0].map((_, j) => R.map((row) => row[j]));
      expect(approxEqual(matMul(Rt, R)!, identity(3), 1e-10)).toBe(true);
    }
  });

  it('rotation about the z-axis agrees with Rodrigues’ formula and with the 2 × 2 rotation', () => {
    for (const theta of [0, 0.3, -2, Math.PI]) {
      expect(approxEqual(rotationAxis([0, 0, 5], theta)!, rotationZ(theta), 1e-12)).toBe(true);
      const R2 = rotation2(theta);
      expect(rotationZ(theta)[0].slice(0, 2)).toEqual(R2[0]);
    }
    // a quarter turn about (1, 1, 1) by a third of a turn cycles the axes: e₁ → e₂ → e₃
    const cycle = rotationAxis([1, 1, 1], (2 * Math.PI) / 3)!;
    expect(vApproxEqual(matVec(cycle, [1, 0, 0])!, [0, 1, 0], 1e-12)).toBe(true);
  });

  it('projection onto a plane is idempotent with rank 2; reflection in it squares to I', () => {
    for (let i = 0; i < 50; i++) {
      const n = [r(), r(), r()];
      const P = projectionOntoPlane(n)!;
      const F = reflectionInPlane(n)!;
      expect(approxEqual(square(P), P, 1e-10)).toBe(true);
      expect(det(P)).toBeCloseTo(0, 10);
      expect(norm(matVec(P, n)!)).toBeLessThan(1e-10);
      expect(approxEqual(square(F), identity(3), 1e-10)).toBe(true);
      expect(det(F)).toBeCloseTo(-1, 10);
    }
  });

  it('squashing towards a plane runs from the identity through the projection to the reflection', () => {
    for (let i = 0; i < 30; i++) {
      const n = [r(), r(), r()];
      expect(approxEqual(squashTowardsPlane(n, 0)!, identity(3), 1e-12)).toBe(true);
      expect(approxEqual(squashTowardsPlane(n, 1)!, projectionOntoPlane(n)!, 1e-12)).toBe(true);
      expect(approxEqual(squashTowardsPlane(n, 2)!, reflectionInPlane(n)!, 1e-12)).toBe(true);
      const t = rng();
      // n is scaled by 1 − t, so the volume factor is 1 − t
      expect(det(squashTowardsPlane(n, t)!)).toBeCloseTo(1 - t, 10);
    }
    expect(squashTowardsPlane([0, 0, 0], 0.5)).toBeNull();
    expect(squashTowardsPlane([1, 1, 1], NaN)).toBeNull();
  });

  it('degenerate axes and normals return null rather than NaN', () => {
    expect(rotationAxis([0, 0, 0], 1)).toBeNull();
    expect(projectionOntoPlane([0, 0, 0])).toBeNull();
    expect(reflectionInPlane([0, 0, 0])).toBeNull();
    expect(rotationAxis([NaN, 0, 1], 1)).toBeNull();
  });

  it('scaling and shear in space', () => {
    expect(det(scaling3(2, 3, 4))).toBeCloseTo(24, 12);
    expect(matVec(shear3(0.5), [1, 2, 4])).toEqual([3, 2, 4]);
    expect(det(shear3(9))).toBeCloseTo(1, 12);
  });
});

describe('interpolation from the identity', () => {
  it('starts at I, ends at A and moves entries in a straight line', () => {
    const A = [[2, -1, 0.5], [0, 3, 1], [4, 0, -2]];
    expect(interpolateFromIdentity(A, 0)).toEqual(identity(3));
    expect(interpolateFromIdentity(A, 1)).toEqual(A);
    const half = interpolateFromIdentity(A, 0.5);
    expect(half[0][0]).toBeCloseTo(1.5, 12);
    expect(half[0][1]).toBeCloseTo(-0.5, 12);
    expect(interpolateFromIdentity(A, 7)).toEqual(A);
    expect(interpolateFromIdentity(A, NaN)).toEqual(A);
  });

  it('is not a rotation path: halfway to a half turn is the zero matrix', () => {
    const half = interpolateFromIdentity(rotation2(Math.PI), 0.5);
    expect(approxEqual(half, zeroMap(2), 1e-12)).toBe(true);
    const quarter = interpolateFromIdentity(rotation2(Math.PI / 2), 0.5);
    expect(det(quarter)).toBeCloseTo(0.5, 12); // lengths shrink by 1/√2 midway
  });

  it('easing runs from 0 to 1 monotonically', () => {
    expect(ease(0)).toBe(0);
    expect(ease(1)).toBe(1);
    expect(ease(-3)).toBe(0);
    expect(ease(0.5)).toBeCloseTo(0.5, 12);
    let last = 0;
    for (let t = 0; t <= 1; t += 0.01) {
      expect(ease(t)).toBeGreaterThanOrEqual(last);
      last = ease(t);
    }
  });
});

describe('which maps are linear', () => {
  it('every gallery map labelled linear agrees with its matrix and passes the sampled test', () => {
    for (const m of PLANE_MAPS.filter((p) => p.linear)) {
      for (const k of [m.param.min, m.param.initial, m.param.max]) {
        const t = (p: [number, number]) => m.apply(p, k);
        expect(passesOnSamples(t)).toBe(true);
        const A = m.matrix!(k);
        expect(approxEqual(matrixFromImages(t), A, 1e-12)).toBe(true);
        for (let i = 0; i < 10; i++) {
          const x: [number, number] = [r(), r()];
          expect(vApproxEqual(t(x), matVec(A, x)!, 1e-12)).toBe(true);
        }
      }
    }
  });

  it('every non-linear gallery map fails, except at its identity setting', () => {
    for (const m of PLANE_MAPS.filter((p) => !p.linear)) {
      for (const k of [m.param.min, m.param.initial, m.param.max]) {
        expect(passesOnSamples((p) => m.apply(p, k))).toBe(false);
      }
      expect(passesOnSamples((p) => m.apply(p, m.identityAt!))).toBe(true);
    }
  });

  it('a translation moves the origin and fails both rules by exactly the shift', () => {
    const t = (p: [number, number]): [number, number] => [p[0] + 3, p[1] + 4];
    const c = checkLinearity(t, [1, 2], [-5, 0.5]);
    expect(c.fixesOrigin).toBe(false);
    expect(c.originShift).toBeCloseTo(5, 12);
    expect(c.additiveGap).toBeCloseTo(5, 12);
    expect(c.homogeneousGap).toBeCloseTo(5, 12);
  });

  it('the bend keeps the origin and fails additivity by 2k·u₁v₁', () => {
    const bend = PLANE_MAPS.find((m) => m.id === 'bend')!;
    const k = 0.3;
    const c = checkLinearity((p) => bend.apply(p, k), [2, 1], [1.5, -1]);
    expect(c.fixesOrigin).toBe(true);
    expect(c.additiveGap).toBeCloseTo(2 * k * 2 * 1.5, 12);
    expect(c.homogeneousGap).toBeCloseTo(k * 2 * 4, 12); // k(2u₁)² − 2k u₁² = 2k u₁²
  });

  it('the swirl keeps lengths and the origin yet is not linear', () => {
    const swirl = PLANE_MAPS.find((m) => m.id === 'swirl')!;
    const x: [number, number] = [1.2, -0.7];
    expect(Math.hypot(...swirl.apply(x, 15))).toBeCloseTo(Math.hypot(...x), 12);
    const c = checkLinearity((p) => swirl.apply(p, 15), [1, 0], [0, 1]);
    expect(c.fixesOrigin).toBe(true);
    expect(c.homogeneous).toBe(false);
  });

  it('zero vectors pass for maps that fix the origin (not a translation), and huge inputs give no NaN', () => {
    for (const m of PLANE_MAPS) {
      const c = checkLinearity((p) => m.apply(p, m.param.initial), [0, 0], [0, 0]);
      expect(c.additive).toBe(m.id !== 'translation');
      const big = checkLinearity((p) => m.apply(p, m.param.max), [1e6, -1e6], [3e5, 2e5]);
      expect(Number.isFinite(big.additiveGap)).toBe(true);
      expect(Number.isFinite(big.homogeneousGap)).toBe(true);
    }
  });
});

describe('combining columns', () => {
  it('A x equals x₁ (column 1) + x₂ (column 2) + … for random matrices', () => {
    for (let i = 0; i < 50; i++) {
      const n = 2 + (i % 2);
      const A = Array.from({ length: n }, () => Array.from({ length: n }, () => r()));
      const x = Array.from({ length: n }, () => r());
      const out = combineColumns(A, x)!;
      const summed = out.terms.reduce((acc, t) => acc.map((a, k) => a + t[k]));
      expect(vApproxEqual(summed, out.result, 1e-12)).toBe(true);
      expect(vApproxEqual(out.result, matVec(A, x)!, 0)).toBe(true);
    }
    expect(combineColumns([[1, 2]], [1, 2, 3])).toBeNull();
  });
});
