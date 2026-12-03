/**
 * Roots of Unity - The mathematical foundation of FFT
 *
 * The nth roots of unity are complex numbers ω such that ω^n = 1.
 * They form a cyclic group and are evenly spaced on the unit circle.
 */

import { Complex, complex, multiply, add, fromPolar, magnitude, equals } from './complex';

/**
 * Get the primitive nth root of unity: e^(2πi/n)
 */
export function primitiveRoot(n: number): Complex {
  const angle = (2 * Math.PI) / n;
  return fromPolar(1, angle);
}

/**
 * Get all nth roots of unity
 */
export function allRootsOfUnity(n: number): Complex[] {
  const roots: Complex[] = [];
  for (let k = 0; k < n; k++) {
    const angle = (2 * Math.PI * k) / n;
    roots.push(fromPolar(1, angle));
  }
  return roots;
}

/**
 * Get the kth power of the primitive nth root of unity: ω_n^k
 */
export function rootPower(n: number, k: number): Complex {
  const angle = (2 * Math.PI * k) / n;
  return fromPolar(1, angle);
}

/**
 * Verify that z is an nth root of unity (z^n ≈ 1)
 */
export function isRootOfUnity(z: Complex, n: number, epsilon: number = 1e-10): boolean {
  let power = complex(1);
  for (let i = 0; i < n; i++) {
    power = multiply(power, z);
  }
  return equals(power, complex(1), epsilon);
}

/**
 * Demonstrate the cancellation lemma: ω_{dn}^{dk} = ω_n^k
 */
export function verifyCancellationLemma(n: number, k: number, d: number): {
  left: Complex;
  right: Complex;
  equal: boolean;
} {
  const left = rootPower(d * n, d * k);
  const right = rootPower(n, k);
  return {
    left,
    right,
    equal: equals(left, right),
  };
}

/**
 * Demonstrate the halving lemma: (ω_n^k)^2 = ω_{n/2}^k
 * Squares of n roots of unity are (n/2) roots of unity (each appearing twice)
 */
export function verifyHalvingLemma(n: number): {
  original: Complex[];
  squared: Complex[];
  halvingRoots: Complex[];
  valid: boolean;
} {
  if (n % 2 !== 0) {
    throw new Error('n must be even for halving lemma');
  }

  const original = allRootsOfUnity(n);
  const squared = original.map(z => multiply(z, z));
  const halvingRoots = allRootsOfUnity(n / 2);

  // Check that squared roots match halving roots (each appears twice)
  let valid = true;
  for (const sq of squared) {
    const matches = halvingRoots.filter(hr => equals(sq, hr));
    if (matches.length === 0) {
      valid = false;
      break;
    }
  }

  return { original, squared, halvingRoots, valid };
}

/**
 * Demonstrate the summation lemma: Σ_{j=0}^{n-1} (ω_n^k)^j = 0 for k not divisible by n
 */
export function verifySummationLemma(n: number, k: number): {
  sum: Complex;
  expectedZero: boolean;
  isZero: boolean;
} {
  const omega = rootPower(n, k);
  let sum = complex(0);

  for (let j = 0; j < n; j++) {
    let power = complex(1);
    for (let p = 0; p < j; p++) {
      power = multiply(power, omega);
    }
    sum = add(sum, power);
  }

  const expectedZero = k % n !== 0;
  const isZero = magnitude(sum) < 1e-10;

  return { sum, expectedZero, isZero };
}

/**
 * Show why roots of unity make FFT work - the DFT matrix
 */
export function getDFTMatrix(n: number): Complex[][] {
  const matrix: Complex[][] = [];
  for (let j = 0; j < n; j++) {
    const row: Complex[] = [];
    for (let k = 0; k < n; k++) {
      row.push(rootPower(n, j * k));
    }
    matrix.push(row);
  }
  return matrix;
}
