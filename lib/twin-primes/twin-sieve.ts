/**
 * Sieving for twins.
 *
 * To find n with n and n + 2 both prime, strike out, for each prime p, the n with p | n and the n
 * with p | n + 2: two residue classes mod p (one when p = 2, since 0 and −2 agree). What survives
 * sieving by every p ≤ y is S(N, y) = #{n ≤ N : p ∤ n(n + 2) for all p ≤ y}. With y = √(N + 2),
 * the survivors above y are exactly the smaller members of the twin pairs.
 *
 * Legendre’s identity writes S(N, y) by inclusion–exclusion over the squarefree d built from the
 * primes up to y: S = Σ μ(d) A_d with A_d = #{n ≤ N : d | n(n + 2)}. A_d is ρ(d)N/d plus an error
 * of at most ρ(d), where ρ(d) = ∏ ρ(p), ρ(2) = 1, ρ(p) = 2. The main terms multiply out to
 * N ∏ (1 − ρ(p)/p); the errors can add up to 3^π(y), which swamps the main term once y is more than
 * a little larger than log N. Brun’s idea was to stop the inclusion–exclusion early: cutting it
 * after the d with an even number of prime factors gives an upper bound, after an odd number a lower
 * bound (the Bonferroni inequalities).
 */
import { primesUpTo } from '@/lib/abc/factor';
import { primeTable } from './sieve';

/** Number of residue classes struck by p: 1 for p = 2, 2 otherwise. */
export function rho(p: number): number {
  return p === 2 ? 1 : 2;
}

export type StrikeReason = 'n' | 'n+2' | 'both';

export interface SieveCell {
  n: number;
  /** The first prime that struck n, or 0 if it survives. */
  struckBy: number;
  reason?: StrikeReason;
}

/** Sieve 1..N by the given primes, in order. A cell survives if no prime divides n(n + 2); p itself is struck too. */
export function twinSieveCells(N: number, primes: readonly number[]): SieveCell[] {
  const M = Math.max(0, Math.floor(N));
  const cells: SieveCell[] = Array.from({ length: M }, (_, i) => ({ n: i + 1, struckBy: 0 }));
  for (const p of primes) {
    for (const c of cells) {
      if (c.struckBy) continue;
      const a = c.n % p === 0;
      const b = (c.n + 2) % p === 0;
      if (a || b) {
        c.struckBy = p;
        c.reason = a && b ? 'both' : a ? 'n' : 'n+2';
      }
    }
  }
  return cells;
}

/** S(N, y) by direct sieving: n ≤ N with no prime ≤ y dividing n(n + 2). */
export function sieveCount(N: number, y: number): number {
  const M = Math.max(0, Math.floor(N));
  const ps = primesUpTo(Math.floor(y));
  const keep = new Uint8Array(M + 1).fill(1);
  keep[0] = 0;
  for (const p of ps) {
    for (let n = p; n <= M; n += p) keep[n] = 0;
    for (let n = p - 2; n <= M; n += p) if (n >= 1) keep[n] = 0;
  }
  let s = 0;
  for (let n = 1; n <= M; n++) s += keep[n];
  return s;
}

/** The main term N ∏_{p ≤ y} (1 − ρ(p)/p). */
export function mainTerm(N: number, y: number): number {
  return primesUpTo(Math.floor(y)).reduce((acc, p) => acc * (1 - rho(p) / p), Math.max(0, N));
}

function residuesOf(primes: readonly number[]): number[] {
  // Residues r mod d = ∏ primes with d | r(r + 2), by the Chinese remainder theorem built up prime by prime.
  let mod = 1;
  let rs = [0];
  for (const p of primes) {
    const local = p === 2 ? [0] : [0, p - 2];
    const next: number[] = [];
    for (const r of rs) for (const t of local) {
      // Find x ≡ r (mod mod), x ≡ t (mod p).
      let x = r;
      while (x % p !== t) x += mod;
      next.push(x);
    }
    mod *= p;
    rs = next;
  }
  return rs;
}

/** A_d = #{1 ≤ n ≤ N : d | n(n + 2)}, exactly, for squarefree d given by its primes. */
export function exactAd(N: number, primes: readonly number[]): number {
  const d = primes.reduce((a, p) => a * p, 1);
  const M = Math.max(0, Math.floor(N));
  let total = 0;
  for (const r of residuesOf(primes)) {
    // n ≡ r (mod d), 1 ≤ n ≤ M.
    const first = r === 0 ? d : r;
    if (first <= M) total += Math.floor((M - first) / d) + 1;
  }
  return total;
}

export interface LegendreTerm {
  primes: number[];
  d: number;
  mu: 1 | -1;
  exact: number;
  main: number;
}

/** Every term of Legendre’s identity for the primes up to y (at most 12 primes, 4096 terms). */
export function legendreTerms(N: number, y: number): LegendreTerm[] {
  const ps = primesUpTo(Math.floor(y)).slice(0, 12);
  const out: LegendreTerm[] = [];
  const M = Math.max(0, Math.floor(N));
  for (let mask = 0; mask < 1 << ps.length; mask++) {
    const chosen = ps.filter((_, i) => mask & (1 << i));
    const d = chosen.reduce((a, p) => a * p, 1);
    const r = chosen.reduce((a, p) => a * rho(p), 1);
    out.push({ primes: chosen, d, mu: chosen.length % 2 ? -1 : 1, exact: exactAd(M, chosen), main: (r * M) / d });
  }
  return out;
}

export interface LegendreSummary {
  terms: number;
  /** Σ μ(d) A_d: equals the sieve count. */
  exactSum: number;
  /** Σ μ(d) ρ(d) N/d = the main term. */
  mainSum: number;
  /** Σ |A_d − ρ(d)N/d|: the total error the identity has to absorb. */
  errorSum: number;
  /** Σ ρ(d), the trivial bound on the error. */
  errorBound: number;
  /** Truncations: partial sums over d with at most k prime factors, k = 0..π(y). */
  truncations: number[];
}

export function legendreSummary(N: number, y: number): LegendreSummary {
  const terms = legendreTerms(N, y);
  const k = terms.reduce((m, t) => Math.max(m, t.primes.length), 0);
  const truncations = Array.from({ length: k + 1 }, (_, level) =>
    terms.filter((t) => t.primes.length <= level).reduce((s, t) => s + t.mu * t.exact, 0)
  );
  return {
    terms: terms.length,
    exactSum: terms.reduce((s, t) => s + t.mu * t.exact, 0),
    mainSum: terms.reduce((s, t) => s + t.mu * t.main, 0),
    errorSum: terms.reduce((s, t) => s + Math.abs(t.exact - t.main), 0),
    errorBound: terms.reduce((s, t) => s + t.primes.reduce((a, p) => a * rho(p), 1), 0),
    truncations,
  };
}

/** True twin pairs (p, p + 2) with y < p ≤ N: what the sieve to y = √(N + 2) leaves. */
export function twinPairsAbove(N: number, y: number): number {
  const M = Math.max(0, Math.floor(N));
  const t = primeTable(M + 2);
  let c = 0;
  for (let p = Math.floor(y) + 1; p <= M; p++) if (t[p] && t[p + 2]) c++;
  return c;
}

/** e^(−2γ)·4 ≈ 1.2609: how far the sieve main term at y = √x overshoots the Hardy–Littlewood count. */
export const MERTENS_OVERSHOOT = 4 * Math.exp(-2 * 0.5772156649015329);

export interface UpperBoundRow {
  year: number;
  who: string;
  /** Asymptotic upper bound for π₂(x) divided by the Hardy–Littlewood prediction; null for O(1). */
  factor: number | null;
}

/**
 * Asymptotic upper bounds π₂(x) ≲ c · 2C₂x/(log x)², from Table 1 of J. D. Lichtman, “A modification
 * of the linear sieve, and the count of twin primes”, Algebra & Number Theory 19:1 (2025), 1–38,
 * read 8 December 2026, plus Lichtman’s own Theorem 1.2. Years as in that table.
 */
export const UPPER_BOUND_HISTORY: readonly UpperBoundRow[] = [
  { year: 1919, who: 'Brun', factor: null },
  { year: 1947, who: 'Selberg', factor: 8 },
  { year: 1964, who: 'Pan', factor: 6 },
  { year: 1966, who: 'Bombieri and Davenport', factor: 4 },
  { year: 1978, who: 'Chen', factor: 3.9171 },
  { year: 1983, who: 'Fouvry and Iwaniec', factor: 34 / 9 },
  { year: 1984, who: 'Fouvry', factor: 64 / 17 },
  { year: 1986, who: 'Bombieri, Friedlander and Iwaniec', factor: 3.5 },
  { year: 1986, who: 'Fouvry and Grupp', factor: 3.454 },
  { year: 1990, who: 'Wu', factor: 3.418 },
  { year: 2003, who: 'Cai and Lu', factor: 3.406 },
  { year: 2004, who: 'Wu', factor: 3.39951 },
  { year: 2025, who: 'Lichtman', factor: 3.299565 },
];
