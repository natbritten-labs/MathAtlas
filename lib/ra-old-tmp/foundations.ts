/**
 * Real Analysis - Foundations Utilities
 * Constructions and properties of real numbers
 */

// =====================================================
// Dedekind Cuts
// =====================================================

/**
 * Represents a Dedekind cut defining a real number
 * A cut (A, B) partitions Q where A has no maximum
 */
export interface DedekindCut {
  id: string;
  name: string;
  value: number; // The real number this cut defines
  description: string;
  // Membership function: returns true if q is in the lower set A
  inLowerSet: (q: number) => boolean;
  // The real number defined by this cut (for display)
  displayValue: string;
}

export const DEDEKIND_CUT_EXAMPLES: DedekindCut[] = [
  {
    id: 'sqrt2',
    name: '√2',
    value: Math.sqrt(2),
    description: 'A = {q ∈ Q : q < 0 or q² < 2}',
    inLowerSet: (q) => q < 0 || q * q < 2,
    displayValue: '√2 ≈ 1.414...',
  },
  {
    id: 'rational-half',
    name: '1/2',
    value: 0.5,
    description: 'A = {q ∈ Q : q < 1/2}',
    inLowerSet: (q) => q < 0.5,
    displayValue: '1/2 = 0.5',
  },
  {
    id: 'pi',
    name: 'π',
    value: Math.PI,
    description: 'A = {q ∈ Q : q < π}',
    inLowerSet: (q) => q < Math.PI,
    displayValue: 'π ≈ 3.14159...',
  },
  {
    id: 'e',
    name: 'e',
    value: Math.E,
    description: 'A = {q ∈ Q : q < e}',
    inLowerSet: (q) => q < Math.E,
    displayValue: 'e ≈ 2.71828...',
  },
];

/**
 * Generate a list of rationals near a value for visualization
 */
export function generateRationalsNear(
  center: number,
  radius: number,
  maxDenominator: number = 20
): { q: number; p: number; denom: number }[] {
  const rationals: { q: number; p: number; denom: number }[] = [];

  for (let d = 1; d <= maxDenominator; d++) {
    const minP = Math.floor((center - radius) * d);
    const maxP = Math.ceil((center + radius) * d);

    for (let p = minP; p <= maxP; p++) {
      const q = p / d;
      if (Math.abs(q - center) <= radius) {
        // Check if this is in lowest terms (GCD = 1)
        if (gcd(Math.abs(p), d) === 1) {
          rationals.push({ q, p, denom: d });
        }
      }
    }
  }

  // Sort by value
  rationals.sort((a, b) => a.q - b.q);
  return rationals;
}

function gcd(a: number, b: number): number {
  while (b !== 0) {
    const t = b;
    b = a % b;
    a = t;
  }
  return a;
}

// =====================================================
// Completeness / Least Upper Bound
// =====================================================

export interface BoundedSet {
  id: string;
  name: string;
  description: string;
  // Generate n terms of the sequence
  generate: (n: number) => number[];
  // The supremum (least upper bound)
  supremum: number;
  // Is the supremum attained?
  supremumAttained: boolean;
  // The infimum
  infimum: number;
  infimumAttained: boolean;
}

export const BOUNDED_SET_EXAMPLES: BoundedSet[] = [
  {
    id: 'harmonic',
    name: '{1/n : n ∈ N}',
    description: 'Harmonic sequence terms',
    generate: (n) => Array.from({ length: n }, (_, i) => 1 / (i + 1)),
    supremum: 1,
    supremumAttained: true,
    infimum: 0,
    infimumAttained: false,
  },
  {
    id: 'open-interval',
    name: '(0, 1)',
    description: 'Open interval from 0 to 1',
    generate: (n) => Array.from({ length: n }, (_, i) => (i + 1) / (n + 2)),
    supremum: 1,
    supremumAttained: false,
    infimum: 0,
    infimumAttained: false,
  },
  {
    id: 'rational-sqrt2',
    name: '{q ∈ Q : q² < 2}',
    description: 'Rationals whose square is less than 2',
    generate: (n) => {
      const vals: number[] = [];
      // Approach √2 from below using rational approximations
      for (let i = 1; i <= n; i++) {
        const q = Math.sqrt(2) - 1 / (i * i);
        if (q * q < 2) vals.push(q);
      }
      return vals;
    },
    supremum: Math.sqrt(2),
    supremumAttained: false,
    infimum: -Math.sqrt(2),
    infimumAttained: false,
  },
  {
    id: 'alternating',
    name: '{(-1)ⁿ(1 - 1/n)}',
    description: 'Alternating sequence approaching ±1',
    generate: (n) =>
      Array.from({ length: n }, (_, i) => {
        const k = i + 1;
        return Math.pow(-1, k) * (1 - 1 / k);
      }),
    supremum: 1,
    supremumAttained: false,
    infimum: -1,
    infimumAttained: false,
  },
];

// =====================================================
// Archimedean Property
// =====================================================

/**
 * Find the smallest natural number greater than x
 */
export function findArchimedeanN(x: number): number {
  return Math.floor(x) + 1;
}

/**
 * Find natural numbers m, n such that m/n approximates x to within epsilon
 */
export function rationalApproximation(
  x: number,
  maxDenom: number = 1000
): { p: number; q: number; error: number } {
  let bestP = 0;
  let bestQ = 1;
  let bestError = Math.abs(x);

  for (let q = 1; q <= maxDenom; q++) {
    const p = Math.round(x * q);
    const error = Math.abs(x - p / q);
    if (error < bestError) {
      bestP = p;
      bestQ = q;
      bestError = error;
    }
  }

  return { p: bestP, q: bestQ, error: bestError };
}

// =====================================================
// Density of Rationals and Irrationals
// =====================================================

/**
 * Find a rational between two real numbers
 */
export function findRationalBetween(a: number, b: number): { p: number; q: number; value: number } {
  // Ensure a < b
  if (a >= b) {
    [a, b] = [b, a];
  }

  // Find q such that 1/q < b - a
  const diff = b - a;
  let q = Math.ceil(1 / diff);

  // Find p such that a < p/q < b
  let p = Math.ceil(a * q);

  while (p / q <= a) {
    p++;
  }

  // Verify
  if (p / q >= b) {
    // Need larger denominator
    q = q * 2;
    p = Math.ceil(a * q);
    while (p / q <= a) {
      p++;
    }
  }

  return { p, q, value: p / q };
}

/**
 * Find an irrational between two real numbers
 */
export function findIrrationalBetween(a: number, b: number): { value: number; expression: string } {
  // Ensure a < b
  if (a >= b) {
    [a, b] = [b, a];
  }

  // Strategy: Use √2/k for appropriate k
  // Find k such that a < √2/k < b
  // This means √2/b < k < √2/a

  const kMin = Math.sqrt(2) / b;
  const kMax = Math.sqrt(2) / a;

  // If there's an integer in (kMin, kMax), use it
  if (Math.floor(kMax) > Math.ceil(kMin)) {
    const k = Math.ceil(kMin) + 1;
    if (k > 0) {
      return { value: Math.sqrt(2) / k, expression: `√2/${k}` };
    }
  }

  // Otherwise use: mid + √2 * 10^(-n) for appropriate n
  const n = Math.ceil(-Math.log10(b - a)) + 1;
  const delta = Math.sqrt(2) * Math.pow(10, -n);

  // Adjust if needed
  let value = a + delta;
  if (value >= b) {
    value = a + (b - a) * (Math.sqrt(2) - 1); // Always irrational
  }

  return { value, expression: `${a.toFixed(4)} + √2×10⁻${n}` };
}

// =====================================================
// Nested Interval Property
// =====================================================

interface NestedIntervals {
  intervals: { left: number; right: number }[];
  limit: number;
  description: string;
}

/**
 * Generate nested intervals converging to a limit
 */
export function generateNestedIntervals(
  limit: number,
  numIntervals: number,
  initialWidth: number = 2
): NestedIntervals {
  const intervals: { left: number; right: number }[] = [];

  for (let n = 0; n < numIntervals; n++) {
    const width = initialWidth / Math.pow(2, n);
    const left = limit - width / 2;
    const right = limit + width / 2;
    intervals.push({ left, right });
  }

  return {
    intervals,
    limit,
    description: `Intervals of width ${initialWidth}/2ⁿ centered at ${limit.toFixed(4)}`,
  };
}

/**
 * Bisection method intervals converging to √2
 */
export function bisectionToSqrt2(numSteps: number): NestedIntervals {
  const intervals: { left: number; right: number }[] = [];
  let left = 1;
  let right = 2;

  intervals.push({ left, right });

  for (let i = 0; i < numSteps - 1; i++) {
    const mid = (left + right) / 2;
    if (mid * mid < 2) {
      left = mid;
    } else {
      right = mid;
    }
    intervals.push({ left, right });
  }

  return {
    intervals,
    limit: Math.sqrt(2),
    description: 'Bisection to find √2: if m² < 2, take [m, right]; else take [left, m]',
  };
}

// =====================================================
// Cauchy Sequences
// =====================================================

