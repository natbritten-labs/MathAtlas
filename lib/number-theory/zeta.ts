import { sieveOfEratosthenes } from './primes';

/**
 * Compute zeta(s) for real s > 1 via partial sums of the Dirichlet series.
 */
export function zetaReal(s: number, terms = 1000): number {
  let sum = 0;
  for (let n = 1; n <= terms; n++) {
    sum += Math.pow(n, -s);
  }
  return sum;
}

/**
 * Compute zeta(s) for complex s using the Dirichlet eta function acceleration.
 * eta(s) = (1 - 2^(1-s)) * zeta(s), and eta converges for Re(s) > 0.
 */
export function zetaComplex(
  s: { re: number; im: number },
  terms = 80
): { re: number; im: number } {
  // Partial sums of the Dirichlet eta function: eta(s) = sum (-1)^n / (n+1)^s
  // Then recover zeta via: zeta(s) = eta(s) / (1 - 2^(1-s))
  let etaRe = 0;
  let etaIm = 0;
  for (let n = 0; n < terms; n++) {
    const sign = n % 2 === 0 ? 1 : -1;
    // (n+1)^(-s) = exp(-s * ln(n+1))
    const logN = Math.log(n + 1);
    const magnitude = Math.exp(-s.re * logN);
    const angle = -s.im * logN;
    etaRe += sign * magnitude * Math.cos(angle);
    etaIm += sign * magnitude * Math.sin(angle);
  }

  // zeta(s) = eta(s) / (1 - 2^(1-s))
  // 2^(1-s) = exp((1-s) * ln(2))
  const log2 = Math.LN2;
  const powRe = (1 - s.re) * log2;
  const powIm = -s.im * log2;
  const twoMag = Math.exp(powRe);
  const twoAngle = powIm;
  // 1 - 2^(1-s)
  const denomRe = 1 - twoMag * Math.cos(twoAngle);
  const denomIm = -twoMag * Math.sin(twoAngle);

  // Complex division: (etaRe + i*etaIm) / (denomRe + i*denomIm)
  const denomNorm = denomRe * denomRe + denomIm * denomIm;
  if (denomNorm < 1e-15) return { re: NaN, im: NaN };

  return {
    re: (etaRe * denomRe + etaIm * denomIm) / denomNorm,
    im: (etaIm * denomRe - etaRe * denomIm) / denomNorm,
  };
}

/**
 * Euler product approximation for zeta(s) using the first `primeCount` primes.
 * Only valid for real s > 1.
 */
export function eulerProduct(s: number, primeCount = 100): number {
  const primes = sieveOfEratosthenes(primeCount * 15).slice(0, primeCount);
  let product = 1;
  for (const p of primes) {
    product *= 1 / (1 - Math.pow(p, -s));
  }
  return product;
}

/**
 * Step-by-step Euler product computation for animation.
 */
export function eulerProductSteps(
  s: number,
  primeCount = 30
): Array<{ prime: number; partialProduct: number }> {
  const primes = sieveOfEratosthenes(primeCount * 15).slice(0, primeCount);
  const steps: Array<{ prime: number; partialProduct: number }> = [];
  let product = 1;
  for (const p of primes) {
    product *= 1 / (1 - Math.pow(p, -s));
    steps.push({ prime: p, partialProduct: product });
  }
  return steps;
}

/**
 * First non-trivial zeros of zeta on the critical line (imaginary parts).
 * These are the t values where zeta(1/2 + it) = 0.
 */
export const ZETA_ZEROS: number[] = [
  14.134725, 21.022040, 25.010858, 30.424876, 32.935062,
  37.586178, 40.918719, 43.327073, 48.005151, 49.773832,
  52.970321, 56.446248, 59.347044, 60.831779, 65.112544,
  67.079811, 69.546402, 72.067158, 75.704691, 77.144840,
  79.337375, 82.910381, 84.735493, 87.425275, 88.809111,
  92.491899, 94.651344, 95.870634, 98.831194, 101.317851,
];

/**
 * Hardy Z-function: Z(t) = exp(i*theta(t)) * zeta(1/2 + it)
 * where theta is the Riemann-Siegel theta function.
 * Sign changes of Z(t) correspond to zeros of zeta on the critical line.
 * Uses a simplified computation suitable for visualization.
 */
export function hardyZFunction(t: number): number {
  // Riemann-Siegel theta function (Stirling approximation)
  const theta = -t / 2 * Math.log(Math.PI) + imLogGamma(0.25, t / 2);

  // Z(t) = 2 * sum_{n=1}^{N} cos(theta - t*log(n)) / sqrt(n) + remainder
  // This is the Riemann-Siegel formula, whose main sum must be truncated
  // at N = floor(sqrt(t / 2pi)) — summing further terms diverges and
  // introduces spurious sign changes.
  const a = Math.sqrt(t / (2 * Math.PI));
  const N = Math.floor(a);
  let sum = 0;
  for (let n = 1; n <= N; n++) {
    sum += Math.cos(theta - t * Math.log(n)) / Math.sqrt(n);
  }

  // First Riemann-Siegel correction term C0(p) * (t/2pi)^(-1/4)
  const p = a - N;
  const c0 = Math.cos(2 * Math.PI * (p * p - p - 1 / 16)) / Math.cos(2 * Math.PI * p);
  const remainder = (N % 2 === 0 ? -1 : 1) * Math.pow(t / (2 * Math.PI), -0.25) * c0;

  return 2 * sum + remainder;
}

/**
 * Imaginary part of log(Gamma(sigma + i*t)) via Stirling approximation.
 */
function imLogGamma(sigma: number, t: number): number {
  // Stirling: log Gamma(s) ~ (s - 1/2)log(s) - s + 0.5*log(2*pi)
  // Im part for s = sigma + it
  const r = Math.sqrt(sigma * sigma + t * t);
  const arg = Math.atan2(t, sigma);
  return (sigma - 0.5) * arg + t * Math.log(r) - t + 0; // simplified
}

/**
 * Logarithmic integral Li(x) = integral from 2 to x of dt/ln(t)
 * Computed by numerical integration (trapezoidal rule).
 */
export function logIntegral(x: number): number {
  if (x <= 2) return 0;
  const steps = Math.max(Math.ceil(x), 1000);
  const h = (x - 2) / steps;
  let sum = 0;
  for (let i = 0; i <= steps; i++) {
    const t = 2 + i * h;
    const val = 1 / Math.log(t);
    sum += i === 0 || i === steps ? val / 2 : val;
  }
  return sum * h;
}

/**
 * Simplified explicit formula: approximate pi(x) using a truncation of the
 * von Mangoldt explicit formula with the first few zeta zeros.
 * This is a pedagogical approximation, not numerically precise.
 */
export function explicitFormulaPartialSum(x: number, zeroCount: number): number {
  if (x <= 1) return 0;
  // Main term: Li(x)
  let sum = logIntegral(x);

  // Subtract contributions from zeros: each zero rho = 1/2 + i*gamma
  // contributes roughly -2 * Re(Li(x^rho)) ≈ -2 * x^(1/2) * cos(gamma * ln(x)) / (gamma * ln(x))
  const lnx = Math.log(x);
  const sqrtx = Math.sqrt(x);
  const zerosToUse = Math.min(zeroCount, ZETA_ZEROS.length);

  for (let i = 0; i < zerosToUse; i++) {
    const gamma = ZETA_ZEROS[i];
    sum -= 2 * sqrtx * Math.cos(gamma * lnx) / (gamma * lnx + 0.1);
  }

  return sum;
}
