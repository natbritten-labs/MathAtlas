/** Sums of divisors: perfect and amicable numbers, aliquot sequences and Mersenne primes. */
import { factorB, sigmaB } from './big';

type Ending = 'one' | 'perfect' | 'amicable' | 'sociable' | 'too-big' | 'too-long' | 'too-hard';
export interface AliquotRun {
  terms: bigint[];
  ending: Ending;
  /** For a loop: the index it returns to. */
  back: number;
}

/** s(n): the divisors of n other than n itself, added up. Null if n could not be factored within the budget. */
export function aliquotSum(n: bigint, budget?: number): bigint | null {
  if (n <= 1) return BigInt(0);
  const f = factorB(n, budget);
  return f.left === BigInt(1) ? sigmaB(f) - n : null;
}

/** Follow n → s(n) until it ends, loops, or passes a limit. */
export function aliquotRun(start: bigint, { maxTerms = 300, maxDigits = 24, budget = 60_000 } = {}): AliquotRun {
  const run: AliquotRun = { terms: [start], ending: 'too-long', back: -1 };
  while (!extendRun(run, maxTerms, maxDigits, budget));
  return run;
}

/** Add one term in place; true when the run is over. */
export function extendRun(run: AliquotRun, maxTerms: number, maxDigits: number, budget: number): boolean {
  const last = run.terms[run.terms.length - 1];
  const end = (ending: Ending, back = -1) => {
    run.ending = ending;
    run.back = back;
    return true;
  };
  if (last <= BigInt(1)) return end('one');
  if (run.terms.length >= maxTerms) return end('too-long');
  if (last.toString().length > maxDigits) return end('too-big');
  const next = aliquotSum(last, budget);
  if (next === null) return end('too-hard');
  const back = run.terms.indexOf(next);
  if (back >= 0) {
    const loop = run.terms.length - back;
    return end(loop === 1 ? 'perfect' : loop === 2 ? 'amicable' : 'sociable', back);
  }
  run.terms.push(next);
  return false;
}

/** s(n) for every n up to `limit`, by adding each divisor to its multiples. */
export function aliquotTable(limit: number): Uint32Array {
  const s = new Uint32Array(limit + 1);
  for (let d = 1; 2 * d <= limit; d++) for (let m = 2 * d; m <= limit; m += d) s[m] += d;
  return s;
}

/** Lucas and Lehmer's test: 4, then square and subtract 2, modulo 2^p − 1. The last value is 0 exactly when 2^p − 1 is prime (p an odd prime). */
export function lucasLehmer(p: number): bigint[] {
  const m = (BigInt(1) << BigInt(p)) - BigInt(1);
  const out = [BigInt(4) % m];
  while (out.length < p - 1) {
    const s = out[out.length - 1];
    out.push((s * s - BigInt(2) + m) % m);
  }
  return out;
}

/** The exponents p of the known Mersenne primes 2^p − 1: https://www.mersenne.org/primes/, retrieved 25 December 2026. */
export const MERSENNE_EXPONENTS = [
  2, 3, 5, 7, 13, 17, 19, 31, 61, 89, 107, 127, 521, 607, 1279, 2203, 2281, 3217, 4253, 4423, 9689, 9941, 11213, 19937, 21701, 23209, 44497, 86243, 110503, 132049,
  216091, 756839, 859433, 1257787, 1398269, 2976221, 3021377, 6972593, 13466917, 20996011, 24036583, 25964951, 30402457, 32582657, 37156667, 42643801, 43112609,
  57885161, 74207281, 77232917, 82589933, 136279841,
] as const;

/**
 * One step of the test by folding. Since 2^p leaves 1 on division by 2^p − 1, the binary digits of s² above
 * the p-th can be cut off and added to the rest.
 */
export function foldSquare(s: bigint, p: number): { upper: bigint; lower: bigint; next: bigint } {
  const width = BigInt(p);
  const m = (BigInt(1) << width) - BigInt(1);
  const square = s * s;
  const [upper, lower] = [square >> width, square & m];
  return { upper, lower, next: (upper + lower - BigInt(2) + m) % m };
}
