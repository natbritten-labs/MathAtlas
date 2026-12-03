/**
 * Real Analysis - Function Sequences Utilities
 * Pointwise vs Uniform Convergence
 */

// =====================================================
// Function Sequence Types
// =====================================================

export interface FunctionSequenceExample {
  id: string;
  name: string;
  description: string;
  // Generate the nth function in the sequence
  fn: (x: number, n: number) => number;
  // The pointwise limit function (if it exists)
  limit: ((x: number) => number) | null;
  // Domain
  domain: [number, number];
  // Convergence type
  convergenceType: 'uniform' | 'pointwise-only' | 'none';
  // Special points where convergence behavior is interesting
  interestingPoints?: number[];
}

// =====================================================
// Pointwise Convergence Examples
// =====================================================

export const FUNCTION_SEQUENCE_EXAMPLES: FunctionSequenceExample[] = [
  {
    id: 'xn',
    name: 'fₙ(x) = xⁿ',
    description: 'Converges pointwise on [0,1] but not uniformly',
    fn: (x, n) => Math.pow(x, n),
    limit: (x) => (x < 1 ? 0 : 1),
    domain: [0, 1],
    convergenceType: 'pointwise-only',
    interestingPoints: [0.5, 0.9, 0.99, 1],
  },
  {
    id: 'nx-over-1-plus-nx',
    name: 'fₙ(x) = nx/(1+nx)',
    description: 'Converges pointwise on [0,1] but not uniformly at x=0',
    fn: (x, n) => (n * x) / (1 + n * x),
    limit: (x) => (x === 0 ? 0 : 1),
    domain: [0, 1],
    convergenceType: 'pointwise-only',
    interestingPoints: [0, 0.1, 0.5],
  },
  {
    id: 'sin-nx-over-n',
    name: 'fₙ(x) = sin(nx)/n',
    description: 'Converges uniformly to 0 on all of R',
    fn: (x, n) => Math.sin(n * x) / n,
    limit: (_x) => 0,
    domain: [0, 2 * Math.PI],
    convergenceType: 'uniform',
  },
  {
    id: 'x-over-n',
    name: 'fₙ(x) = x/n',
    description: 'Converges uniformly to 0 on [0, 1]',
    fn: (x, n) => x / n,
    limit: (_x) => 0,
    domain: [0, 1],
    convergenceType: 'uniform',
  },
  {
    id: 'n-bump',
    name: 'fₙ(x) = n·x·(1-x)ⁿ',
    description: 'Max heights approach 1/e, so fₙ → 0 pointwise but not uniformly',
    fn: (x, n) => n * x * Math.pow(1 - x, n),
    limit: (_x) => 0,
    domain: [0, 1],
    convergenceType: 'pointwise-only',
    interestingPoints: [0, 0.1, 0.5],
  },
  {
    id: 'indicator',
    name: 'fₙ(x) = 1 if 0≤x≤1/n, else 0',
    description: 'Indicator functions shrinking to a point',
    fn: (x, n) => (x >= 0 && x <= 1 / n ? 1 : 0),
    limit: (x) => (x === 0 ? 1 : 0),
    domain: [0, 1],
    convergenceType: 'pointwise-only',
    interestingPoints: [0, 0.1, 0.5],
  },
];

// =====================================================
// Weierstrass M-Test Examples
// =====================================================

export interface SeriesOfFunctionsExample {
  id: string;
  name: string;
  description: string;
  // The nth term of the series
  term: (x: number, n: number) => number;
  // The M_n bound
  bound: (n: number) => number;
  // Does Σ Mₙ converge?
  boundSeriesConverges: boolean;
  // Domain
  domain: [number, number];
}

export const WEIERSTRASS_M_EXAMPLES: SeriesOfFunctionsExample[] = [
  {
    id: 'cos-over-n2',
    name: 'Σ cos(nx)/n²',
    description: 'Uniformly convergent since |cos(nx)/n²| ≤ 1/n² and Σ1/n² converges',
    term: (x, n) => Math.cos(n * x) / (n * n),
    bound: (n) => 1 / (n * n),
    boundSeriesConverges: true,
    domain: [0, 2 * Math.PI],
  },
  {
    id: 'xn-over-n',
    name: 'Σ xⁿ/n on [0, 1/2]',
    description: 'Uniformly convergent: |xⁿ/n| ≤ (1/2)ⁿ/n ≤ (1/2)ⁿ',
    term: (x, n) => Math.pow(x, n) / n,
    bound: (n) => Math.pow(0.5, n),
    boundSeriesConverges: true,
    domain: [0, 0.5],
  },
  {
    id: 'sin-over-2n',
    name: 'Σ sin(nx)/2ⁿ',
    description: 'Uniformly convergent since |sin(nx)/2ⁿ| ≤ 1/2ⁿ',
    term: (x, n) => Math.sin(n * x) / Math.pow(2, n),
    bound: (n) => 1 / Math.pow(2, n),
    boundSeriesConverges: true,
    domain: [0, 2 * Math.PI],
  },
];

// =====================================================
// Utility Functions
// =====================================================

/**
 * Sample a function sequence at multiple points
 */
export function sampleFunctionSequence(
  seq: FunctionSequenceExample,
  n: number,
  numPoints: number = 200
): { x: number; y: number }[] {
  const [a, b] = seq.domain;
  const points: { x: number; y: number }[] = [];

  for (let i = 0; i <= numPoints; i++) {
    const x = a + (i / numPoints) * (b - a);
    const y = seq.fn(x, n);
    if (isFinite(y)) {
      points.push({ x, y });
    }
  }

  return points;
}

/**
 * Sample the limit function
 */
export function sampleLimitFunction(
  seq: FunctionSequenceExample,
  numPoints: number = 200
): { x: number; y: number }[] {
  if (!seq.limit) return [];

  const [a, b] = seq.domain;
  const points: { x: number; y: number }[] = [];

  for (let i = 0; i <= numPoints; i++) {
    const x = a + (i / numPoints) * (b - a);
    const y = seq.limit(x);
    if (isFinite(y)) {
      points.push({ x, y });
    }
  }

  return points;
}

/**
 * Calculate supremum difference between fₙ and limit
 * This measures how "non-uniform" the convergence is
 */
export function supNormDifference(
  seq: FunctionSequenceExample,
  n: number,
  numSamples: number = 1000
): number {
  if (!seq.limit) return Infinity;

  const [a, b] = seq.domain;
  let maxDiff = 0;

  for (let i = 0; i <= numSamples; i++) {
    const x = a + (i / numSamples) * (b - a);
    const fnx = seq.fn(x, n);
    const fx = seq.limit(x);

    if (isFinite(fnx) && isFinite(fx)) {
      const diff = Math.abs(fnx - fx);
      if (diff > maxDiff) {
        maxDiff = diff;
      }
    }
  }

  return maxDiff;
}

/**
 * Find N such that |fₙ(x) - f(x)| < ε for all n ≥ N
 * Returns N for pointwise convergence at a specific x
 */
export function findPointwiseN(
  seq: FunctionSequenceExample,
  x: number,
  epsilon: number,
  maxN: number = 1000
): number | null {
  if (!seq.limit) return null;

  const fx = seq.limit(x);

  for (let n = 1; n <= maxN; n++) {
    const fnx = seq.fn(x, n);
    if (Math.abs(fnx - fx) < epsilon) {
      // Verify it stays within epsilon
      let staysWithin = true;
      for (let m = n; m <= Math.min(n + 10, maxN); m++) {
        if (Math.abs(seq.fn(x, m) - fx) >= epsilon) {
          staysWithin = false;
          break;
        }
      }
      if (staysWithin) return n;
    }
  }

  return null;
}

/**
 * Find N for uniform convergence (same N works for all x)
 */
export function findUniformN(
  seq: FunctionSequenceExample,
  epsilon: number,
  maxN: number = 1000
): number | null {
  for (let n = 1; n <= maxN; n++) {
    const supDiff = supNormDifference(seq, n);
    if (supDiff < epsilon) {
      return n;
    }
  }

  return null;
}

/**
 * Calculate partial sum of a function series
 */
function partialSumSeries(
  series: SeriesOfFunctionsExample,
  x: number,
  N: number
): number {
  let sum = 0;
  for (let n = 1; n <= N; n++) {
    sum += series.term(x, n);
  }
  return sum;
}

/**
 * Sample partial sums for plotting
 */
export function samplePartialSums(
  series: SeriesOfFunctionsExample,
  N: number,
  numPoints: number = 200
): { x: number; y: number }[] {
  const [a, b] = series.domain;
  const points: { x: number; y: number }[] = [];

  for (let i = 0; i <= numPoints; i++) {
    const x = a + (i / numPoints) * (b - a);
    const y = partialSumSeries(series, x, N);
    if (isFinite(y)) {
      points.push({ x, y });
    }
  }

  return points;
}

/**
 * Calculate the partial sum of the M-series (for comparison)
 */
export function partialMSum(series: SeriesOfFunctionsExample, N: number): number {
  let sum = 0;
  for (let n = 1; n <= N; n++) {
    sum += series.bound(n);
  }
  return sum;
}
