/**
 * Fast Fourier Transform Implementation
 *
 * The FFT computes the Discrete Fourier Transform in O(n log n) instead of O(n²).
 * Key insight: Using roots of unity, we can recursively split the problem.
 */

import { Complex, complex, add, subtract, multiply } from './complex';
import { rootPower } from './roots-of-unity';
import { fftComplex } from '@/lib/fourier/fft';

/**
 * Basic (recursive) FFT - educational implementation
 */
export function fftRecursive(x: Complex[]): Complex[] {
  const n = x.length;

  if (n === 1) {
    return [x[0]];
  }

  if (n % 2 !== 0) {
    throw new Error('Length must be a power of 2');
  }

  // Split into even and odd indices
  const even = x.filter((_, i) => i % 2 === 0);
  const odd = x.filter((_, i) => i % 2 === 1);

  // Recursively compute FFT of halves
  const evenFFT = fftRecursive(even);
  const oddFFT = fftRecursive(odd);

  // Combine using butterfly operations
  const result: Complex[] = new Array(n);
  for (let k = 0; k < n / 2; k++) {
    const omega = rootPower(n, -k); // Use -k for forward FFT
    const t = multiply(omega, oddFFT[k]);
    result[k] = add(evenFFT[k], t);
    result[k + n / 2] = subtract(evenFFT[k], t);
  }

  return result;
}

/**
 * Inverse FFT
 */
export function ifftRecursive(X: Complex[]): Complex[] {
  const n = X.length;

  // Conjugate input
  const conjugated = X.map(z => ({ re: z.re, im: -z.im }));

  // Forward FFT
  const fftResult = fftRecursive(conjugated);

  // Conjugate and scale
  return fftResult.map(z => ({
    re: z.re / n,
    im: -z.im / n,
  }));
}

/**
 * Iterative (Cooley-Tukey) FFT. The butterflies themselves live in
 * lib/fourier/fft.ts, the atlas's single tested transform.
 */
export function fftIterative(x: Complex[]): Complex[] {
  if (!Number.isInteger(Math.log2(x.length))) {
    throw new Error('Length must be a power of 2');
  }
  return fftComplex(x);
}

/**
 * Reverse bits of a number
 */
export function reverseBits(num: number, bits: number): number {
  let result = 0;
  for (let i = 0; i < bits; i++) {
    result = (result << 1) | (num & 1);
    num >>= 1;
  }
  return result;
}

/**
 * Generate butterfly diagram data for visualization
 */
interface ButterflyOperation {
  stage: number;
  topIndex: number;
  bottomIndex: number;
  twiddleFactor: Complex;
  twiddleExponent: number;
}

export function generateButterflyDiagram(n: number): ButterflyOperation[] {
  const logN = Math.log2(n);
  if (!Number.isInteger(logN)) {
    throw new Error('n must be a power of 2');
  }

  const operations: ButterflyOperation[] = [];

  for (let s = 1; s <= logN; s++) {
    const m = Math.pow(2, s);

    for (let k = 0; k < n; k += m) {
      for (let j = 0; j < m / 2; j++) {
        const exponent = (n / m) * j;
        operations.push({
          stage: s,
          topIndex: k + j,
          bottomIndex: k + j + m / 2,
          twiddleFactor: rootPower(n, -exponent),
          twiddleExponent: exponent,
        });
      }
    }
  }

  return operations;
}

/**
 * DFT using naive O(n²) algorithm for comparison
 */
export function dftNaive(x: Complex[]): Complex[] {
  const n = x.length;
  const result: Complex[] = [];

  for (let k = 0; k < n; k++) {
    let sum = complex(0);
    for (let j = 0; j < n; j++) {
      const omega = rootPower(n, -k * j);
      sum = add(sum, multiply(x[j], omega));
    }
    result.push(sum);
  }

  return result;
}
