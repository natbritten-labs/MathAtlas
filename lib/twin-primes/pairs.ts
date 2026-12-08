/**
 * Twin pairs, residues and small gaps: the arithmetic behind Pairs of Primes.
 *
 * Every prime above 3 is 1 or 5 mod 6, since the other classes are divisible by 2 or 3. So a twin
 * pair (p, p + 2) with p > 3 must be (6n − 1, 6n + 1): the number between them is a multiple of 6.
 * Gaps between odd primes are even, and three numbers p, p + 2, p + 4 always include a multiple
 * of 3, so (3, 5, 7) is the only prime triple with gaps of 2: gap 2 is the smallest that can repeat.
 */
import { primeTable } from './sieve';

/** Twin pairs (smaller members) with lo ≤ p ≤ hi. */
export function twinPairsIn(lo: number, hi: number): number[] {
  const top = Math.max(0, Math.floor(hi));
  const table = primeTable(top + 2);
  const out: number[] = [];
  for (let p = Math.max(2, Math.ceil(lo)); p <= top; p++) if (table[p] && table[p + 2]) out.push(p);
  return out;
}

export type NumberKind = 'composite' | 'prime' | 'twin' | 'unit';

/** Classify 0..n: a twin is a prime p with p − 2 or p + 2 also prime. */
export function classify(n: number): NumberKind[] {
  const N = Math.max(0, Math.floor(n));
  const table = primeTable(N + 2);
  const out: NumberKind[] = new Array(N + 1);
  for (let k = 0; k <= N; k++) {
    if (k < 2) out[k] = 'unit';
    else if (!table[k]) out[k] = 'composite';
    else out[k] = (k >= 2 && table[k - 2]) || table[k + 2] ? 'twin' : 'prime';
  }
  return out;
}

/** Position of n on the Ulam spiral (1 at the origin, 2 to its right, then anticlockwise). */
export function ulamCoords(n: number): [number, number] {
  if (n <= 1) return [0, 0];
  const k = Math.ceil((Math.sqrt(n) - 1) / 2); // ring
  const side = 2 * k;
  const maxN = (2 * k + 1) ** 2;
  const d = maxN - n;
  if (d < side) return [k - d, -k];
  if (d < 2 * side) return [-k, -k + (d - side)];
  if (d < 3 * side) return [-k + (d - 2 * side), k];
  return [k, k - (d - 3 * side)];
}

export interface ResidueRow {
  residue: number;
  primes: number;
  /** Twin pairs (p, p + 2) with p in this class. */
  twinStarts: number;
  /** Shares a factor with the modulus, so holds at most one prime. */
  blocked: boolean;
}

function gcd(a: number, b: number): number {
  while (b) [a, b] = [b, a % b];
  return a;
}

/** How the primes and twin pairs up to N fall into the classes mod m. */
export function residueTable(m: number, N: number): ResidueRow[] {
  const M = Math.max(2, Math.floor(m));
  const top = Math.max(2, Math.floor(N));
  const table = primeTable(top + 2);
  const rows: ResidueRow[] = Array.from({ length: M }, (_, r) => ({ residue: r, primes: 0, twinStarts: 0, blocked: gcd(r, M) !== 1 }));
  for (let p = 2; p <= top; p++) {
    if (!table[p]) continue;
    rows[p % M].primes++;
    if (table[p + 2]) rows[p % M].twinStarts++;
  }
  return rows;
}

/** Residues r mod m for which r and r + 2 are both coprime to m: where twin pairs can start. */
export function twinResidues(m: number): number[] {
  const M = Math.max(2, Math.floor(m));
  const out: number[] = [];
  for (let r = 0; r < M; r++) if (gcd(r, M) === 1 && gcd(r + 2, M) === 1) out.push(r);
  return out;
}

/** Which of p, p + 2, p + 4 is divisible by 3 (as an offset 0, 2 or 4). */
export function tripleMultipleOfThree(p: number): 0 | 2 | 4 {
  const r = ((p % 3) + 3) % 3;
  return r === 0 ? 0 : r === 1 ? 2 : 4;
}
