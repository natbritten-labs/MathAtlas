import { describe, expect, it } from 'vitest';
import {
  bezierPath,
  circlePath,
  lineIntegral,
  pathLength,
  reversePath,
  segmentPath,
  spiralPath,
  windingNumber,
  workProfile,
} from '@/lib/calculus/lineIntegrals';
import { compileField, curlAt, divergenceAt, streamline } from '@/lib/calculus/vectorFields';

const rotation = compileField('-y', 'x');
const vortex = compileField('-y/(x^2 + y^2)', 'x/(x^2 + y^2)');
const grad = compileField('2x y', 'x^2'); // ∇(x²y)

describe('line integrals', () => {
  it('rotation around the unit circle: ∮ F · dr = 2π (twice the enclosed area)', () => {
    expect(lineIntegral(rotation, circlePath([0, 0], 1))).toBeCloseTo(2 * Math.PI, 10);
    expect(lineIntegral(rotation, circlePath([1, 2], 0.5))).toBeCloseTo(2 * Math.PI * 0.25, 10);
  });

  it('the vortex: 2π around the origin, 0 around a circle that misses it', () => {
    expect(lineIntegral(vortex, circlePath([0, 0], 0.3))).toBeCloseTo(2 * Math.PI, 9);
    expect(lineIntegral(vortex, circlePath([0, 0], 2.5, 1, 2))).toBeCloseTo(4 * Math.PI, 9);
    expect(lineIntegral(vortex, circlePath([2, 0], 1))).toBeCloseTo(0, 9);
  });

  it('gradient fields are path independent: ∫ ∇φ · dr = φ(B) − φ(A)', () => {
    const phi = (x: number, y: number) => x * x * y;
    const A: [number, number] = [-1, 0.5];
    const B: [number, number] = [1.5, -1];
    const curvy = bezierPath([A, [2, 3], [-2, -3], B]);
    const straight = segmentPath(A, B);
    expect(lineIntegral(grad, curvy)).toBeCloseTo(phi(...B) - phi(...A), 10);
    expect(lineIntegral(grad, straight)).toBeCloseTo(phi(...B) - phi(...A), 10);
  });

  it('reversing the path flips the sign', () => {
    const p = bezierPath([[0, 0], [1, 2], [2, -1], [3, 1]]);
    expect(lineIntegral(rotation, reversePath(p))).toBeCloseTo(-lineIntegral(rotation, p), 12);
  });

  it('the running work profile ends at the line integral, and its s ends at the length', () => {
    const p = spiralPath(0.5, 2, 1.5);
    const prof = workProfile(rotation, p, 400);
    expect(prof.work[prof.n - 1]).toBeCloseTo(lineIntegral(rotation, p), 8);
    expect(prof.s[prof.n - 1]).toBeCloseTo(pathLength(p), 8);
    expect(pathLength(segmentPath([0, 0], [3, 4]))).toBeCloseTo(5, 12);
    expect(pathLength(circlePath([0, 0], 2))).toBeCloseTo(4 * Math.PI, 10);
  });

  it('winding numbers', () => {
    const prof = workProfile(rotation, circlePath([0, 0], 1, 0, 2), 400);
    expect(windingNumber(prof.x, prof.y, 0, 0)).toBe(2);
    expect(windingNumber(prof.x, prof.y, 3, 0)).toBe(0);
  });
});

describe('divergence, curl and streamlines', () => {
  it('symbolic div and curl', () => {
    const source = compileField('x', 'y');
    expect(source.divergence(0.3, -2)).toBe(2);
    expect(source.curl(0.3, -2)).toBe(0);
    expect(rotation.curl(1, 1)).toBe(2);
    expect(rotation.divergence(1, 1)).toBe(0);
  });

  it('the vortex has zero curl away from the origin, and gradients have zero curl', () => {
    for (const [x, y] of [[1, 0.2], [-0.4, 2], [0.1, -0.1]]) {
      expect(vortex.curl(x, y)).toBeCloseTo(0, 10);
      expect(curlAt(vortex, x, y)).toBeCloseTo(0, 5);
      expect(grad.curl(x, y)).toBeCloseTo(0, 12);
    }
    expect(divergenceAt(rotation, 0.5, 0.5)).toBeCloseTo(0, 8);
  });

  it('a streamline of the rotation closes up into a circle', () => {
    const pts = streamline(rotation, 1.5, 0, { h: 0.01 });
    for (const [x, y] of pts) expect(Math.hypot(x, y)).toBeCloseTo(1.5, 6);
    const [lx, ly] = pts[pts.length - 1];
    expect(Math.hypot(lx - 1.5, ly)).toBeLessThan(0.02);
    expect(pts.length).toBeGreaterThan(900);
  });

  it('streamlines of the source are rays and stop at the box', () => {
    const pts = streamline(compileField('x', 'y'), 0.3, 0.4, { box: [-2, 2, -2, 2] });
    for (const [x, y] of pts) expect(y / x).toBeCloseTo(4 / 3, 8);
    expect(Math.max(...pts.map(([x, y]) => Math.hypot(x, y)))).toBeLessThanOrEqual(2 * Math.SQRT2);
  });
});
