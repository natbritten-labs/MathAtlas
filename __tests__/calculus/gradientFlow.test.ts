import { describe, expect, it } from 'vitest';
import { basins, gradientPath } from '@/lib/calculus/gradientFlow';

describe('gradient descent on a quadratic bowl x² + 10y²', () => {
  const fx = (x: number) => 2 * x;
  const fy = (_x: number, y: number) => 20 * y;

  it('converges when η < 2/λmax = 0.1', () => {
    const r = gradientPath(fx, fy, [1, 1], { eta: 0.09, sign: -1, tol: 1e-12, maxSteps: 5000 });
    expect(r.status).toBe('converged');
    const n = r.points.length;
    expect(Math.hypot(r.points[n - 2], r.points[n - 1])).toBeLessThan(1e-10);
  });

  it('diverges when η > 0.1, and y oscillates in sign (the zig-zag)', () => {
    const r = gradientPath(fx, fy, [1, 1], { eta: 0.11, sign: -1, maxSteps: 400 });
    expect(r.status).toBe('diverged');
    // y_k = (1 − 20η)^k = (−1.2)^k
    expect(r.points[3]).toBeCloseTo(-1.2, 12);
    expect(r.points[5]).toBeCloseTo(1.44, 12);
  });

  it('each step multiplies x by 1 − 2η', () => {
    const r = gradientPath(fx, fy, [1, 0], { eta: 0.05, sign: -1, maxSteps: 3 });
    expect(r.points[2]).toBeCloseTo(0.9, 14);
    expect(r.points[4]).toBeCloseTo(0.81, 14);
  });
});

describe('Himmelblau’s function', () => {
  // f = (x² + y − 11)² + (x + y² − 7)²
  const fx = (x: number, y: number) => 4 * x * (x * x + y - 11) + 2 * (x + y * y - 7);
  const fy = (x: number, y: number) => 2 * (x * x + y - 11) + 4 * y * (x + y * y - 7);
  const minima: [number, number][] = [
    [3, 2],
    [-2.805118, 3.131312],
    [-3.77931, -3.283186],
    [3.584428, -1.848126],
  ];

  it('descent from the four quadrants finds the four minima', () => {
    const starts: [number, number][] = [[2, 1], [-2, 2], [-2, -2], [2, -1]];
    starts.forEach((s, k) => {
      const r = gradientPath(fx, fy, s, { eta: 0.01, sign: -1, tol: 1e-12, maxSteps: 20000 });
      const n = r.points.length;
      expect(r.points[n - 2]).toBeCloseTo(minima[k][0], 5);
      expect(r.points[n - 1]).toBeCloseTo(minima[k][1], 5);
    });
  });

  it('the basins of descent split the square among exactly four minima', () => {
    const b = basins(fx, fy, { x0: -5, x1: 5, y0: -5, y1: 5 }, 24, { eta: 0.01, sign: -1, maxSteps: 3000 });
    expect(b.attractors).toHaveLength(4);
    for (const [x, y] of b.attractors) {
      expect(minima.some(([u, v]) => Math.hypot(u - x, v - y) < 1e-3)).toBe(true);
    }
    // nearly every start settles
    const settled = Array.from(b.labels).filter((l) => l >= 0).length;
    expect(settled).toBeGreaterThan(0.95 * 24 * 24);
  });
});
