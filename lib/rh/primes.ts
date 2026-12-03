/**
 * Primes, counted: sieves and the arithmetic functions the Riemann Hypothesis
 * is about, the smooth approximations they are compared with, and the explicit
 * formula that rebuilds the primes from the zeros of the zeta function.
 */
import { zetaReal } from './zeta';

export const EULER_GAMMA = 0.5772156649015329;

/** Sieve of Eratosthenes: flags[n] = 1 exactly when n is prime, for 0 ≤ n ≤ limit. */
export function primeFlags(limit: number): Uint8Array {
  const flags = new Uint8Array(limit + 1).fill(1);
  flags[0] = 0;
  if (limit >= 1) flags[1] = 0;
  for (let p = 2; p * p <= limit; p++) {
    if (flags[p]) for (let m = p * p; m <= limit; m += p) flags[m] = 0;
  }
  return flags;
}

/** The primes up to `limit`, in order. */
export function primesUpTo(limit: number): number[] {
  const flags = primeFlags(limit);
  const out: number[] = [];
  for (let n = 2; n <= limit; n++) if (flags[n]) out.push(n);
  return out;
}

/** π(n) for every n up to `limit`: counts[n] is the number of primes ≤ n. */
export function primeCounts(limit: number): Uint32Array {
  const flags = primeFlags(limit);
  const counts = new Uint32Array(limit + 1);
  for (let n = 1; n <= limit; n++) counts[n] = counts[n - 1] + flags[n];
  return counts;
}

/**
 * The von Mangoldt function for every n up to `limit`: Λ(n) = ln p when n is a
 * power of the prime p, and 0 otherwise.
 */
export function vonMangoldt(limit: number): Float64Array {
  const out = new Float64Array(limit + 1);
  const flags = primeFlags(limit);
  for (let p = 2; p <= limit; p++) {
    if (!flags[p]) continue;
    const l = Math.log(p);
    for (let q = p; q <= limit; q *= p) out[q] = l;
  }
  return out;
}

/** Chebyshev's ψ(n) = Σ_{m ≤ n} Λ(m) for every n up to `limit`. */
export function chebyshevPsi(limit: number): Float64Array {
  const lambda = vonMangoldt(limit);
  const out = new Float64Array(limit + 1);
  for (let n = 1; n <= limit; n++) out[n] = out[n - 1] + lambda[n];
  return out;
}

/** The Möbius function μ(n) for every n up to `limit`. */
export function mobius(limit: number): Int8Array {
  const mu = new Int8Array(limit + 1).fill(1);
  const flags = primeFlags(limit);
  mu[0] = 0;
  for (let p = 2; p <= limit; p++) {
    if (!flags[p]) continue;
    for (let m = p; m <= limit; m += p) mu[m] = -mu[m] as -1 | 0 | 1;
    const square = p * p;
    for (let m = square; m <= limit; m += square) mu[m] = 0;
  }
  return mu;
}

/** Mertens' function M(n) = Σ_{m ≤ n} μ(m) for every n up to `limit`. */
export function mertens(limit: number): Int32Array {
  const mu = mobius(limit);
  const out = new Int32Array(limit + 1);
  for (let n = 1; n <= limit; n++) out[n] = out[n - 1] + mu[n];
  return out;
}

/** The sum of the divisors σ(n) for every n up to `limit`. */
export function divisorSums(limit: number): Float64Array {
  const out = new Float64Array(limit + 1);
  for (let d = 1; d <= limit; d++) for (let m = d; m <= limit; m += d) out[m] += d;
  return out;
}

/**
 * The exponential integral Ei(u) for u > 0 (principal value), from the series
 * γ + ln u + Σ uᵏ/(k·k!), which converges for every u.
 */
export function expIntegral(u: number): number {
  let sum = 0;
  let term = 1;
  for (let k = 1; k < 2000; k++) {
    term *= u / k;
    const add = term / k;
    sum += add;
    if (Math.abs(add) < 1e-17 * Math.abs(sum)) break;
  }
  return EULER_GAMMA + Math.log(Math.abs(u)) + sum;
}

/** The logarithmic integral li(x) = PV ∫₀ˣ dt/ln t = Ei(ln x), for x > 1. */
export function li(x: number): number {
  return expIntegral(Math.log(x));
}

/** The offset logarithmic integral Li(x) = ∫₂ˣ dt/ln t = li(x) − li(2). */
export function liFromTwo(x: number): number {
  return li(x) - 1.0451637801174927;
}

const zetaAtIntegers: number[] = [];

/**
 * Riemann's prime-counting approximation R(x) = Σ μ(n)/n · li(x^(1/n)),
 * evaluated by the Gram series 1 + Σ (ln x)ᵏ / (k · k! · ζ(k + 1)).
 */
export function riemannR(x: number): number {
  const l = Math.log(x);
  let sum = 1;
  let term = 1;
  for (let k = 1; k < 400; k++) {
    term *= l / k;
    if (zetaAtIntegers[k] === undefined) zetaAtIntegers[k] = k > 50 ? 1 : zetaReal(k + 1);
    const add = term / (k * zetaAtIntegers[k]);
    sum += add;
    if (add < 1e-16 * sum) break;
  }
  return sum;
}

/**
 * The contribution of the conjugate pair of zeros ½ ± iγ to the explicit
 * formula for ψ: −(x^ρ/ρ + conjugate) = −2 Re(x^ρ/ρ), a wave in ln x of
 * frequency γ and amplitude about 2√x/γ.
 */
export function zeroWave(x: number, gammaHeight: number, realPart = 0.5): number {
  const l = Math.log(x);
  const amplitude = Math.exp(realPart * l);
  const c = Math.cos(gammaHeight * l);
  const s = Math.sin(gammaHeight * l);
  // Re(e^(iγl)/(β + iγ)) = (β cos γl + γ sin γl)/(β² + γ²)
  return (-2 * amplitude * (realPart * c + gammaHeight * s)) / (realPart * realPart + gammaHeight * gammaHeight);
}

/**
 * The von Mangoldt explicit formula, truncated to the given zeros:
 *   ψ₀(x) = x − Σ_ρ x^ρ/ρ − ln 2π − ½ ln(1 − x^(−2)),
 * where ψ₀ takes the midpoint value at its jumps and the sum runs over zeros
 * in conjugate pairs, in order of height.
 */
export function psiFromZeros(x: number, zeroHeights: ArrayLike<number>, count = zeroHeights.length): number {
  let sum = x - Math.log(2 * Math.PI) - 0.5 * Math.log(1 - 1 / (x * x));
  for (let i = 0; i < count; i++) sum += zeroWave(x, zeroHeights[i]);
  return sum;
}

/**
 * ψ₀(x) exactly, for real x ≥ 1, from a table made by `chebyshevPsi`: at a
 * prime power it takes the average of the values on either side.
 */
export function psiMidpoint(table: Float64Array, x: number): number {
  const n = Math.floor(x);
  if (n < 1) return 0;
  if (x === n) return (table[n] + table[n - 1]) / 2;
  return table[n];
}
