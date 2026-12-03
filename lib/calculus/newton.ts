/**
 * Newton’s method, on the real line and in the complex plane. On the line:
 * the iterates, how many digits each one gets right, and the classic ways it
 * fails (a 2-cycle, divergence). In the plane: the iteration for zⁿ − 1, whose
 * basins of attraction, one per root of unity, meet in a fractal boundary.
 */

import type { Fn1 } from './numeric';

// ---------------------------------------------------------------- the real line

export interface NewtonStep {
  x: number;
  fx: number;
  dfx: number;
}

/**
 * Up to `steps` Newton steps from x0, keeping f and f′ at each iterate so the
 * tangent lines can be drawn. Stops early on a flat tangent, on overflow, or
 * when the iterates stop moving.
 */
export function newtonSteps(f: Fn1, df: Fn1, x0: number, steps = 12): NewtonStep[] {
  const out: NewtonStep[] = [];
  let x = x0;
  for (let i = 0; i <= steps; i++) {
    const fx = f(x);
    const dfx = df(x);
    out.push({ x, fx, dfx });
    if (!Number.isFinite(fx) || !Number.isFinite(dfx) || dfx === 0 || Math.abs(x) > 1e12) break;
    const next = x - fx / dfx;
    if (!Number.isFinite(next)) break;
    // settled to rounding: record nothing more (the last steps would only jitter between neighbouring doubles)
    if (Math.abs(next - x) <= 4 * Number.EPSILON * Math.max(1, Math.abs(x))) break;
    x = next;
  }
  return out;
}

/**
 * Number of correct significant digits of x as an approximation to `root`:
 * −log₁₀ of the relative error, capped at 16 (the limit of double precision).
 */
export function correctDigits(x: number, root: number): number {
  const err = Math.abs(x - root) / Math.max(1, Math.abs(root));
  if (err === 0) return 16;
  return Math.max(0, Math.min(16, -Math.log10(err)));
}

/**
 * For f(x) = arctan x, the starting point x₀ > 0 whose Newton step lands on
 * −x₀: the root of 2x = (1 + x²) arctan x. From |x₀| below it Newton
 * converges to 0; from above it the iterates alternate in sign and grow.
 */
export function arctanThreshold(): number {
  const g = (x: number) => (1 + x * x) * Math.atan(x) - 2 * x;
  let lo = 1;
  let hi = 2;
  for (let i = 0; i < 100; i++) {
    const m = (lo + hi) / 2;
    if (g(m) < 0) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}

// ---------------------------------------------------------------- the complex plane

/** The n-th roots of unity, e^(2πik/n). */
export function rootsOfUnity(n: number): [number, number][] {
  return Array.from({ length: n }, (_, k) => [Math.cos((2 * Math.PI * k) / n), Math.sin((2 * Math.PI * k) / n)]);
}

/**
 * One Newton step for p(z) = zⁿ − 1:  z − (zⁿ − 1)/(n zⁿ⁻¹) = ((n − 1)zⁿ + 1)/(n zⁿ⁻¹).
 * Returns [NaN, NaN] at z = 0, where the tangent is flat.
 */
export function newtonStepPower(zr: number, zi: number, n: number): [number, number] {
  // w = z^(n−1)
  let wr = 1;
  let wi = 0;
  for (let k = 1; k < n; k++) {
    const t = wr * zr - wi * zi;
    wi = wr * zi + wi * zr;
    wr = t;
  }
  // zⁿ = w·z
  const pr = wr * zr - wi * zi;
  const pi = wr * zi + wi * zr;
  // numerator ((n − 1)zⁿ + 1), denominator n·w
  const nr = (n - 1) * pr + 1;
  const ni = (n - 1) * pi;
  const dr = n * wr;
  const di = n * wi;
  const den = dr * dr + di * di;
  if (den === 0 || !Number.isFinite(den)) return [NaN, NaN];
  return [(nr * dr + ni * di) / den, (ni * dr - nr * di) / den];
}

/**
 * Which root of zⁿ − 1 Newton’s method reaches from z₀, and after how many
 * steps (within `tol`). Returns root −1 if it has not settled after `maxIter`.
 * Also returns a smooth iteration count for shading without banding.
 */
export function newtonBasin(
  zr: number,
  zi: number,
  n: number,
  maxIter = 48,
  tol = 1e-6
): { root: number; iterations: number; smooth: number } {
  let x = zr;
  let y = zi;
  const tol2 = tol * tol;
  for (let i = 0; i < maxIter; i++) {
    // close to some root? the roots lie on the unit circle at angles 2πk/n
    const r2 = x * x + y * y;
    if (Math.abs(r2 - 1) < 2 * tol) {
      const k = ((Math.round((Math.atan2(y, x) * n) / (2 * Math.PI)) % n) + n) % n;
      const ar = Math.cos((2 * Math.PI * k) / n);
      const ai = Math.sin((2 * Math.PI * k) / n);
      const d2 = (x - ar) ** 2 + (y - ai) ** 2;
      if (d2 < tol2) {
        // quadratic convergence doubles log(distance) each step, so how far
        // below the tolerance we landed says what fraction of a step was spare
        const spare = Math.log2(Math.log(Math.max(d2, 1e-300)) / Math.log(tol2));
        return { root: k, iterations: i, smooth: Math.max(0, i - Math.max(0, Math.min(1, spare))) };
      }
    }
    const next = newtonStepPower(x, y, n);
    if (!Number.isFinite(next[0])) return { root: -1, iterations: maxIter, smooth: maxIter };
    x = next[0];
    y = next[1];
  }
  return { root: -1, iterations: maxIter, smooth: maxIter };
}

/** The Newton orbit of z₀ for zⁿ − 1, as a list of points, until it settles or `maxIter`. */
export function newtonOrbit(zr: number, zi: number, n: number, maxIter = 40, tol = 1e-9): [number, number][] {
  const out: [number, number][] = [[zr, zi]];
  let x = zr;
  let y = zi;
  for (let i = 0; i < maxIter; i++) {
    const [nx, ny] = newtonStepPower(x, y, n);
    if (!Number.isFinite(nx) || Math.hypot(nx, ny) > 1e6) break;
    out.push([nx, ny]);
    if (Math.hypot(nx - x, ny - y) < tol) break;
    x = nx;
    y = ny;
  }
  return out;
}
