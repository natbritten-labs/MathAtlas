/**
 * The rings ℤ[√−D] of numbers a + b√−D. In some of them factorisation into irreducibles is unique; in
 * others, such as ℤ[√−5], it is not, and arguments that quietly assume it break.
 */
import { gcdNumber } from '@/lib/abc/bigint';

export interface Quad {
  a: number;
  b: number;
}

export const quadNorm = (u: Quad, D: number): number => u.a * u.a + D * u.b * u.b;
export const quadMul = (u: Quad, v: Quad, D: number): Quad => ({ a: u.a * v.a - D * u.b * v.b, b: u.a * v.b + u.b * v.a });

function quadDivide(u: Quad, v: Quad, D: number): Quad | null {
  const n = quadNorm(v, D);
  const w = quadMul(u, { a: v.a, b: -v.b }, D);
  return n > 0 && w.a % n === 0 && w.b % n === 0 ? { a: w.a / n || 0, b: w.b / n || 0 } : null;
}

/** One of ±u: the one with a > 0, or a = 0 and b > 0. (For D > 1 the only units are ±1.) */
const tidy = (u: Quad): Quad => (u.a < 0 || (u.a === 0 && u.b < 0) ? { a: -u.a || 0, b: -u.b || 0 } : u);

/** Divisors of u up to sign, units and associates of u left out, in order of norm. */
export function properDivisors(u: Quad, D: number): Quad[] {
  const n = quadNorm(u, D);
  const out: Quad[] = [];
  for (let b = 0; D * b * b <= n; b++)
    for (let a = 0; a * a + D * b * b <= n; a++) {
      const m = a * a + D * b * b;
      if (m <= 1 || m >= n || n % m !== 0) continue;
      for (const v of b === 0 || a === 0 ? [{ a, b }] : [{ a, b }, { a, b: -b }]) if (quadDivide(u, v, D)) out.push(v);
    }
  return out.sort((s, t) => quadNorm(s, D) - quadNorm(t, D) || t.a - s.a || t.b - s.b);
}

export const isIrreducible = (u: Quad, D: number): boolean => quadNorm(u, D) > 1 && properDivisors(u, D).length === 0;

/**
 * Every factorisation of u into irreducibles, up to order and sign. D ≥ 2; the norm of u is capped
 * because the search tries every element of smaller norm.
 */
export function allFactorisations(u: Quad, D: number): Quad[][] {
  if (D < 2) throw new RangeError('D must be at least 2');
  if (quadNorm(u, D) > 40_000) throw new RangeError('number too large');
  const memo = new Map<string, Quad[][]>();
  const key = (v: Quad) => `${v.a},${v.b}`;
  const walk = (w: Quad): Quad[][] => {
    const t = tidy(w);
    const k = key(t);
    const known = memo.get(k);
    if (known) return known;
    const found = new Map<string, Quad[]>();
    const divisors = properDivisors(t, D);
    if (divisors.length === 0) found.set(k, [t]);
    for (const d of divisors) {
      if (!isIrreducible(d, D)) continue;
      for (const rest of walk(quadDivide(t, d, D)!)) {
        const list = [tidy(d), ...rest].sort((s, v) => quadNorm(s, D) - quadNorm(v, D) || v.a - s.a || v.b - s.b);
        found.set(list.map(key).join('|'), list);
      }
    }
    const result = [...found.values()];
    memo.set(k, result);
    return result;
  };
  return quadNorm(u, D) <= 1 ? [] : walk(u);
}

export function formatQuad({ a, b }: Quad, D: number): string {
  const s = Math.abs(b) === 1 ? `√−${D}` : `${Math.abs(b)}√−${D}`;
  if (b === 0) return String(a).replace('-', '−');
  if (a === 0) return b < 0 ? `−${s}` : s;
  return `${String(a).replace('-', '−')} ${b < 0 ? '−' : '+'} ${s}`;
}

export interface CubeCase {
  p: number;
  q: number;
  /** p² + Dq² = r³. */
  r: number;
  /** a + b√−D with cube p + q√−D, or null when there is none: Euler's step fails here. */
  root: Quad | null;
}

/** The cube root of p + q√−D inside ℤ[√−D], if there is one. Its norm must be r. */
function cubeRoot(p: number, q: number, r: number, D: number): Quad | null {
  for (let b = 0; D * b * b <= r; b++) {
    const a2 = r - D * b * b;
    const a = Math.round(Math.sqrt(a2));
    if (a * a !== a2) continue;
    for (const s of [1, -1]) for (const t of [1, -1]) {
      const [A, B] = [s * a, t * b];
      if (A * (A * A - 3 * D * B * B) === p && B * (3 * A * A - D * B * B) === q) return { a: A || 0, b: B || 0 };
    }
  }
  return null;
}

/**
 * Euler's step for n = 3 says: if p² + 3q² is a cube, with p and q coprime, then p + q√−3 is itself a
 * cube. This lists every coprime p, q ≥ 1 with p ≤ P, q ≤ Q and p² + Dq² a cube, and tests the claim.
 */
export function eulerStepCases(D: number, P: number, Q: number): CubeCase[] {
  const out: CubeCase[] = [];
  for (let q = 1; q <= Q; q++)
    for (let p = 1; p <= P; p++) {
      const s = p * p + D * q * q;
      const r = Math.round(Math.cbrt(s));
      if (r ** 3 !== s || gcdNumber(p, q) !== 1) continue;
      out.push({ p, q, r, root: cubeRoot(p, q, r, D) });
    }
  return out.sort((s, t) => s.r - t.r || s.q - t.q);
}
