/** Finite fields as tables, the map x → xᵖ on them, and polynomials broken up modulo a prime. */
import { degree, polyDivMod, polyMod, polyMul, polyPowMod, reducePoly, type Poly } from '@/lib/langlands/polymod';

export interface Gf {
  p: number;
  n: number;
  q: number;
  /** A polynomial of degree n whose root γ has all other nonzero elements as its powers, constant term first. */
  modulus: Poly;
  /** γᵉ as a list of n digits, for e = 0, …, q − 2. */
  powers: number[][];
}
const made = new Map<string, Gf>();
export function gf(p: number, n: number): Gf {
  const key = `${p}^${n}`;
  if (made.has(key)) return made.get(key)!;
  const q = p ** n;
  for (let code = 1; ; code++) {
    const m = Array.from({ length: n }, (_, i) => Math.floor(code / p ** i) % p);
    if (!m[0]) continue;
    // Multiply by γ again and again; the polynomial is right when 1 comes back only at the end.
    const powers = [[1, ...new Array<number>(n - 1).fill(0)]];
    for (;;) {
      const a = powers[powers.length - 1];
      const top = a[n - 1];
      const b = a.map((_, i) => (((i ? a[i - 1] : 0) - top * m[i]) % p + p) % p);
      if (b[0] === 1 && b.slice(1).every((c) => !c)) break;
      powers.push(b);
      if (powers.length >= q) break;
    }
    if (powers.length === q - 1) { const f = { p, n, q, modulus: [...m, 1], powers }; made.set(key, f); return f; }
  }
}
/** The orbits of multiplication by pᵏ on the exponents 0, …, q − 2, which is what x → x^(pᵏ) does to the powers of γ. */
export function orbits(p: number, n: number, k = 1): number[][] {
  const m = p ** n - 1;
  const s = p ** k % m || m;
  const seen = new Uint8Array(m);
  const out: number[][] = [];
  for (let e = 0; e < m; e++) if (!seen[e]) { const o: number[] = []; for (let x = e; !seen[x]; x = (x * s) % m) { seen[x] = 1; o.push(x); } out.push(o); }
  return out;
}
/** The polynomial over the small field whose roots are one orbit of powers of γ. */
export function orbitPoly(F: Gf, orbit: readonly number[]): Poly {
  const { p, n, q } = F;
  const log = new Map(F.powers.map((v, e) => [v.join(), e]));
  const mul = (a: number[], e: number) => { if (a.every((c) => !c)) return a; return F.powers[(log.get(a.join())! + e) % (q - 1)]; };
  let c: number[][] = [F.powers[0]];
  const zero = new Array<number>(n).fill(0);
  for (const e of orbit) c = [...c, zero].map((_, i) => { const up = i ? c[i - 1] : zero; const by = i < c.length ? mul(c[i], e) : zero; return up.map((v, j) => (v - by[j] + p) % p); });
  if (c.some((v) => v.slice(1).some((d) => d))) throw new Error('Not over the small field');
  return c.map((v) => v[0]);
}
const mobius = (n: number): number => { let m = 1; for (let q = 2; q * q <= n; q++) if (n % q === 0) { n /= q; if (n % q === 0) return 0; m = -m; } return n > 1 ? -m : m; };
/** The number of monic irreducible polynomials of degree n modulo p. */
export function countIrreducible(p: number, n: number): number { let s = 0; for (let d = 1; d <= n; d++) if (n % d === 0) s += mobius(n / d) * p ** d; return s / n; }
export const divisors = (n: number) => Array.from({ length: n }, (_, i) => i + 1).filter((d) => n % d === 0);

/** The irreducible factors modulo a small prime, by trying divisors in order of degree. */
export function factorMod(f: readonly number[], p: number): Poly[] {
  let rest = reducePoly(f, p);
  const out: Poly[] = [];
  for (let d = 1; 2 * d <= degree(rest); ) {
    let hit = false;
    for (let code = 0; code < p ** d; code++) {
      const g = [...Array.from({ length: d }, (_, i) => Math.floor(code / p ** i) % p), 1];
      const { quotient, remainder } = polyDivMod(rest, g, p);
      if (!remainder.length) { out.push(g); rest = quotient; hit = true; break; }
    }
    if (!hit) d++;
  }
  if (degree(rest) > 0) { const { quotient } = polyDivMod(rest, [rest[rest.length - 1]], p); out.push(quotient); }
  return out;
}
/** x, xᵖ, x^(p²), … modulo an irreducible factor: its roots, each the p-th power of the one before. */
export function frobeniusWalk(g: Poly, p: number): Poly[] {
  const out: Poly[] = [polyMod([0, 1], g, p)];
  for (let k = 1; k < degree(g); k++) out.push(polyPowMod(out[k - 1], p, g, p));
  return out;
}
export const evalAt = (f: readonly number[], z: Poly, g: Poly, p: number): Poly => reducePoly([...f].reverse().reduce<Poly>((s, c) => { const t = polyMod(polyMul(s, z, p), g, p).slice(); t[0] = (((t[0] ?? 0) + c) % p + p) % p; return reducePoly(t, p); }, []), p);
