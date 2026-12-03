/**
 * Monoid operations and common monoid instances
 *
 * A monoid is an algebraic structure with:
 * 1. A set of elements
 * 2. An associative binary operation (combine)
 * 3. An identity element
 *
 * Monoids are fundamental to understanding many data structures:
 * - Segment trees work with any monoid
 * - Parallel reduction is possible because of associativity
 * - The identity element handles empty cases
 */

import type { Monoid, Semigroup } from '../types';

// ============================================================================
// Common Monoid Instances
// ============================================================================

/** Sum monoid: (numbers, +, 0) */
export const SumMonoid: Monoid<number> = {
  identity: 0,
  combine: (a, b) => a + b,
  name: 'Sum',
};

/** Product monoid: (numbers, *, 1) */
export const ProductMonoid: Monoid<number> = {
  identity: 1,
  combine: (a, b) => a * b,
  name: 'Product',
};

/** Maximum monoid: (numbers, max, -Infinity) */
export const MaxMonoid: Monoid<number> = {
  identity: -Infinity,
  combine: (a, b) => Math.max(a, b),
  name: 'Max',
};

/** Minimum monoid: (numbers, min, Infinity) */
export const MinMonoid: Monoid<number> = {
  identity: Infinity,
  combine: (a, b) => Math.min(a, b),
  name: 'Min',
};

/** String concatenation monoid: (strings, concat, "") */
export const StringMonoid: Monoid<string> = {
  identity: '',
  combine: (a, b) => a + b,
  name: 'Concat',
};

/** GCD monoid: (positive integers, gcd, 0) - note: gcd(a, 0) = a */
export const GcdMonoid: Monoid<number> = {
  identity: 0,
  combine: (a, b) => {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b !== 0) {
      const t = b;
      b = a % b;
      a = t;
    }
    return a;
  },
  name: 'GCD',
};

/** LCM monoid: (positive integers, lcm, 1) */
export const LcmMonoid: Monoid<number> = {
  identity: 1,
  combine: (a, b) => {
    if (a === 0 || b === 0) return 0;
    const gcdVal = GcdMonoid.combine(a, b);
    return Math.abs(a) * (Math.abs(b) / gcdVal);
  },
  name: 'LCM',
};

/** Boolean AND monoid: (booleans, &&, true) */
export const AndMonoid: Monoid<boolean> = {
  identity: true,
  combine: (a, b) => a && b,
  name: 'And',
};

/** Boolean OR monoid: (booleans, ||, false) */
export const OrMonoid: Monoid<boolean> = {
  identity: false,
  combine: (a, b) => a || b,
  name: 'Or',
};

/** XOR monoid: (booleans, xor, false) - also forms a group! */
export const XorMonoid: Monoid<boolean> = {
  identity: false,
  combine: (a, b) => a !== b,
  name: 'Xor',
};

// ============================================================================
// Array/List Monoid
// ============================================================================

// ============================================================================
// Monoid Operations
// ============================================================================

/**
 * Fold/reduce an array using a monoid.
 * This is the fundamental operation that monoids enable.
 *
 * @example
 * fold(SumMonoid, [1, 2, 3, 4, 5]) // 15
 * fold(MaxMonoid, [3, 1, 4, 1, 5]) // 5
 * fold(StringMonoid, ['a', 'b', 'c']) // 'abc'
 */
export function fold<T>(monoid: Monoid<T>, values: T[]): T {
  return values.reduce(monoid.combine, monoid.identity);
}

/**
 * Fold from the right side.
 * For associative operations, this gives the same result as fold.
 * Useful for demonstrating associativity in visualizations.
 *
 * foldRight combines as: a op (b op (c op identity))
 * Compare to fold which combines: ((identity op a) op b) op c
 */
export function foldRight<T>(monoid: Monoid<T>, values: T[]): T {
  // reduceRight passes (accumulator, currentValue), but for a proper right fold
  // we need to combine currentValue with accumulator (not accumulator with currentValue)
  return values.reduceRight((acc, val) => monoid.combine(val, acc), monoid.identity);
}

/**
 * Generate the steps of a fold operation for animation.
 * Each step shows the intermediate result after combining one more element.
 */
export function foldSteps<T>(
  monoid: Monoid<T>,
  values: T[]
): Array<{ index: number; accumulated: T; current: T; result: T }> {
  const steps: Array<{ index: number; accumulated: T; current: T; result: T }> = [];
  let accumulated = monoid.identity;

  for (let i = 0; i < values.length; i++) {
    const current = values[i];
    const result = monoid.combine(accumulated, current);
    steps.push({ index: i, accumulated, current, result });
    accumulated = result;
  }

  return steps;
}

/**
 * Parallel fold using a balanced binary tree of operations.
 * This demonstrates why associativity matters: we can parallelize!
 *
 * Returns the tree structure showing how operations are combined.
 */
export function parallelFoldTree<T>(
  monoid: Monoid<T>,
  values: T[]
): { value: T; left?: { value: T }; right?: { value: T } } {
  if (values.length === 0) {
    return { value: monoid.identity };
  }
  if (values.length === 1) {
    return { value: values[0] };
  }

  const mid = Math.floor(values.length / 2);
  const left = parallelFoldTree(monoid, values.slice(0, mid));
  const right = parallelFoldTree(monoid, values.slice(mid));

  return {
    value: monoid.combine(left.value, right.value),
    left,
    right,
  };
}

/**
 * Compute prefix sums (scan) using a monoid.
 * prefix[i] = combine(values[0], values[1], ..., values[i])
 *
 * This is a key operation enabled by monoids!
 */
export function prefixScan<T>(monoid: Monoid<T>, values: T[]): T[] {
  const result: T[] = [];
  let accumulated = monoid.identity;

  for (const value of values) {
    accumulated = monoid.combine(accumulated, value);
    result.push(accumulated);
  }

  return result;
}

/**
 * Compute suffix sums using a monoid.
 * suffix[i] = combine(values[i], values[i+1], ..., values[n-1])
 */
export function suffixScan<T>(monoid: Monoid<T>, values: T[]): T[] {
  const result: T[] = new Array(values.length);
  let accumulated = monoid.identity;

  for (let i = values.length - 1; i >= 0; i--) {
    accumulated = monoid.combine(values[i], accumulated);
    result[i] = accumulated;
  }

  return result;
}

// ============================================================================
// Monoid Laws Verification
// ============================================================================

/**
 * Verify that a monoid satisfies the monoid laws for given test values.
 * Useful for educational purposes and testing custom monoids.
 *
 * Laws:
 * 1. Left identity: combine(identity, x) = x
 * 2. Right identity: combine(x, identity) = x
 * 3. Associativity: combine(combine(a, b), c) = combine(a, combine(b, c))
 */
export function verifyMonoidLaws<T>(
  monoid: Monoid<T>,
  testValues: T[],
  equals: (a: T, b: T) => boolean = (a, b) => a === b
): { valid: boolean; violations: string[] } {
  const violations: string[] = [];

  // Test identity laws
  for (const x of testValues) {
    if (!equals(monoid.combine(monoid.identity, x), x)) {
      violations.push(`Left identity violated for ${JSON.stringify(x)}`);
    }
    if (!equals(monoid.combine(x, monoid.identity), x)) {
      violations.push(`Right identity violated for ${JSON.stringify(x)}`);
    }
  }

  // Test associativity
  for (let i = 0; i < testValues.length; i++) {
    for (let j = 0; j < testValues.length; j++) {
      for (let k = 0; k < testValues.length; k++) {
        const a = testValues[i];
        const b = testValues[j];
        const c = testValues[k];

        const leftAssoc = monoid.combine(monoid.combine(a, b), c);
        const rightAssoc = monoid.combine(a, monoid.combine(b, c));

        if (!equals(leftAssoc, rightAssoc)) {
          violations.push(
            `Associativity violated: (${JSON.stringify(a)} * ${JSON.stringify(b)}) * ${JSON.stringify(c)} ≠ ${JSON.stringify(a)} * (${JSON.stringify(b)} * ${JSON.stringify(c)})`
          );
        }
      }
    }
  }

  return { valid: violations.length === 0, violations };
}

/**
 * Check if a semigroup operation is commutative.
 * combine(a, b) = combine(b, a) for all a, b
 */
export function isCommutative<T>(
  semigroup: Semigroup<T>,
  testValues: T[],
  equals: (a: T, b: T) => boolean = (a, b) => a === b
): boolean {
  for (let i = 0; i < testValues.length; i++) {
    for (let j = i + 1; j < testValues.length; j++) {
      const a = testValues[i];
      const b = testValues[j];
      if (!equals(semigroup.combine(a, b), semigroup.combine(b, a))) {
        return false;
      }
    }
  }
  return true;
}

// ============================================================================
// Monoid Homomorphisms
// ============================================================================

/**
 * Check if a function is a monoid homomorphism.
 * f: M1 -> M2 is a homomorphism if:
 * 1. f(identity_M1) = identity_M2
 * 2. f(combine_M1(a, b)) = combine_M2(f(a), f(b))
 *
 * Example: length is a homomorphism from StringMonoid to SumMonoid
 * - length("") = 0
 * - length(a + b) = length(a) + length(b)
 */
export function isHomomorphism<A, B>(
  source: Monoid<A>,
  target: Monoid<B>,
  f: (a: A) => B,
  testValues: A[],
  equals: (a: B, b: B) => boolean = (a, b) => a === b
): { valid: boolean; violations: string[] } {
  const violations: string[] = [];

  // Check identity preservation
  if (!equals(f(source.identity), target.identity)) {
    violations.push('Identity not preserved: f(identity) ≠ identity');
  }

  // Check operation preservation
  for (const a of testValues) {
    for (const b of testValues) {
      const combined = source.combine(a, b);
      const fCombined = f(combined);
      const combinedF = target.combine(f(a), f(b));

      if (!equals(fCombined, combinedF)) {
        violations.push(
          `Operation not preserved: f(${JSON.stringify(a)} * ${JSON.stringify(b)}) ≠ f(${JSON.stringify(a)}) * f(${JSON.stringify(b)})`
        );
      }
    }
  }

  return { valid: violations.length === 0, violations };
}

// ============================================================================
// Custom Monoid Builders
// ============================================================================

// ============================================================================
// Utility: Get all built-in monoids
// ============================================================================

