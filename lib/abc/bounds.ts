/**
 * What is proved about abc without assuming it.
 *
 * Upper bounds (all effective, with constants that are not small and not printed here):
 *   Stewart–Tijdeman (1986):  c < exp(K₁ · rad^15)
 *   Stewart–Yu (1991):        c < exp(K₂ · rad^(2/3 + ε))
 *   Stewart–Yu (2001):        c < exp(K₃ · rad^(1/3) · (log rad)³)
 * Lower bounds: Stewart–Tijdeman (1986) built infinitely many triples with
 *   c > rad · exp(k · √(log c) / log log c) for every k < 4; van Frankenhuysen (J. Number Theory 82, 2000)
 *   reached k = 6.068 and Curtis Bright (Canad. Math. Bull. 67, 2024; arXiv 2301.11056) k = 6.563.
 *
 * Everything is returned in logarithms, since the bounds themselves overflow any float.
 */
import { gcdNumber } from './bigint';

export type ProvedBound = 'ST1986' | 'SY1991' | 'SY2001';

export const PROVED_BOUNDS: readonly { id: ProvedBound; label: string; year: number }[] = [
  { id: 'ST1986', label: 'Stewart–Tijdeman 1986: rad^15', year: 1986 },
  { id: 'SY1991', label: 'Stewart–Yu 1991: rad^(2/3+ε)', year: 1991 },
  { id: 'SY2001', label: 'Stewart–Yu 2001: rad^(1/3)(log rad)³', year: 2001 },
];

/**
 * log log of the largest c the bound allows, as a function of log rad (natural logs), with the
 * unknown constant K entered as log K. For SY1991 the ε is taken as 0.01.
 */
export function logLogBound(id: ProvedBound, logRad: number, logK = 0): number {
  if (!(logRad > 0)) return Number.NaN;
  switch (id) {
    case 'ST1986':
      return logK + 15 * logRad;
    case 'SY1991':
      return logK + (2 / 3 + 0.01) * logRad;
    case 'SY2001':
      return logK + logRad / 3 + 3 * Math.log(logRad);
  }
}

/** log log c allowed by the conjecture c ≤ K·rad^(1+ε). */
export function logLogConjecture(logRad: number, epsilon: number, logK = 0): number {
  const v = logK + (1 + epsilon) * logRad;
  return v > 0 ? Math.log(v) : Number.NaN;
}

/** The lower-bound shape k·√(log c)/log log c (defined for c > e^e). */
export function lowerBoundShape(logC: number): number {
  if (!(logC > Math.E)) return Number.NaN;
  return Math.sqrt(logC) / Math.log(logC);
}

export const LOWER_BOUND_CONSTANTS = [
  { k: 4, label: 'k = 4, Stewart–Tijdeman 1986 (any k < 4)' },
  { k: 6.563, label: 'k = 6.563, Bright 2024' },
] as const;

/* ---------------- S-unit equations ---------------- */

export const S_CHOICES: readonly (readonly number[])[] = [
  [2, 3],
  [2, 3, 5],
  [2, 3, 5, 7],
  [2, 3, 5, 7, 11],
  [2, 3, 5, 7, 11, 13],
];

export const MAX_SMOOTH = 20_000;

/**
 * The numbers whose primes all lie in S, ascending: every one up to `cap`, or, if there are more
 * than MAX_SMOOTH of those, every one up to a smaller cap (the last element), so the list is
 * always complete up to its last element.
 */
export function smoothNumbers(S: readonly number[], cap: number): number[] {
  let limit = Math.min(Math.max(1, Math.floor(Number.isFinite(cap) ? cap : 1)), 1e15);
  for (;;) {
    const out: number[] = [];
    let overflow = false;
    const walk = (n: number, i: number) => {
      if (overflow) return;
      if (i === S.length) {
        out.push(n);
        if (out.length > 400_000) overflow = true;
        return;
      }
      for (let m = n; m <= limit; m *= S[i]) walk(m, i + 1);
    };
    walk(1, 0);
    if (!overflow) return out.sort((x, y) => x - y).slice(0, MAX_SMOOTH);
    limit = Math.floor(limit / 10);
  }
}

function maskOf(n: number, S: readonly number[]): number {
  let mask = 0;
  S.forEach((p, i) => {
    if (n % p === 0) mask |= 1 << i;
  });
  return mask;
}

function isSmoothAvoiding(n: number, S: readonly number[], avoid: number): boolean {
  for (let i = 0; i < S.length; i++) {
    if (avoid & (1 << i)) {
      if (n % S[i] === 0) return false;
      continue;
    }
    while (n % S[i] === 0) n /= S[i];
  }
  return n === 1;
}

export interface SUnitSolution {
  a: number;
  b: number;
  c: number;
}

export interface SUnitSearch {
  S: readonly number[];
  smooth: number[];
  masks: number[];
  /** Index into `smooth` of the next c. */
  nextC: number;
  solutions: SUnitSolution[];
  pairsChecked: number;
  done: boolean;
}

export function createSUnitSearch(S: readonly number[], cap: number): SUnitSearch {
  const smooth = smoothNumbers(S, cap);
  return { S, smooth, masks: smooth.map((n) => maskOf(n, S)), nextC: 0, solutions: [], pairsChecked: 0, done: smooth.length === 0 };
}

/**
 * Every coprime a + b = c with a < b and all three S-smooth. For each S-smooth c, try each S-smooth
 * a < c/2 coprime to c, and test whether b = c − a is S-smooth and coprime to both. Stops after
 * about `maxPairs` pairs (call again to continue).
 */
export function advanceSUnitSearch(s: SUnitSearch, maxPairs: number): void {
  const { smooth, masks, S } = s;
  let budget = Math.max(1, maxPairs);
  while (s.nextC < smooth.length && budget > 0) {
    const ci = s.nextC;
    const c = smooth[ci];
    const mc = masks[ci];
    for (let ai = 0; ai < ci; ai++) {
      const a = smooth[ai];
      if (2 * a >= c) break;
      if (masks[ai] & mc) continue;
      s.pairsChecked++;
      const b = c - a;
      if (isSmoothAvoiding(b, S, masks[ai] | mc) && gcdNumber(a, b) === 1) s.solutions.push({ a, b, c });
    }
    budget -= ci + 1;
    s.nextC++;
  }
  if (s.nextC >= smooth.length) s.done = true;
}

export function findSUnitSolutions(S: readonly number[], cap: number): SUnitSolution[] {
  const s = createSUnitSearch(S, cap);
  while (!s.done) advanceSUnitSearch(s, 1e7);
  return s.solutions;
}
