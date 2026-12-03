/**
 * q-series: the power series in q = e^(2πiz) that modular forms are written in.
 *
 * A series is an array indexed by the exponent of q: s[n] is the coefficient
 * of qⁿ. Two flavours are provided. Plain numbers are fast and are exact for
 * the small coefficients of weight 1 and weight 2 forms. BigInt versions are
 * for weight 12 and beyond, where Ramanujan's τ(n) and the divisor sums
 * σ₁₁(n) overflow a double within a few hundred terms.
 */

import { smallestPrimeFactors } from './arith';

// ---------------------------------------------------------------------------
// Plain-number series
// ---------------------------------------------------------------------------

/**
 * The non-zero terms of Euler's product ∏ (1 − q^(d·n)) up to q^maxExp, from
 * the pentagonal number theorem: ∏ (1 − qⁿ) = Σ (−1)^k q^(k(3k−1)/2).
 */
export function pentagonalTerms(d: number, maxExp: number): Array<{ exp: number; sign: number }> {
  const terms: Array<{ exp: number; sign: number }> = [{ exp: 0, sign: 1 }];
  for (let k = 1; ; k++) {
    const sign = k % 2 === 0 ? 1 : -1;
    const e1 = (d * k * (3 * k - 1)) / 2;
    const e2 = (d * k * (3 * k + 1)) / 2;
    if (e1 > maxExp) break;
    terms.push({ exp: e1, sign });
    if (e2 <= maxExp) terms.push({ exp: e2, sign });
  }
  return terms;
}

/** Multiply a series in place by ∏ (1 − q^(d·n)). */
function mulByEuler(series: Float64Array, d: number): void {
  const maxExp = series.length - 1;
  const terms = pentagonalTerms(d, maxExp).slice(1);
  for (let n = maxExp; n >= 0; n--) {
    let acc = series[n];
    for (const { exp, sign } of terms) {
      if (exp > n) break;
      acc += sign * series[n - exp];
    }
    series[n] = acc;
  }
}

/** Divide a series in place by ∏ (1 − q^(d·n)). */
function divByEuler(series: Float64Array, d: number): void {
  const maxExp = series.length - 1;
  const terms = pentagonalTerms(d, maxExp).slice(1);
  for (let n = 0; n <= maxExp; n++) {
    let acc = series[n];
    for (const { exp, sign } of terms) {
      if (exp > n) break;
      acc -= sign * series[n - exp];
    }
    series[n] = acc;
  }
}

/** One factor η(d·z)^r of an eta quotient. */
export type EtaFactor = readonly [d: number, r: number];

/** The power of q in front of an eta quotient: Σ d·r / 24. */
function etaLeadingExponent(factors: readonly EtaFactor[]): number {
  return factors.reduce((acc, [d, r]) => acc + d * r, 0) / 24;
}

/**
 * q-expansion of the eta quotient ∏ η(d·z)^r, where η(z) = q^(1/24) ∏ (1 − qⁿ).
 * The leading power Σ d·r / 24 must be a whole number. Returns coefficients
 * up to q^maxExp.
 */
export function etaQuotient(factors: readonly EtaFactor[], maxExp: number): Float64Array {
  const shift = etaLeadingExponent(factors);
  if (!Number.isInteger(shift) || shift < 0) {
    throw new Error('The eta quotient must start at a non-negative whole power of q');
  }
  const out = new Float64Array(maxExp + 1);
  if (shift > maxExp) return out;
  const body = new Float64Array(maxExp - shift + 1);
  body[0] = 1;
  for (const [d, r] of factors) {
    for (let i = 0; i < Math.abs(r); i++) {
      if (r > 0) mulByEuler(body, d);
      else divByEuler(body, d);
    }
  }
  out.set(body, shift);
  return out;
}

/**
 * The partial products q^shift ∏_{n ≤ m} of an eta quotient for m = 0 … steps,
 * for showing an infinite product being multiplied out one factor at a time.
 * Coefficients of q^k are already final once k ≤ m·(smallest d) + shift.
 */
export function etaPartialProducts(
  factors: readonly EtaFactor[],
  maxExp: number,
  steps: number,
): Float64Array[] {
  const shift = etaLeadingExponent(factors);
  if (!Number.isInteger(shift) || shift < 0) {
    throw new Error('The eta quotient must start at a non-negative whole power of q');
  }
  const len = Math.max(0, maxExp - shift) + 1;
  let body = new Float64Array(len);
  body[0] = 1;
  const snapshot = () => {
    const out = new Float64Array(maxExp + 1);
    if (shift <= maxExp) out.set(body, shift);
    return out;
  };
  const frames = [snapshot()];
  for (let n = 1; n <= steps; n++) {
    for (const [d, r] of factors) {
      const e = d * n;
      if (e >= len) continue;
      for (let i = 0; i < Math.abs(r); i++) {
        const next = body.slice();
        if (r > 0) {
          for (let k = len - 1; k >= e; k--) next[k] = body[k] - body[k - e];
        } else {
          for (let k = e; k < len; k++) next[k] = next[k] + next[k - e];
        }
        body = next;
      }
    }
    frames.push(snapshot());
  }
  return frames;
}

/**
 * Extend values on primes to a multiplicative sequence a(1 … maxN), given
 * the rule for prime powers. `primePower(p, k, prev1, prev2)` receives
 * a(p^(k−1)) and a(p^(k−2)) and returns a(p^k).
 */
export function multiplicativeExtension(
  maxN: number,
  primePower: (p: number, k: number, prev1: number, prev2: number) => number,
): Float64Array {
  const a = new Float64Array(maxN + 1);
  if (maxN >= 1) a[1] = 1;
  const spf = smallestPrimeFactors(maxN);
  for (let n = 2; n <= maxN; n++) {
    const p = spf[n];
    let m = n;
    let k = 0;
    while (m % p === 0) {
      m /= p;
      k++;
    }
    if (m === 1) {
      const pk1 = n / p;
      const pk2 = k >= 2 ? pk1 / p : 0;
      a[n] = primePower(p, k, a[pk1], k >= 2 ? a[pk2] : 0);
    } else {
      a[n] = a[m] * a[n / m];
    }
  }
  return a;
}

// ---------------------------------------------------------------------------
// BigInt series, for level 1 forms of large weight
// ---------------------------------------------------------------------------

export type BigSeries = bigint[];

const B0 = BigInt(0);
const B1 = BigInt(1);

export function bigZeros(maxExp: number): BigSeries {
  return new Array<bigint>(maxExp + 1).fill(B0);
}

export function bigMul(a: BigSeries, b: BigSeries, maxExp: number): BigSeries {
  const out = bigZeros(maxExp);
  const na = Math.min(a.length, maxExp + 1);
  for (let i = 0; i < na; i++) {
    const ai = a[i];
    if (ai === B0) continue;
    const nb = Math.min(b.length, maxExp + 1 - i);
    for (let j = 0; j < nb; j++) {
      if (b[j] !== B0) out[i + j] += ai * b[j];
    }
  }
  return out;
}

export function bigAdd(a: BigSeries, b: BigSeries): BigSeries {
  const n = Math.max(a.length, b.length);
  const out = new Array<bigint>(n);
  for (let i = 0; i < n; i++) out[i] = (a[i] ?? B0) + (b[i] ?? B0);
  return out;
}

export function bigScale(a: BigSeries, c: bigint): BigSeries {
  return a.map((x) => x * c);
}

/** The divisor power sum σ_k(n) = Σ_{d | n} d^k, for n = 0 … maxN (entry 0 is 0). */
export function sigmaTable(k: number, maxN: number): bigint[] {
  const out = bigZeros(maxN);
  const kk = BigInt(k);
  for (let d = 1; d <= maxN; d++) {
    const dk = BigInt(d) ** kk;
    for (let m = d; m <= maxN; m += d) out[m] += dk;
  }
  return out;
}

/**
 * The Eisenstein series E_k = 1 + c_k Σ σ_(k−1)(n) qⁿ for the weights where
 * c_k is a whole number: E₄ (240), E₆ (−504), E₈ (480), E₁₀ (−264), E₁₄ (−24).
 */
export function eisenstein(k: 4 | 6 | 8 | 10 | 14, maxExp: number): BigSeries {
  const constants = { 4: 240, 6: -504, 8: 480, 10: -264, 14: -24 } as const;
  const c = BigInt(constants[k]);
  const out = sigmaTable(k - 1, maxExp).map((s) => s * c);
  out[0] = B1;
  return out;
}

/** Δ = q ∏ (1 − qⁿ)²⁴ = Σ τ(n) qⁿ, the discriminant cusp form of weight 12. */
export function deltaSeries(maxExp: number): BigSeries {
  const out = bigZeros(maxExp);
  if (maxExp < 1) return out;
  const len = maxExp; // exponents 0 … maxExp − 1 of ∏ (1 − qⁿ)²⁴
  // ∏ (1 − qⁿ)³ = Σ (−1)^k (2k + 1) q^(k(k+1)/2) (Jacobi), so cube → 8th power.
  const cube = new Array<bigint>(len).fill(B0);
  for (let k = 0; (k * (k + 1)) / 2 < len; k++) {
    cube[(k * (k + 1)) / 2] = BigInt((k % 2 === 0 ? 1 : -1) * (2 * k + 1));
  }
  const p6 = bigMul(cube, cube, len - 1);
  const p12 = bigMul(p6, p6, len - 1);
  const p24 = bigMul(p12, p12, len - 1);
  for (let n = 1; n <= maxExp; n++) out[n] = p24[n - 1];
  return out;
}

/** Ramanujan's τ(1 … maxN) (entry 0 is 0). */
export function ramanujanTau(maxN: number): bigint[] {
  return deltaSeries(maxN);
}

/**
 * The Hecke operator T_p on a level 1 form of weight k:
 * (T_p f)(n) = a(pn) + p^(k−1) a(n/p). The result is known up to
 * q^⌊maxExp / p⌋, where maxExp is the last exponent of the input.
 */
export function heckeOperator(f: BigSeries, p: number, weight: number): BigSeries {
  const maxExp = Math.floor((f.length - 1) / p);
  const pk = BigInt(p) ** BigInt(weight - 1);
  const out = bigZeros(maxExp);
  for (let n = 0; n <= maxExp; n++) {
    out[n] = f[p * n] + (n % p === 0 ? pk * f[n / p] : B0);
  }
  return out;
}
