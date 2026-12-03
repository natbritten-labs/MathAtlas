/**
 * Fast Fourier Transform Implementation
 *
 * The FFT computes the Discrete Fourier Transform in O(n log n) instead of O(n²).
 * Key insight: Using roots of unity, we can recursively split the problem.
 */

import { Complex, complex, add, subtract, multiply } from './complex';
import { rootPower } from './roots-of-unity';
import { fftComplex } from '@/lib/fourier/fft';

interface FFTStep {
  level: number;
  operation: 'split' | 'combine' | 'butterfly';
  indices: number[];
  values: Complex[];
  description: string;
}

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
 * lib/fourier/fft.ts, the atlas's single tested transform; fftWithSteps
 * below replays the same stages one at a time for the butterfly stepper.
 */
export function fftIterative(x: Complex[]): Complex[] {
  if (!Number.isInteger(Math.log2(x.length))) {
    throw new Error('Length must be a power of 2');
  }
  return fftComplex(x);
}

/**
 * Bit-reverse permutation for iterative FFT
 */
function bitReverseCopy(x: Complex[]): Complex[] {
  const n = x.length;
  const logN = Math.log2(n);
  const result = new Array(n);

  for (let i = 0; i < n; i++) {
    const reversed = reverseBits(i, logN);
    result[reversed] = x[i];
  }

  return result;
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
 * Step-by-step FFT for educational purposes
 */
export function fftWithSteps(x: Complex[]): { result: Complex[]; steps: FFTStep[] } {
  const steps: FFTStep[] = [];
  const n = x.length;
  const logN = Math.log2(n);

  if (!Number.isInteger(logN)) {
    throw new Error('Length must be a power of 2');
  }

  // Initial bit-reverse
  const result = bitReverseCopy(x);
  steps.push({
    level: 0,
    operation: 'split',
    indices: Array.from({ length: n }, (_, i) => i),
    values: [...result],
    description: `Bit-reverse permutation: reorder input for iterative processing`,
  });

  // Butterfly stages
  for (let s = 1; s <= logN; s++) {
    const m = Math.pow(2, s);
    const omega_m = rootPower(m, -1);

    for (let k = 0; k < n; k += m) {
      let omega = complex(1);

      for (let j = 0; j < m / 2; j++) {
        const t = multiply(omega, result[k + j + m / 2]);
        const u = result[k + j];

        steps.push({
          level: s,
          operation: 'butterfly',
          indices: [k + j, k + j + m / 2],
          values: [u, result[k + j + m / 2], omega],
          description: `Butterfly: X[${k + j}] = ${formatValue(u)} + ω·${formatValue(result[k + j + m / 2])}, X[${k + j + m / 2}] = ${formatValue(u)} - ω·${formatValue(result[k + j + m / 2])}`,
        });

        result[k + j] = add(u, t);
        result[k + j + m / 2] = subtract(u, t);
        omega = multiply(omega, omega_m);
      }
    }

    steps.push({
      level: s,
      operation: 'combine',
      indices: Array.from({ length: n }, (_, i) => i),
      values: [...result],
      description: `Stage ${s} complete: merged ${n / m} groups of ${m} elements`,
    });
  }

  return { result, steps };
}

function formatValue(z: Complex): string {
  if (Math.abs(z.im) < 1e-10) {
    return z.re.toFixed(1);
  }
  return `(${z.re.toFixed(1)}${z.im >= 0 ? '+' : ''}${z.im.toFixed(1)}i)`;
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
