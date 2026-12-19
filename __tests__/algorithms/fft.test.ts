import { describe, it, expect } from 'vitest';
import {
  // Complex numbers
  complex,
  add,
  subtract,
  multiply,
  divide,
  conjugate,
  magnitude,
  phase,
  fromPolar,
  equals,
  formatComplex,

  // Roots of unity
  primitiveRoot,
  allRootsOfUnity,
  isRootOfUnity,
  verifyCancellationLemma,
  verifyHalvingLemma,
  verifySummationLemma,
  getDFTMatrix,

  // FFT
  fftRecursive,
  ifftRecursive,
  fftIterative,
  reverseBits,
  generateButterflyDiagram,
  dftNaive,

  // Convolution
  convolveNaive,
  convolveFFT,
  multiplyPolynomials,
  generateSignal,
  generateKernel,
  multiplyNTT,
  modPow,
} from '@/lib/algorithms/fft';

describe('Complex Number Operations', () => {
  it('creates complex numbers', () => {
    const z = complex(3, 4);
    expect(z.re).toBe(3);
    expect(z.im).toBe(4);
  });

  it('adds complex numbers', () => {
    const result = add(complex(1, 2), complex(3, 4));
    expect(result.re).toBe(4);
    expect(result.im).toBe(6);
  });

  it('subtracts complex numbers', () => {
    const result = subtract(complex(5, 3), complex(2, 1));
    expect(result.re).toBe(3);
    expect(result.im).toBe(2);
  });

  it('multiplies complex numbers', () => {
    // (1+2i)(3+4i) = 3 + 4i + 6i + 8i² = 3 + 10i - 8 = -5 + 10i
    const result = multiply(complex(1, 2), complex(3, 4));
    expect(result.re).toBe(-5);
    expect(result.im).toBe(10);
  });

  it('divides complex numbers', () => {
    // (4+2i)/(1+i) = (4+2i)(1-i)/2 = (4-4i+2i-2i²)/2 = (6-2i)/2 = 3-i
    const result = divide(complex(4, 2), complex(1, 1));
    expect(result.re).toBeCloseTo(3);
    expect(result.im).toBeCloseTo(-1);
  });

  it('conjugates complex numbers', () => {
    const result = conjugate(complex(3, 4));
    expect(result.re).toBe(3);
    expect(result.im).toBe(-4);
  });

  it('computes magnitude', () => {
    expect(magnitude(complex(3, 4))).toBe(5);
    expect(magnitude(complex(0, 1))).toBe(1);
  });

  it('computes phase', () => {
    expect(phase(complex(1, 0))).toBeCloseTo(0);
    expect(phase(complex(0, 1))).toBeCloseTo(Math.PI / 2);
    expect(phase(complex(-1, 0))).toBeCloseTo(Math.PI);
  });

  it('creates from polar form', () => {
    const z = fromPolar(1, Math.PI / 2);
    expect(z.re).toBeCloseTo(0);
    expect(z.im).toBeCloseTo(1);
  });

  it('checks equality', () => {
    expect(equals(complex(1, 2), complex(1, 2))).toBe(true);
    expect(equals(complex(1, 2), complex(1, 3))).toBe(false);
  });

  it('formats complex numbers', () => {
    expect(formatComplex(complex(3, 0))).toBe('3.00');
    expect(formatComplex(complex(0, 2))).toBe('2.00i');
    expect(formatComplex(complex(1, 2))).toBe('1.00 + 2.00i');
    expect(formatComplex(complex(1, -2))).toBe('1.00 - 2.00i');
  });
});

describe('Roots of Unity', () => {
  it('generates primitive nth root', () => {
    const omega4 = primitiveRoot(4);
    expect(omega4.re).toBeCloseTo(0);
    expect(omega4.im).toBeCloseTo(1);
  });

  it('generates all nth roots', () => {
    const roots = allRootsOfUnity(4);
    expect(roots).toHaveLength(4);
    // ω^0 = 1, ω^1 = i, ω^2 = -1, ω^3 = -i
    expect(roots[0].re).toBeCloseTo(1);
    expect(roots[0].im).toBeCloseTo(0);
    expect(roots[1].re).toBeCloseTo(0);
    expect(roots[1].im).toBeCloseTo(1);
    expect(roots[2].re).toBeCloseTo(-1);
    expect(roots[2].im).toBeCloseTo(0);
    expect(roots[3].re).toBeCloseTo(0);
    expect(roots[3].im).toBeCloseTo(-1);
  });

  it('verifies roots satisfy ω^n = 1', () => {
    for (const n of [2, 4, 8, 16]) {
      const roots = allRootsOfUnity(n);
      for (const root of roots) {
        expect(isRootOfUnity(root, n)).toBe(true);
      }
    }
  });

  it('verifies cancellation lemma', () => {
    const result = verifyCancellationLemma(4, 2, 2);
    expect(result.equal).toBe(true);
  });

  it('verifies halving lemma', () => {
    const result = verifyHalvingLemma(8);
    expect(result.valid).toBe(true);
    expect(result.halvingRoots).toHaveLength(4);
  });

  it('verifies summation lemma', () => {
    // Sum of (ω^k)^j for j=0..n-1 = 0 when k not divisible by n
    const result1 = verifySummationLemma(8, 1);
    expect(result1.expectedZero).toBe(true);
    expect(result1.isZero).toBe(true);

    // Sum = n when k divisible by n
    const result2 = verifySummationLemma(8, 0);
    expect(result2.expectedZero).toBe(false);
    expect(result2.isZero).toBe(false);
  });

  it('generates DFT matrix', () => {
    const matrix = getDFTMatrix(4);
    expect(matrix).toHaveLength(4);
    expect(matrix[0]).toHaveLength(4);
    // First row and column should all be 1 (ω^0 = 1)
    for (let i = 0; i < 4; i++) {
      expect(matrix[0][i].re).toBeCloseTo(1);
      expect(matrix[i][0].re).toBeCloseTo(1);
    }
  });
});

describe('FFT Algorithm', () => {
  it('computes FFT of simple input', () => {
    const input = [1, 2, 3, 4].map(x => complex(x));
    const result = fftRecursive(input);

    // Verify length preserved
    expect(result).toHaveLength(4);

    // First component is sum of all inputs
    expect(result[0].re).toBeCloseTo(10);
    expect(result[0].im).toBeCloseTo(0);
  });

  it('inverse FFT recovers original', () => {
    const original = [1, 2, 3, 4].map(x => complex(x));
    const transformed = fftRecursive(original);
    const recovered = ifftRecursive(transformed);

    for (let i = 0; i < original.length; i++) {
      expect(recovered[i].re).toBeCloseTo(original[i].re);
      expect(recovered[i].im).toBeCloseTo(original[i].im);
    }
  });

  it('iterative FFT matches recursive', () => {
    const input = [1, 2, 3, 4, 5, 6, 7, 8].map(x => complex(x));
    const recursive = fftRecursive(input);
    const iterative = fftIterative(input);

    for (let i = 0; i < input.length; i++) {
      expect(iterative[i].re).toBeCloseTo(recursive[i].re);
      expect(iterative[i].im).toBeCloseTo(recursive[i].im);
    }
  });

  it('FFT matches naive DFT', () => {
    const input = [1, 2, 3, 4].map(x => complex(x));
    const fftResult = fftRecursive(input);
    const dftResult = dftNaive(input);

    for (let i = 0; i < input.length; i++) {
      expect(fftResult[i].re).toBeCloseTo(dftResult[i].re);
      expect(fftResult[i].im).toBeCloseTo(dftResult[i].im);
    }
  });

  it('reverses bits correctly', () => {
    expect(reverseBits(0, 3)).toBe(0);  // 000 -> 000
    expect(reverseBits(1, 3)).toBe(4);  // 001 -> 100
    expect(reverseBits(2, 3)).toBe(2);  // 010 -> 010
    expect(reverseBits(3, 3)).toBe(6);  // 011 -> 110
    expect(reverseBits(4, 3)).toBe(1);  // 100 -> 001
  });

  it('generates butterfly diagram', () => {
    const butterflies = generateButterflyDiagram(8);
    // 8-element FFT has 3 stages, 4 butterflies per stage = 12 total
    expect(butterflies).toHaveLength(12);

    // Check stage distribution
    const stage1 = butterflies.filter(b => b.stage === 1);
    const stage2 = butterflies.filter(b => b.stage === 2);
    const stage3 = butterflies.filter(b => b.stage === 3);
    expect(stage1).toHaveLength(4);
    expect(stage2).toHaveLength(4);
    expect(stage3).toHaveLength(4);
  });
});

describe('Convolution', () => {
  it('naive convolution works', () => {
    const result = convolveNaive([1, 2, 3], [1, 1]);
    // (1 + 2x + 3x²)(1 + x) = 1 + 3x + 5x² + 3x³
    expect(result).toEqual([1, 3, 5, 3]);
  });

  it('FFT convolution matches naive', () => {
    const a = [1, 2, 3, 4];
    const b = [1, 1, 1];

    const naive = convolveNaive(a, b);
    const fft = convolveFFT(a, b);

    expect(fft).toHaveLength(naive.length);
    for (let i = 0; i < naive.length; i++) {
      expect(fft[i]).toBeCloseTo(naive[i]);
    }
  });

  it('multiplies polynomials correctly', () => {
    // (1 + x)(1 + x) = 1 + 2x + x²
    const result = multiplyPolynomials([1, 1], [1, 1]);
    expect(result[0]).toBeCloseTo(1);
    expect(result[1]).toBeCloseTo(2);
    expect(result[2]).toBeCloseTo(1);
  });

  it('generates signals', () => {
    const sine = generateSignal('sine', 16);
    expect(sine).toHaveLength(16);

    const impulse = generateSignal('impulse', 16);
    expect(impulse.filter(x => x !== 0)).toHaveLength(1);
  });

  it('generates kernels', () => {
    const gaussian = generateKernel('gaussian', 5);
    expect(gaussian).toHaveLength(5);
    expect(gaussian.reduce((a, b) => a + b)).toBeCloseTo(1); // Normalized

    const boxcar = generateKernel('boxcar', 5);
    expect(boxcar).toHaveLength(5);
    expect(boxcar.every(x => x === 0.2)).toBe(true);
  });
});

describe('Number Theoretic Transform', () => {
  it('computes modular exponentiation', () => {
    expect(modPow(BigInt(2), BigInt(10), BigInt(1000))).toBe(BigInt(24));
    expect(modPow(BigInt(3), BigInt(5), BigInt(7))).toBe(BigInt(5));
  });

  it('NTT multiplication matches naive', () => {
    const a = [BigInt(1), BigInt(2), BigInt(3)];
    const b = [BigInt(1), BigInt(1)];

    const naive = convolveNaive([1, 2, 3], [1, 1]).map(x => BigInt(x));
    const nttResult = multiplyNTT(a, b);

    expect(nttResult).toHaveLength(naive.length);
    for (let i = 0; i < naive.length; i++) {
      expect(nttResult[i]).toBe(naive[i]);
    }
  });

  it('NTT is exact with no floating-point errors', () => {
    // Large coefficients that would lose precision with FFT
    const a = [BigInt(123456789), BigInt(987654321)];
    const b = [BigInt(111111111), BigInt(222222222)];

    const result = multiplyNTT(a, b);

    // Verify manually: (a0 + a1*x)(b0 + b1*x) = a0*b0 + (a0*b1 + a1*b0)*x + a1*b1*x²
    const p = BigInt(998244353);
    const expected0 = (BigInt(123456789) * BigInt(111111111)) % p;
    const expected1 = (BigInt(123456789) * BigInt(222222222) + BigInt(987654321) * BigInt(111111111)) % p;
    const expected2 = (BigInt(987654321) * BigInt(222222222)) % p;

    expect(result[0]).toBe(expected0);
    expect(result[1]).toBe(expected1);
    expect(result[2]).toBe(expected2);
  });
});
