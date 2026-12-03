/**
 * Loss surfaces for the Loss Landscapes lesson.
 *
 * Each surface exposes value, gradient, and Hessian — enough to drive
 * gradient descent, momentum, Newton's method, and to inspect local geometry
 * (eigenvalues of the Hessian classify minima vs saddles vs maxima).
 */

export type Vec2 = [number, number];
export type Mat2 = [[number, number], [number, number]];

export interface LossSurface {
  /** Display name shown in the UI */
  name: string;
  /** One-line geometric description */
  description: string;
  /** f(x, y) */
  value: (x: number, y: number) => number;
  /** ∇f(x, y) = [∂f/∂x, ∂f/∂y] */
  gradient: (x: number, y: number) => Vec2;
  /** H f(x, y) — the 2×2 Hessian */
  hessian: (x: number, y: number) => Mat2;
  /** Suggested viewing window [xMin, xMax, yMin, yMax] */
  bounds: [number, number, number, number];
  /** Suggested starting point for an optimizer */
  defaultStart: Vec2;
  /** Known global minimum (for visual reference). Null if not unique/applicable. */
  minimum: Vec2 | null;
}

const QUADRATIC_BOWL: LossSurface = {
  name: 'Elongated Bowl',
  description: 'A stretched quadratic. Gradient descent zig-zags down the long axis.',
  value: (x, y) => 0.5 * (10 * x * x + y * y),
  gradient: (x, y) => [10 * x, y],
  hessian: () => [[10, 0], [0, 1]],
  bounds: [-2.5, 2.5, -3.5, 3.5],
  defaultStart: [-2, 2.8],
  minimum: [0, 0],
};

const ROSENBROCK: LossSurface = {
  name: 'Rosenbrock Banana',
  description: 'A narrow curved valley. Famously hard for naive gradient descent.',
  value: (x, y) => {
    const a = 1 - x;
    const b = y - x * x;
    return a * a + 50 * b * b;
  },
  gradient: (x, y) => {
    const dx = -2 * (1 - x) - 200 * x * (y - x * x);
    const dy = 100 * (y - x * x);
    return [dx, dy];
  },
  hessian: (x, y) => {
    // d2f/dx2 = 2 - 200*(y - x^2) + 400*x*x  with the 50*(y - x^2)^2 coefficient halved from the standard form
    // We use 50 instead of 100 to keep magnitudes reasonable for visualization
    const d2x = 2 - 200 * (y - x * x) + 400 * x * x;
    const dxy = -200 * x;
    const d2y = 100;
    return [[d2x, dxy], [dxy, d2y]];
  },
  bounds: [-2, 2, -1, 3],
  defaultStart: [-1.5, 2],
  minimum: [1, 1],
};

const SADDLE: LossSurface = {
  name: 'Saddle Point',
  description: 'f(x,y) = x² − y². The Hessian has one positive and one negative eigenvalue.',
  value: (x, y) => x * x - y * y,
  gradient: (x, y) => [2 * x, -2 * y],
  hessian: () => [[2, 0], [0, -2]],
  bounds: [-2.5, 2.5, -2.5, 2.5],
  defaultStart: [0.05, 0.05], // just off the saddle so GD slides away
  minimum: null,
};

const HIMMELBLAU: LossSurface = {
  name: 'Himmelblau',
  description: 'Four global minima at the same height. Different starts find different basins.',
  value: (x, y) => {
    const a = x * x + y - 11;
    const b = x + y * y - 7;
    return a * a + b * b;
  },
  gradient: (x, y) => {
    const a = x * x + y - 11;
    const b = x + y * y - 7;
    return [4 * x * a + 2 * b, 2 * a + 4 * y * b];
  },
  hessian: (x, y) => {
    const d2x = 12 * x * x + 4 * y - 42;
    const dxy = 4 * x + 4 * y;
    const d2y = 4 * x + 12 * y * y - 26;
    return [[d2x, dxy], [dxy, d2y]];
  },
  bounds: [-5, 5, -5, 5],
  defaultStart: [0, 0],
  minimum: [3, 2], // one of four
};

export const LOSS_SURFACES: Record<string, LossSurface> = {
  bowl: QUADRATIC_BOWL,
  rosenbrock: ROSENBROCK,
  saddle: SADDLE,
  himmelblau: HIMMELBLAU,
};

export type LossSurfaceKey = keyof typeof LOSS_SURFACES;

/**
 * Eigenvalues of a symmetric 2×2 matrix [[a, b], [b, c]].
 * For Hessians, the signs determine the local geometry:
 *   both positive → local minimum
 *   both negative → local maximum
 *   mixed signs   → saddle point
 *   one zero      → degenerate
 */
export function eigenvalues2(m: Mat2): [number, number] {
  const a = m[0][0];
  const b = m[0][1];
  const c = m[1][1];
  const trace = a + c;
  const det = a * c - b * b;
  const disc = Math.sqrt(Math.max(0, trace * trace - 4 * det));
  return [(trace + disc) / 2, (trace - disc) / 2];
}

type CurvatureClass =
  | 'minimum'
  | 'maximum'
  | 'saddle'
  | 'degenerate';

export function classifyCurvature(h: Mat2): CurvatureClass {
  const [l1, l2] = eigenvalues2(h);
  const eps = 1e-6;
  if (Math.abs(l1) < eps || Math.abs(l2) < eps) return 'degenerate';
  if (l1 > 0 && l2 > 0) return 'minimum';
  if (l1 < 0 && l2 < 0) return 'maximum';
  return 'saddle';
}
