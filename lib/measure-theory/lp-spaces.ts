/**
 * Lp space utilities: norms, completeness, inequalities
 */

/**
 * Compute the Lp norm of a function sampled at discrete points.
 * ||f||_p = (∫|f|^p dx)^{1/p}, approximated by quadrature.
 */
function lpNorm(
  values: number[],
  p: number,
  dx: number
): number {
  if (p === Infinity) {
    return Math.max(...values.map(Math.abs));
  }
  const integral = values.reduce((sum, v) => sum + Math.pow(Math.abs(v), p) * dx, 0);
  return Math.pow(integral, 1 / p);
}

/**
 * Sample a function and compute its Lp norm.
 */
function computeNorm(
  f: (x: number) => number,
  a: number,
  b: number,
  p: number,
  numPoints: number = 500
): number {
  const dx = (b - a) / numPoints;
  const values: number[] = [];
  for (let i = 0; i < numPoints; i++) {
    values.push(f(a + (i + 0.5) * dx));
  }
  return lpNorm(values, p, dx);
}

/**
 * Demonstrate Hölder's inequality: ∫|fg| ≤ ||f||_p · ||g||_q where 1/p + 1/q = 1.
 */
export function holderDemo(
  f: (x: number) => number,
  g: (x: number) => number,
  a: number,
  b: number,
  p: number,
  numPoints: number = 500
): { lhs: number; rhs: number; holds: boolean } {
  const q = p / (p - 1); // conjugate exponent
  const dx = (b - a) / numPoints;

  let integralFG = 0;
  const fVals: number[] = [];
  const gVals: number[] = [];

  for (let i = 0; i < numPoints; i++) {
    const x = a + (i + 0.5) * dx;
    const fv = f(x);
    const gv = g(x);
    fVals.push(fv);
    gVals.push(gv);
    integralFG += Math.abs(fv * gv) * dx;
  }

  const normF = lpNorm(fVals, p, dx);
  const normG = lpNorm(gVals, q, dx);

  return {
    lhs: integralFG,
    rhs: normF * normG,
    holds: integralFG <= normF * normG + 1e-10,
  };
}

/**
 * Demonstrate Minkowski's inequality: ||f+g||_p ≤ ||f||_p + ||g||_p.
 */
export function minkowskiDemo(
  f: (x: number) => number,
  g: (x: number) => number,
  a: number,
  b: number,
  p: number,
  numPoints: number = 500
): { lhs: number; rhs: number; holds: boolean } {
  const dx = (b - a) / numPoints;

  const fVals: number[] = [];
  const gVals: number[] = [];
  const sumVals: number[] = [];

  for (let i = 0; i < numPoints; i++) {
    const x = a + (i + 0.5) * dx;
    const fv = f(x);
    const gv = g(x);
    fVals.push(fv);
    gVals.push(gv);
    sumVals.push(fv + gv);
  }

  const normF = lpNorm(fVals, p, dx);
  const normG = lpNorm(gVals, p, dx);
  const normSum = lpNorm(sumVals, p, dx);

  return {
    lhs: normSum,
    rhs: normF + normG,
    holds: normSum <= normF + normG + 1e-10,
  };
}

/**
 * Show how the Lp norm of a function changes with p.
 * For a fixed function, compute ||f||_p for various p values.
 */
export function normVsP(
  f: (x: number) => number,
  a: number,
  b: number,
  pValues: number[],
  numPoints: number = 500
): { p: number; norm: number }[] {
  return pValues.map(p => ({
    p,
    norm: computeNorm(f, a, b, p, numPoints),
  }));
}

/**
 * Preset functions for Lp space exploration.
 */
export const LP_FUNCTIONS = [
  {
    name: '1/x^α (α=0.3)',
    f: (x: number) => x > 0 ? Math.pow(x, -0.3) : Number.POSITIVE_INFINITY,
    domain: [0, 1] as [number, number],
    description: 'In Lp for p < 1/α ≈ 3.33, not for p ≥ 1/α.',
  },
  {
    name: 'sin(πx)',
    f: (x: number) => Math.sin(Math.PI * x),
    domain: [0, 1] as [number, number],
    description: 'Bounded and continuous — in every Lp space.',
  },
  {
    name: 'Step function',
    f: (x: number) => x < 0.5 ? 1 : -1,
    domain: [0, 1] as [number, number],
    description: 'Simple function — ||f||_p = 1 for all p.',
  },
  {
    name: 'Spike: n·1_{[0,1/n]}',
    f: (x: number) => x < 0.1 ? 10 : 0,
    domain: [0, 1] as [number, number],
    description: 'Tall narrow spike — L1 norm is 1, but Lp norm grows with p.',
  },
];
