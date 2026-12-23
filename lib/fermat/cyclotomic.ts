/**
 * Cyclotomic integers: whole-number combinations of the powers of ζ = e^(2πi/p). In them xᵖ + yᵖ
 * splits into p linear factors, which is where Lamé's proof of 1847 began. It assumed that these
 * numbers factor uniquely. That holds for p ≤ 19 and fails at p = 23.
 */
import { ONE, ZERO } from '@/lib/abc/bigint';
import { primitiveRoot } from './congruence';

/** c₀ + c₁ζ + … + c_{p−2}ζ^(p−2), reduced with 1 + ζ + … + ζ^(p−1) = 0. */
export type Cyclotomic = bigint[];

export function reduceCyclotomic(coefficients: readonly bigint[], p: number): Cyclotomic {
  const full: bigint[] = Array.from({ length: p }, () => ZERO);
  coefficients.forEach((c, i) => {
    full[i % p] += c;
  });
  const last = full[p - 1];
  return full.slice(0, p - 1).map((c) => c - last);
}

export function cycMul(u: Cyclotomic, v: Cyclotomic, p: number): Cyclotomic {
  const full: bigint[] = Array.from({ length: p }, () => ZERO);
  for (let i = 0; i < u.length; i++) {
    if (u[i] === ZERO) continue;
    for (let j = 0; j < v.length; j++) full[(i + j) % p] += u[i] * v[j];
  }
  return reduceCyclotomic(full, p);
}

/** Replace ζ by ζᵏ. */
export function conjugate(u: Cyclotomic, k: number, p: number): Cyclotomic {
  const full: bigint[] = Array.from({ length: p }, () => ZERO);
  u.forEach((c, i) => {
    full[(i * k) % p] += c;
  });
  return reduceCyclotomic(full, p);
}

/** The norm: the product of all p − 1 conjugates, a whole number. */
export function cycNorm(u: Cyclotomic, p: number): bigint {
  let product = reduceCyclotomic([ONE], p);
  for (let k = 1; k < p; k++) product = cycMul(product, conjugate(u, k, p), p);
  if (product.slice(1).some((c) => c !== ZERO)) throw new Error('norm is not a whole number');
  return product[0];
}

/** The partial products of (x + y)(x + ζy)…(x + ζ^(p−1)y), ending at the whole number xᵖ + yᵖ. */
export function lameProducts(x: number, y: number, p: number): Cyclotomic[] {
  const out: Cyclotomic[] = [];
  let product = reduceCyclotomic([ONE], p);
  for (let k = 0; k < p; k++) {
    const factor: bigint[] = Array.from({ length: p }, () => ZERO);
    factor[0] += BigInt(x);
    factor[k] += BigInt(y);
    product = cycMul(product, reduceCyclotomic(factor, p), p);
    out.push(product);
  }
  return out;
}

export function toComplex(u: Cyclotomic, p: number): [number, number] {
  let re = 0;
  let im = 0;
  u.forEach((c, i) => {
    const t = (2 * Math.PI * i) / p;
    re += Number(c) * Math.cos(t);
    im += Number(c) * Math.sin(t);
  });
  return [re, im];
}

/**
 * h⁻(p), the first factor of the class number of ℤ[ζₚ], from Kummer's formula
 * h⁻ = 2p ∏ (−½ B_{1,χ}) over the odd characters χ mod p. If it is more than 1, unique factorisation
 * fails. Rounded from floating point, which is exact for p < 100 (the tests check a published table).
 */
export function relativeClassNumber(p: number): number {
  if (p === 3) return 1;
  const g = primitiveRoot(p);
  const logs = new Int32Array(p);
  for (let i = 0, v = 1; i < p - 1; i++, v = (v * g) % p) logs[v] = i;
  let product = 2 * p;
  // Odd characters come in conjugate pairs χ_j, χ_{p−1−j}; when (p−1)/2 is odd, that one is real.
  const half = (p - 1) / 2;
  for (let j = 1; j <= half; j += 2) {
    let re = 0;
    let im = 0;
    for (let a = 1; a < p; a++) {
      const t = (2 * Math.PI * ((j * logs[a]) % (p - 1))) / (p - 1);
      re += a * Math.cos(t);
      im += a * Math.sin(t);
    }
    if (j === half) product *= -re / (2 * p);
    else product *= (re * re + im * im) / (4 * p * p);
  }
  return Math.round(product);
}

/**
 * A number of norm q in ℤ[ζ₂₃] would give whole numbers with u² + uv + 6v² = q. Returns such a pair,
 * or null, which proves that q (≡ 1 mod 23) is the norm of no element although it should split.
 */
export function normForm23(q: number): { u: number; v: number } | null {
  for (let v = 0; 23 * v * v <= 4 * q; v++) {
    const t = Math.round(Math.sqrt(4 * q - 23 * v * v));
    if (t * t === 4 * q - 23 * v * v && (t - v) % 2 === 0) return { u: (t - v) / 2, v };
  }
  return null;
}
