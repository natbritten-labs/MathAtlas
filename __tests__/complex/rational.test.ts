import { describe, it, expect } from 'vitest';
import {
  circlePath,
  contourIntegral,
  evaluateRational,
  imageWinding,
  pathWindingNumber,
  residueAt,
  type RationalFunction,
} from '@/lib/complex/rational';

const ONE = { re: 1, im: 0 };
const fn = (
  zeros: [number, number, number][],
  poles: [number, number, number][],
  gain = ONE,
): RationalFunction => ({
  gain,
  zeros: zeros.map(([re, im, order]) => ({ re, im, order })),
  poles: poles.map(([re, im, order]) => ({ re, im, order })),
});

const unitCircle = circlePath({ re: 0, im: 0 }, 1, 256);
const closeTo = (actual: { re: number; im: number } | null, re: number, im: number, digits = 9) => {
  expect(actual).not.toBeNull();
  expect(actual!.re).toBeCloseTo(re, digits);
  expect(actual!.im).toBeCloseTo(im, digits);
};

describe('evaluateRational', () => {
  it('matches direct evaluation of (z² − 1)/z', () => {
    const f = fn([[1, 0, 1], [-1, 0, 1]], [[0, 0, 1]]);
    const z = { re: 0.7, im: -1.3 };
    // (z² − 1)/z computed by hand
    const z2 = { re: z.re * z.re - z.im * z.im - 1, im: 2 * z.re * z.im };
    const d = z.re * z.re + z.im * z.im;
    const expected = { re: (z2.re * z.re + z2.im * z.im) / d, im: (z2.im * z.re - z2.re * z.im) / d };
    closeTo(evaluateRational(f, z), expected.re, expected.im, 12);
  });

  it('returns 0 at a zero and ∞ at a pole', () => {
    const f = fn([[1, 0, 2]], [[0, 0, 1]]);
    expect(evaluateRational(f, { re: 1, im: 0 })).toEqual({ re: 0, im: 0 });
    expect(evaluateRational(f, { re: 0, im: 0 }).re).toBe(Infinity);
  });
});

describe('contourIntegral', () => {
  it('integrates 1/z around the unit circle to 2πi', () => {
    closeTo(contourIntegral(fn([], [[0, 0, 1]]), unitCircle), 0, 2 * Math.PI);
  });

  it('gives 0 for an entire function and for poles outside the curve', () => {
    closeTo(contourIntegral(fn([[0.3, 0.1, 3]], []), unitCircle), 0, 0);
    closeTo(contourIntegral(fn([], [[2, 0, 1]]), unitCircle), 0, 0);
  });

  it('gives 0 for 1/z² (a double pole with zero residue)', () => {
    closeTo(contourIntegral(fn([], [[0, 0, 2]]), unitCircle), 0, 0);
  });

  it('flips sign on a clockwise curve', () => {
    closeTo(contourIntegral(fn([], [[0, 0, 1]]), [...unitCircle].reverse()), 0, -2 * Math.PI);
  });

  it('stays accurate when a pole sits just inside the curve', () => {
    const f = fn([], [[0.999, 0, 1]]);
    closeTo(contourIntegral(f, unitCircle), 0, 2 * Math.PI, 7);
  });

  it('returns null when the curve passes through a pole', () => {
    expect(contourIntegral(fn([], [[1, 0, 1]]), unitCircle)).toBeNull();
  });

  it('agrees with 2πi times the residue sum for a mixed rational function', () => {
    const f = fn([[0.2, 0.4, 1]], [[0.3, -0.2, 2], [-0.4, 0.1, 1], [3, 0, 1]], { re: 0.5, im: -1 });
    const inside = [residueAt(f, { re: 0.3, im: -0.2 }), residueAt(f, { re: -0.4, im: 0.1 })];
    const sum = inside.reduce((s, r) => ({ re: s.re + r.re, im: s.im + r.im }), { re: 0, im: 0 });
    closeTo(contourIntegral(f, unitCircle), -2 * Math.PI * sum.im, 2 * Math.PI * sum.re, 8);
  });
});

describe('residueAt', () => {
  it('finds residue 1 for z²/(z − 1) at z = 1', () => {
    closeTo(residueAt(fn([[0, 0, 2]], [[1, 0, 1]]), { re: 1, im: 0 }), 1, 0, 12);
  });

  it('finds ∓i/2 for 1/(z² + 1) at ±i', () => {
    const f = fn([], [[0, 1, 1], [0, -1, 1]]);
    closeTo(residueAt(f, { re: 0, im: 1 }), 0, -0.5, 12);
    closeTo(residueAt(f, { re: 0, im: -1 }), 0, 0.5, 12);
  });

  it('handles higher-order poles', () => {
    // 1/(z²(z − 1)): Res at 0 is d/dz[1/(z − 1)] at 0 = −1; Res at 1 is 1.
    const f = fn([], [[0, 0, 2], [1, 0, 1]]);
    closeTo(residueAt(f, { re: 0, im: 0 }), -1, 0, 12);
    closeTo(residueAt(f, { re: 1, im: 0 }), 1, 0, 12);
    // z³/(z − 1)²: Res at 1 = d/dz z³ at 1 = 3
    closeTo(residueAt(fn([[0, 0, 3]], [[1, 0, 2]]), { re: 1, im: 0 }), 3, 0, 12);
    // 1/(z − i)³ has residue 0
    closeTo(residueAt(fn([], [[0, 1, 3]]), { re: 0, im: 1 }), 0, 0, 12);
  });

  it('treats a zero sitting on a pole as cancelling it', () => {
    // z/z² = 1/z: residue 1 at 0
    closeTo(residueAt(fn([[0, 0, 1]], [[0, 0, 2]]), { re: 0, im: 0 }), 1, 0, 12);
  });
});

describe('pathWindingNumber', () => {
  it('is 1 inside a counterclockwise circle, 0 outside, −1 if reversed', () => {
    expect(pathWindingNumber(unitCircle, { re: 0.2, im: 0.3 })).toBe(1);
    expect(pathWindingNumber(unitCircle, { re: 1.5, im: 0 })).toBe(0);
    expect(pathWindingNumber([...unitCircle].reverse(), { re: 0, im: 0 })).toBe(-1);
  });

  it('is null for a point on the curve', () => {
    expect(pathWindingNumber(unitCircle, unitCircle[17])).toBeNull();
  });

  it('counts each lobe of a figure eight with opposite signs', () => {
    const eight = Array.from({ length: 400 }, (_, k) => {
      const t = (2 * Math.PI * k) / 400;
      return { re: Math.sin(t), im: Math.sin(t) * Math.cos(t) };
    });
    const left = pathWindingNumber(eight, { re: -0.6, im: 0 });
    const right = pathWindingNumber(eight, { re: 0.6, im: 0 });
    expect(Math.abs(left!)).toBe(1);
    expect(right).toBe(-left!);
  });
});

describe('imageWinding (argument principle)', () => {
  it('f = z³ winds 3 times around 0 on the unit circle', () => {
    expect(imageWinding(fn([[0, 0, 3]], []), unitCircle).winding).toBeCloseTo(3, 9);
  });

  it('(z² − 1)/z on |z| = 2 winds Z − P = 2 − 1 = 1 time', () => {
    const f = fn([[1, 0, 1], [-1, 0, 1]], [[0, 0, 1]]);
    expect(imageWinding(f, circlePath({ re: 0, im: 0 }, 2)).winding).toBeCloseTo(1, 9);
  });

  it('1/z² winds −2 times', () => {
    expect(imageWinding(fn([], [[0, 0, 2]]), unitCircle).winding).toBeCloseTo(-2, 9);
  });

  it('is not fooled by zeros just off a coarse curve', () => {
    // A square with only four vertices; zeros 1e-6 inside and outside an edge.
    const square = [
      { re: -1, im: -1 },
      { re: 1, im: -1 },
      { re: 1, im: 1 },
      { re: -1, im: 1 },
    ];
    const f = fn([[0.3, -1 + 1e-6, 1], [-0.2, -1 - 1e-6, 2]], [[0, 0.5, 1]]);
    expect(imageWinding(f, square).winding).toBeCloseTo(0, 6);
  });

  it('agrees with the count of zeros minus poles from positions', () => {
    const f = fn([[0.2, 0.1, 2], [1.4, 0, 1], [-0.5, -0.5, 1]], [[0.6, 0.6, 1], [-2, 0, 3]]);
    const curve = circlePath({ re: 0.1, im: 0.1 }, 1.1, 64);
    let expected = 0;
    for (const z of f.zeros) expected += z.order * (pathWindingNumber(curve, z) ?? NaN);
    for (const p of f.poles) expected -= p.order * (pathWindingNumber(curve, p) ?? NaN);
    expect(expected).toBe(2 + 1 - 1);
    expect(imageWinding(f, curve).winding).toBeCloseTo(expected, 9);
  });

  it('returns null when the curve runs through a zero', () => {
    expect(imageWinding(fn([[1, 0, 1]], []), unitCircle).winding).toBeNull();
  });
});
