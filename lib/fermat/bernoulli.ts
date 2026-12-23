/**
 * Bernoulli numbers, exactly and modulo a prime, and Kummer's test for regular primes: an odd prime p
 * is regular when it divides none of the numerators of B₂, B₄, …, B_{p−3}. Kummer proved in 1850 that
 * Fermat's Last Theorem holds for every regular exponent.
 */
import { ONE, ZERO, abs, gcd } from '@/lib/abc/bigint';

export interface Fraction {
  num: bigint;
  den: bigint;
}

/** B₀, B₂, …, B_{2K} as reduced fractions, from the tangent numbers (whole-number arithmetic only). */
export function evenBernoulli(K: number): Fraction[] {
  const out: Fraction[] = [{ num: ONE, den: ONE }];
  if (K < 1) return out;
  // Tangent numbers T₁ … T_K (Brent and Harvey's recurrence).
  const T: bigint[] = [ZERO, ONE];
  for (let k = 2; k <= K; k++) T[k] = BigInt(k - 1) * T[k - 1];
  for (let k = 2; k <= K; k++) for (let j = k; j <= K; j++) T[j] = BigInt(j - k) * T[j - 1] + BigInt(j - k + 2) * T[j];
  for (let k = 1; k <= K; k++) {
    const four = BigInt(4) ** BigInt(k);
    let num = BigInt(2 * k) * T[k];
    let den = four * (four - ONE);
    if (k % 2 === 0) num = -num;
    const g = gcd(abs(num), den);
    num /= g;
    den /= g;
    out.push({ num, den });
  }
  return out;
}

/** The denominator of B_{2k} by von Staudt and Clausen: the product of the primes q with q − 1 dividing 2k. */
export function vonStaudtDenominator(twoK: number): bigint {
  let d = ONE;
  for (let q = 2; q <= twoK + 1; q++) {
    if (twoK % (q - 1) !== 0) continue;
    let prime = true;
    for (let r = 2; r * r <= q; r++) if (q % r === 0) prime = false;
    if (prime) d *= BigInt(q);
  }
  return d;
}

function inverse(a: number, p: number): number {
  let [r0, r1, s0, s1] = [p, a % p, 0, 1];
  while (r1 !== 0) {
    const q = Math.floor(r0 / r1);
    [r0, r1] = [r1, r0 - q * r1];
    [s0, s1] = [s1, s0 - q * s1];
  }
  return ((s0 % p) + p) % p;
}

/**
 * B₂, B₄, …, B_{p−3} modulo an odd prime p (index k − 1 holds B_{2k}), by dividing the power series
 * of (x/2)·coth(x/2) = Σ B_{2k} x^{2k}/(2k)! modulo p. About p²/8 multiplications. p below 60,000.
 */
export function bernoulliModP(p: number): Int32Array {
  const K = (p - 3) / 2;
  if (K < 1) return new Int32Array(0);
  const fact = new Float64Array(2 * K + 2);
  fact[0] = 1;
  for (let i = 1; i < fact.length; i++) fact[i] = (fact[i - 1] * i) % p;
  const inv = new Float64Array(fact.length);
  inv[fact.length - 1] = inverse(fact[fact.length - 1], p);
  for (let i = fact.length - 1; i > 0; i--) inv[i - 1] = (inv[i] * i) % p;
  const quarter = inverse(4, p);
  const top = new Float64Array(K + 1);
  const bottom = new Float64Array(K + 1);
  for (let k = 0, w = 1; k <= K; k++, w = (w * quarter) % p) {
    top[k] = (w * inv[2 * k]) % p;
    bottom[k] = (w * inv[2 * k + 1]) % p;
  }
  // Products are below p², so this many can be added before reducing.
  const chunk = Math.max(1, Math.floor(2 ** 52 / (p * p)));
  const c = new Float64Array(K + 1);
  const out = new Int32Array(K);
  c[0] = 1;
  for (let k = 1; k <= K; k++) {
    let sum = 0;
    for (let j = 0, left = chunk; j < k; j++) {
      sum += c[j] * bottom[k - j];
      if (--left === 0) {
        sum %= p;
        left = chunk;
      }
    }
    c[k] = (((top[k] - sum) % p) + p) % p;
    out[k - 1] = (c[k] * fact[2 * k]) % p;
  }
  return out;
}

/** The even indices 2k ≤ p − 3 with p dividing the numerator of B_{2k}. Empty exactly when p is regular. */
export function irregularIndices(p: number): number[] {
  const out: number[] = [];
  bernoulliModP(p).forEach((b, i) => {
    if (b === 0) out.push(2 * (i + 1));
  });
  return out;
}

/** The heuristic share of irregular primes, 1 − e^(−1/2): each of about p/2 numerators is divisible with chance 1/p. */
export const IRREGULAR_SHARE = 1 - Math.exp(-0.5);

/** Expected share of primes with exactly r irregular pairs, by the same heuristic (Poisson with mean 1/2). */
export function expectedIndexShare(r: number): number {
  let f = 1;
  for (let i = 2; i <= r; i++) f *= i;
  return (Math.exp(-0.5) * 0.5 ** r) / f;
}
