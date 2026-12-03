/**
 * Convolution using FFT
 *
 * Convolution in time domain = pointwise multiplication in frequency domain
 * This is the key insight that makes FFT so useful.
 */

import { Complex, complex, multiply } from './complex';
import { fftIterative } from './fft';
import { fftComplex } from '@/lib/fourier/fft';

/**
 * Naive convolution O(n²)
 */
export function convolveNaive(a: number[], b: number[]): number[] {
  const n = a.length;
  const m = b.length;
  const result = new Array(n + m - 1).fill(0);

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      result[i + j] += a[i] * b[j];
    }
  }

  return result;
}

/**
 * FFT-based convolution O(n log n)
 */
export function convolveFFT(a: number[], b: number[]): number[] {
  const resultLength = a.length + b.length - 1;
  const n = Math.pow(2, Math.ceil(Math.log2(resultLength)));

  // Pad to power of 2
  const paddedA: Complex[] = a.map(x => complex(x));
  const paddedB: Complex[] = b.map(x => complex(x));

  while (paddedA.length < n) paddedA.push(complex(0));
  while (paddedB.length < n) paddedB.push(complex(0));

  // Transform to frequency domain
  const fftA = fftIterative(paddedA);
  const fftB = fftIterative(paddedB);

  // Pointwise multiply
  const fftProduct = fftA.map((a, i) => multiply(a, fftB[i]));

  // Transform back
  const result = fftComplex(fftProduct, true);

  // Extract real parts and trim to actual length
  return result.slice(0, resultLength).map(z => Math.round(z.re * 1e10) / 1e10);
}

/**
 * Polynomial multiplication using FFT
 * Coefficients are [a₀, a₁, a₂, ...] representing a₀ + a₁x + a₂x² + ...
 */
export function multiplyPolynomials(p: number[], q: number[]): number[] {
  return convolveFFT(p, q);
}

/**
 * Step-by-step convolution for visualization
 */
interface ConvolutionStep {
  step: number;
  name: string;
  description: string;
  data: {
    inputA?: Complex[];
    inputB?: Complex[];
    fftA?: Complex[];
    fftB?: Complex[];
    product?: Complex[];
    result?: Complex[];
  };
}

export function convolveWithSteps(a: number[], b: number[]): {
  result: number[];
  steps: ConvolutionStep[];
} {
  const steps: ConvolutionStep[] = [];
  const resultLength = a.length + b.length - 1;
  const n = Math.pow(2, Math.ceil(Math.log2(resultLength)));

  // Pad to power of 2
  const paddedA: Complex[] = a.map(x => complex(x));
  const paddedB: Complex[] = b.map(x => complex(x));

  while (paddedA.length < n) paddedA.push(complex(0));
  while (paddedB.length < n) paddedB.push(complex(0));

  steps.push({
    step: 1,
    name: 'Pad inputs',
    description: `Zero-pad both inputs to length ${n} (power of 2)`,
    data: { inputA: [...paddedA], inputB: [...paddedB] },
  });

  // Transform to frequency domain
  const fftA = fftIterative(paddedA);
  const fftB = fftIterative(paddedB);

  steps.push({
    step: 2,
    name: 'FFT of A',
    description: 'Transform first polynomial to frequency domain',
    data: { inputA: [...paddedA], fftA: [...fftA] },
  });

  steps.push({
    step: 3,
    name: 'FFT of B',
    description: 'Transform second polynomial to frequency domain',
    data: { inputB: [...paddedB], fftB: [...fftB] },
  });

  // Pointwise multiply
  const fftProduct = fftA.map((a, i) => multiply(a, fftB[i]));

  steps.push({
    step: 4,
    name: 'Pointwise multiply',
    description: 'Multiply corresponding frequency components',
    data: { fftA: [...fftA], fftB: [...fftB], product: [...fftProduct] },
  });

  // Transform back
  const ifftResult = fftComplex(fftProduct, true);

  steps.push({
    step: 5,
    name: 'Inverse FFT',
    description: 'Transform product back to coefficient domain',
    data: { product: [...fftProduct], result: [...ifftResult] },
  });

  const result = ifftResult.slice(0, resultLength).map(z => Math.round(z.re * 1e10) / 1e10);

  return { result, steps };
}

export function generateSignal(type: 'sine' | 'square' | 'triangle' | 'impulse', n: number): number[] {
  const signal: number[] = [];

  for (let i = 0; i < n; i++) {
    const t = i / n;
    switch (type) {
      case 'sine':
        signal.push(Math.sin(2 * Math.PI * t * 2));
        break;
      case 'square':
        signal.push(Math.sin(2 * Math.PI * t * 2) > 0 ? 1 : -1);
        break;
      case 'triangle':
        signal.push(2 * Math.abs(2 * (t * 2 % 1) - 1) - 1);
        break;
      case 'impulse':
        signal.push(i === Math.floor(n / 2) ? 1 : 0);
        break;
    }
  }

  return signal;
}

export function generateKernel(type: 'gaussian' | 'boxcar' | 'derivative', size: number): number[] {
  const kernel: number[] = [];
  const center = Math.floor(size / 2);

  switch (type) {
    case 'gaussian': {
      const sigma = size / 6;
      let sum = 0;
      for (let i = 0; i < size; i++) {
        const x = i - center;
        kernel.push(Math.exp(-(x * x) / (2 * sigma * sigma)));
        sum += kernel[i];
      }
      // Normalize
      return kernel.map(k => k / sum);
    }
    case 'boxcar':
      return new Array(size).fill(1 / size);
    case 'derivative':
      if (size < 3) return [1, -1];
      return [-1, 0, 1].map(x => x / 2);
  }
}

/**
 * Number Theoretic Transform (NTT) - FFT over finite fields
 * Used for exact integer arithmetic (no floating-point errors)
 */
export const NTT_PRIMES = [
  { p: 998244353, g: 3, maxN: 1 << 23 },  // Common competitive programming prime
  { p: 167772161, g: 3, maxN: 1 << 25 },
  { p: 469762049, g: 3, maxN: 1 << 26 },
];

export function modPow(base: bigint, exp: bigint, mod: bigint): bigint {
  let result = BigInt(1);
  base = base % mod;
  while (exp > BigInt(0)) {
    if (exp % BigInt(2) === BigInt(1)) {
      result = (result * base) % mod;
    }
    exp = exp / BigInt(2);
    base = (base * base) % mod;
  }
  return result;
}

function ntt(a: bigint[], p: bigint, g: bigint, inverse: boolean = false): bigint[] {
  const n = a.length;
  if (n === 1) return [a[0]];

  const logN = Math.log2(n);
  if (!Number.isInteger(logN)) {
    throw new Error('Length must be a power of 2');
  }

  // Bit-reverse copy
  const result = [...a];
  for (let i = 0; i < n; i++) {
    const j = reverseBitsNTT(i, logN);
    if (i < j) {
      [result[i], result[j]] = [result[j], result[i]];
    }
  }

  // Find primitive root of unity
  const orderN = (p - BigInt(1)) / BigInt(n);
  let omega_n = modPow(g, orderN, p);
  if (inverse) {
    omega_n = modPow(omega_n, p - BigInt(2), p); // Modular inverse
  }

  // Butterfly operations
  for (let s = 1; s <= logN; s++) {
    const m = 1 << s;
    const omega_m = modPow(omega_n, BigInt(n / m), p);

    for (let k = 0; k < n; k += m) {
      let omega = BigInt(1);
      for (let j = 0; j < m / 2; j++) {
        const t = (omega * result[k + j + m / 2]) % p;
        const u = result[k + j];
        result[k + j] = (u + t) % p;
        result[k + j + m / 2] = ((u - t) % p + p) % p;
        omega = (omega * omega_m) % p;
      }
    }
  }

  if (inverse) {
    const nInv = modPow(BigInt(n), p - BigInt(2), p);
    for (let i = 0; i < n; i++) {
      result[i] = (result[i] * nInv) % p;
    }
  }

  return result;
}

function reverseBitsNTT(num: number, bits: number): number {
  let result = 0;
  for (let i = 0; i < bits; i++) {
    result = (result << 1) | (num & 1);
    num >>= 1;
  }
  return result;
}

/**
 * Multiply large integers using NTT (exact, no floating-point errors)
 */
export function multiplyNTT(a: bigint[], b: bigint[], p: bigint = BigInt(998244353), g: bigint = BigInt(3)): bigint[] {
  const resultLen = a.length + b.length - 1;
  const n = 1 << Math.ceil(Math.log2(resultLen));

  // Pad to power of 2
  const paddedA = [...a, ...new Array(n - a.length).fill(BigInt(0))];
  const paddedB = [...b, ...new Array(n - b.length).fill(BigInt(0))];

  // Forward NTT
  const nttA = ntt(paddedA, p, g);
  const nttB = ntt(paddedB, p, g);

  // Pointwise multiply
  const nttProduct = nttA.map((x, i) => (x * nttB[i]) % p);

  // Inverse NTT
  const result = ntt(nttProduct, p, g, true);

  return result.slice(0, resultLen);
}
