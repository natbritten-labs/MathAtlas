/** Eisenstein series, integrals along paths, and exponentials of p-adic numbers. */
import { abs, add, cx, div, exp, mul, scale, sub, type Complex } from '@/lib/complex/arithmetic';

const B0 = BigInt(0);
const B1 = BigInt(1);

/* ------------------------------------------------------------ Ramanujan's three functions */

/** Γ(1/4) and Γ(1/3). */
export const GAMMA_QUARTER = 3.6256099082219083;
export const GAMMA_THIRD = 2.6789385347077476;

/** Ramanujan's P, Q, R (also written E₂, E₄, E₆) at a real q with |q| < 1, and the number of terms used. */
export function ramanujan(q: number): { P: number; Q: number; R: number; terms: number } {
  let [P, Q, R, n] = [0, 0, 0, 0];
  // Σ nᵏqⁿ/(1 − qⁿ) for k = 1, 3, 5
  for (n = 1; n < 4000; n++) {
    const t = q ** n / (1 - q ** n);
    P += n * t;
    Q += n ** 3 * t;
    R += n ** 5 * t;
    if (n ** 5 * Math.abs(t) < 1e-17) break;
  }
  return { P: 1 - 24 * P, Q: 1 + 240 * Q, R: 1 - 504 * R, terms: n };
}
/** The q that belongs to a point it, or 1/2 + it. */
export const nome = (t: number, half: boolean): number => (half ? -1 : 1) * Math.exp(-2 * Math.PI * t);

/* ------------------------------------------------------------ ∫ du/u */

/** ∫ du/u along a path of points, with the exact value of the logarithm replaced by a sum over N chords (midpoint rule). */
export function sumAlong(path: (s: number) => Complex, n: number): Complex {
  let out = cx(0);
  let from = path(0);
  for (let k = 1; k <= n; k++) {
    const to = path(k / n);
    out = add(out, div(sub(to, from), scale(add(from, to), 0.5)));
    from = to;
  }
  return out;
}
/** The path u = e^(sz) from 1 to e^z, with extra full turns round 0. */
export const spiral = (z: Complex, turns: number) => (s: number): Complex => exp(cx(s * z.re, s * (z.im + 2 * Math.PI * turns)));
/** A detour that starts and ends in the same places without going round 0. */
export function bent(path: (s: number) => Complex, bend: number): (s: number) => Complex {
  return (s) => {
    const u = path(s);
    const wobble = Math.exp(bend * Math.sin(Math.PI * s) * Math.sin(3 * Math.PI * s));
    return scale(u, wobble);
  };
}
export const gap = (a: Complex, b: Complex): number => abs(sub(a, b));
export { mul };

/* ------------------------------------------------------------ p-adic exponentials */

export const valuation = (n: bigint, p: bigint): number => {
  if (n === B0) return Infinity;
  let v = 0;
  while (n % p === B0) [n, v] = [n / p, v + 1];
  return v;
};
/** The number of factors p in n!. */
export const factorialValuation = (n: number, p: number): number => {
  let v = 0;
  for (let k = Math.floor(n / p); k; k = Math.floor(k / p)) v += k;
  return v;
};
const powMod = (b: bigint, e: bigint, m: bigint): bigint => {
  let out = B1;
  b %= m;
  for (; e; e >>= B1, b = (b * b) % m) if (e & B1) out = (out * b) % m;
  return out;
};
/**
 * e^x modulo p^digits for a whole number x with v(x) > 1/(p − 1), by adding up xⁿ/n!. Returns null if the series
 * does not converge.
 */
export function padicExp(x: bigint, p: number, digits: number): bigint | null {
  const P = BigInt(p);
  const v = valuation(x, P);
  if (v * (p - 1) <= 1) return null;
  const mod = P ** BigInt(digits);
  if (v === Infinity) return B1;
  const unit = x / P ** BigInt(v);
  let [sum, top, bottom] = [B0, B1, B1];
  // v(xⁿ/n!) ≥ n(v − 1/(p−1)), so from this n on nothing more is seen.
  const last = Math.ceil(digits / (v - 1 / (p - 1))) + 1;
  for (let n = 0; n <= last; n++) {
    if (n) {
      let m = BigInt(n);
      while (m % P === B0) m /= P;
      top = (((top * unit) % mod) + mod) % mod;
      bottom = (bottom * m) % mod;
    }
    const e = n * v - factorialValuation(n, p);
    if (e < digits) sum = (sum + ((P ** BigInt(e) * top) % mod) * powMod(bottom, (P - B1) * P ** BigInt(digits - 1) - B1, mod)) % mod;
  }
  return sum;
}
/** Base-p digits, the smallest place first. */
export function digitsBase(n: bigint, p: number, count: number): number[] {
  const P = BigInt(p);
  const mod = P ** BigInt(count);
  let m = ((n % mod) + mod) % mod;
  return Array.from({ length: count }, () => {
    const d = Number(m % P);
    m /= P;
    return d;
  });
}
