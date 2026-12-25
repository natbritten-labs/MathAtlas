/** Hermite's proof that e is transcendental, in Hilbert's form, and the pieces around it, with exact whole numbers. */
import { type Ball, NeedMoreDigits, Reals } from './ball';

const B0 = BigInt(0);
const B1 = BigInt(1);
const B100 = BigInt(100);

export type Poly = bigint[];

function polyMul(a: readonly bigint[], b: readonly bigint[]): Poly {
  const out = Array<bigint>(a.length + b.length - 1).fill(B0);
  for (let i = 0; i < a.length; i++) if (a[i]) for (let j = 0; j < b.length; j++) out[i + j] += a[i] * b[j];
  return out;
}
function polyPow(a: readonly bigint[], n: number): Poly {
  let [out, base]: [Poly, Poly] = [[B1], [...a]];
  for (let k = n; k; k >>= 1) {
    if (k & 1) out = polyMul(out, base);
    if (k > 1) base = polyMul(base, base);
  }
  return out;
}
/** p(x + k) */
function shift(p: readonly bigint[], k: bigint): Poly {
  const out = [...p];
  for (let i = 0; i < out.length; i++) for (let j = out.length - 2; j >= i; j--) out[j] += k * out[j + 1];
  return out;
}
/** ∫₀^∞ p(x) e^(−x) dx, a whole number, because x^k contributes k!. */
function againstDecay(p: readonly bigint[]): bigint {
  let [sum, f] = [B0, B1];
  p.forEach((c, k) => {
    if (k) f *= BigInt(k);
    sum += c * f;
  });
  return sum;
}
export function factorial(n: number): bigint {
  let f = B1;
  for (let k = 2; k <= n; k++) f *= BigInt(k);
  return f;
}

export const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73] as const;

export interface Squeeze {
  p: number;
  /** The whole-number side. */
  whole: bigint;
  /** whole mod p, from 0 to p − 1. */
  rest: number;
  /** The common factor J, itself a whole number: S·J = whole + leftover, where S = Σ aₖ eᵏ. */
  factor: bigint;
  /** S·J − whole, computed from digits of e. */
  leftover: number;
  /** An upper bound for |leftover| that uses no digits of e beyond e < 3. */
  bound: number;
  /** True once the bound is below 1 and p does not divide the whole number: then S cannot be 0. */
  decided: boolean;
}

const toNumberSafe = (R: Reals, b: Ball): number => {
  try {
    return R.toNumber(b);
  } catch (e) {
    if (e instanceof NeedMoreDigits) return 0;
    throw e;
  }
};

/** Largest size of x(x − 1)…(x − n) between 0 and n, rounded up. */
function hump(n: number): number {
  let best = 0;
  for (let i = 0; i <= 2000; i++) {
    let v = 1;
    for (let k = 0; k <= n; k++) v *= (n * i) / 2000 - k;
    best = Math.max(best, Math.abs(v));
  }
  return best * 1.001;
}

/** Hilbert's integral for a₀ + a₁e + … + aₙeⁿ with the prime p. */
export function squeeze(a: readonly number[], p: number): Squeeze {
  const n = a.length - 1;
  let f: Poly = Array<bigint>(p).fill(B0);
  f[p - 1] = B1;
  let g: Poly = [B1];
  for (let k = 1; k <= n; k++) g = polyMul(g, [BigInt(-k), B1]);
  f = polyMul(f, polyPow(g, p));
  const scale = factorial(p - 1);
  const factor = againstDecay(f) / scale;
  let whole = B0;
  a.forEach((c, k) => {
    if (c) whole += BigInt(c) * (againstDecay(shift(f, BigInt(k))) / scale);
  });
  const rest = Number(((whole % BigInt(p)) + BigInt(p)) % BigInt(p));
  const R = Reals.forDigits(String(factor).length + 220);
  const e = R.exp(R.int(1));
  let sum = R.int(0);
  for (let k = n; k >= 0; k--) sum = R.add(R.mul(sum, e), R.int(BigInt(a[k])));
  const leftover = toNumberSafe(R, R.sub(R.mul(sum, R.int(factor)), R.int(whole)));
  // |aₖ| eᵏ ∫₀^k |f| e^(−x) dx, where |f| ≤ hump^(p−1) · max|g| on the way
  const h = hump(n);
  let gMost = 0;
  for (let i = 0; i <= 2000; i++) {
    let v = 1;
    for (let k = 1; k <= n; k++) v *= (n * i) / 2000 - k;
    gMost = Math.max(gMost, Math.abs(v));
  }
  let logFactorial = 0;
  for (let k = 2; k < p; k++) logFactorial += Math.log(k);
  const size = a.reduce((s, c, k) => s + Math.abs(c) * k * 2.7183 ** k, 0);
  const bound = size ? Math.exp(Math.log(size * gMost * 1.001) + (p - 1) * Math.log(h) - logFactorial) : 0;
  return { p, whole, rest, factor, leftover, bound, decided: rest !== 0 && bound < 1 };
}

/** The n-th diagonal Padé fraction for eˣ: P(x) / P(−x), with whole-number coefficients and no common factor. */
export function pade(n: number): Poly {
  const c = Array.from({ length: n + 1 }, (_, k) => factorial(2 * n - k) / (factorial(k) * factorial(n - k)));
  const gcd = (a: bigint, b: bigint): bigint => (b ? gcd(b, a % b) : a);
  const g = c.reduce(gcd);
  return c.map((v) => v / g);
}
/** P(x)/P(−x) − eˣ and Taylor's sum of the same degree 2n − eˣ, as sizes (log10), at a fraction x = t/100. Null where the bottom is 0. */
export function padeErrors(n: number, t: number): { pade: number | null; taylor: number } {
  const R = new Reals(700);
  const x = R.ratio(BigInt(t), B100);
  const e = R.exp(x);
  const P = pade(n);
  const at = (y: Ball) => P.reduceRight((s, c) => R.add(R.mul(s, y), R.int(c)), R.int(0));
  const size = (b: Ball) => Math.log10(Math.abs(toNumberSafe(R, b)) || 1e-300);
  let [term, sum] = [R.int(1), R.int(1)];
  for (let k = 1; k <= 2 * n; k++) {
    term = R.div(R.mul(term, x), R.int(BigInt(k)));
    sum = R.add(sum, term);
  }
  const bottom = P.reduceRight((s, c, k) => s * BigInt(-t) + c * B100 ** BigInt(P.length - 1 - k), B0);
  return { pade: bottom === B0 ? null : size(R.sub(R.div(at(x), at(R.neg(x))), e)), taylor: size(R.sub(sum, e)) };
}

/** q!·e = whole + leftover, with the leftover between 1/(q + 1) and 1/q. */
export function factorialTimesE(q: number): { whole: bigint; leftover: number } {
  let [whole, term] = [B0, factorial(q)];
  for (let k = 0; k <= q; k++) {
    whole += term;
    term /= BigInt(k + 1);
  }
  let [leftover, t] = [0, 1];
  for (let k = q + 1; k < q + 30; k++) leftover += t /= k;
  return { whole, leftover };
}
