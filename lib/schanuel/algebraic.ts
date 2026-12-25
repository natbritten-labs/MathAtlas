/**
 * Exact algebraic numbers of one handy kind: sums of fractions times square roots of whole numbers, with or
 * without i. That is the field Q(i, √2, √3, √5, …). A number is a map from the key 2d + (0 or 1) to a fraction,
 * where d is square-free and the last bit says whether there is a factor i.
 */
import { absBig, gcdBig, radd, R0, R1, rat, ratNumber, ratText, rmul, rneg, type Rat } from './rational';
import type { CBall, Reals } from './ball';

const B0 = BigInt(0);
const B1 = BigInt(1);
const B2 = BigInt(2);
const B100000 = BigInt(100000);

export type Alg = ReadonlyMap<number, Rat>;

export const A0: Alg = new Map();
export const algRat = (r: Rat): Alg => (r.n ? new Map([[2, r]]) : A0);
export const A1: Alg = algRat(R1);
export const AI: Alg = new Map([[3, R1]]);

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const LARGEST_ROOT = 1e7;
export class Beyond extends Error {}

export function primesOf(n: bigint): [bigint, number][] {
  const out: [bigint, number][] = [];
  let m = absBig(n);
  for (let p = B2; p * p <= m; p += p === B2 ? B1 : B2) {
    if (p > B100000) throw new Beyond('That whole number is too hard to factor here');
    let k = 0;
    while (m % p === B0) {
      m /= p;
      k++;
    }
    if (k) out.push([p, k]);
  }
  if (m > B1) out.push([m, 1]);
  return out;
}

/** √n for a whole number n ≥ 0, as a · √d. */
export function algRoot(r: Rat): Alg {
  if (!r.n) return A0;
  if (r.n < B0) return algMul(AI, algRoot(rneg(r)));
  // √(p/q) = √(pq) / q
  let outside = B1;
  let inside = B1;
  for (const [p, k] of primesOf(r.n * r.d)) {
    outside *= p ** BigInt(k >> 1);
    if (k & 1) inside *= p;
  }
  if (inside > BigInt(LARGEST_ROOT)) throw new Beyond('That square root is too large for this page');
  return new Map([[2 * Number(inside), rat(outside, r.d)]]);
}

export function algAdd(a: Alg, b: Alg): Alg {
  const out = new Map(a);
  for (const [k, v] of b) {
    const s = radd(out.get(k) ?? R0, v);
    if (s.n) out.set(k, s);
    else out.delete(k);
  }
  return out;
}
export const algScale = (a: Alg, r: Rat): Alg => (r.n ? new Map([...a].map(([k, v]) => [k, rmul(v, r)])) : A0);
export const algNeg = (a: Alg): Alg => algScale(a, rat(-1));
export function algMul(a: Alg, b: Alg): Alg {
  let out: Alg = A0;
  for (const [j, u] of a)
    for (const [k, v] of b) {
      const [d, e] = [j >> 1, k >> 1];
      const g = gcd(d, e);
      const inside = (d / g) * (e / g);
      if (inside > LARGEST_ROOT) throw new Beyond('Those square roots multiply to something too large for this page');
      const both = (j & 1) + (k & 1);
      const c = rmul(rmul(u, v), rat(both === 2 ? -g : g));
      out = algAdd(out, new Map([[2 * inside + (both & 1), c]]));
    }
  return out;
}
export function algInv(a: Alg): Alg {
  if (!a.size) throw new Error('Division by zero');
  if (a.size === 1) {
    const [[k, v]] = a;
    const d = k >> 1;
    // 1/(v√d) = √d/(vd), and 1/i = −i
    return new Map([[k, rat(k & 1 ? -v.d : v.d, v.n * BigInt(d))]]);
  }
  // Multiply by the conjugate that flips i, or one prime under the roots, until one term is left.
  const keys = [...a.keys()];
  let flips: (k: number) => boolean;
  if (keys.some((k) => k & 1) && keys.some((k) => !(k & 1))) flips = (k) => !!(k & 1);
  else {
    const p = keys.flatMap((k) => primesOf(BigInt(k >> 1))).map(([q]) => Number(q)).find((q) => keys.some((k) => (k >> 1) % q) && keys.some((k) => (k >> 1) % q === 0));
    flips = (k) => (k >> 1) % p! === 0;
  }
  const conj: Alg = new Map([...a].map(([k, v]) => [k, flips(k) ? rneg(v) : v]));
  return algMul(conj, algInv(algMul(a, conj)));
}

export const algKey = (a: Alg): string => [...a].sort(([j], [k]) => j - k).map(([k, v]) => `${v.n}/${v.d}r${k}`).join('+');
export const algEqual = (a: Alg, b: Alg): boolean => algKey(a) === algKey(b);
export const isRational = (a: Alg): Rat | null => (a.size === 0 ? R0 : a.size === 1 && a.has(2) ? a.get(2)! : null);
export const isReal = (a: Alg): boolean => [...a.keys()].every((k) => !(k & 1));

export function algBall(R: Reals, a: Alg): CBall {
  let out: CBall = R.complex(R.int(0));
  for (const [k, v] of a) {
    const root = R.mul(R.sqrt(R.int(k >> 1)), R.ratio(v.n, v.d));
    out = R.cadd(out, k & 1 ? { re: R.int(0), im: root } : R.complex(root));
  }
  return out;
}
export const algNumber = (a: Alg): number => [...a].reduce((s, [k, v]) => s + (k & 1 ? NaN : ratNumber(v) * Math.sqrt(k >> 1)), 0);

/** One term, without its sign: "√2", "3i", "√3/2", "1". */
export function rootText(k: number, v: Rat): string {
  const d = k >> 1;
  const top = absBig(v.n);
  const root = `${d > 1 ? `√${d}` : ''}${k & 1 ? 'i' : ''}`;
  const body = root ? `${top === B1 ? '' : top}${root}` : `${top}`;
  return v.d === B1 ? body : `${body}/${v.d}`;
}
export function algText(a: Alg): string {
  if (!a.size) return '0';
  if (isRational(a)) return ratText(isRational(a)!);
  return [...a].sort(([j], [k]) => j - k).map(([k, v], i) => `${v.n < B0 ? (i ? ' − ' : '−') : i ? ' + ' : ''}${rootText(k, v)}`).join('');
}
export { gcdBig };
