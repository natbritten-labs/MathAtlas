/**
 * Exceptional sets that can be seen. For a rule such as “a prime plus a square”, list the
 * whole numbers up to N that the rule misses.
 */
import { primeTable } from './partitions';

export type Rule = 'two-primes' | 'prime-square' | 'prime-twice-square' | 'prime-power-of-two';

export interface RuleInfo {
  name: string;
  /** Which numbers are asked for. */
  asks: string;
  first: number;
  step: number;
  skip?: (n: number) => boolean;
  /** What may be added to a prime. */
  extras: (N: number) => number[];
}

const isSquare = (n: number) => Number.isInteger(Math.sqrt(n));
const upTo = (N: number, f: (k: number) => number, from = 0): number[] => {
  const out: number[] = [];
  for (let k = from; f(k) <= N; k++) out.push(f(k));
  return out;
};

export const RULES: Record<Exclude<Rule, 'two-primes'>, RuleInfo> = {
  'prime-square': { name: 'a prime plus a square', asks: 'numbers above 1 that are not squares', first: 2, step: 1, skip: isSquare, extras: (N) => upTo(N, (k) => k * k) },
  'prime-twice-square': { name: 'a prime plus twice a square', asks: 'odd numbers above 1', first: 3, step: 2, extras: (N) => upTo(N, (k) => 2 * k * k) },
  'prime-power-of-two': { name: 'a prime plus a power of 2', asks: 'odd numbers above 1', first: 3, step: 2, extras: (N) => upTo(N, (k) => 2 ** k) },
};

/** The numbers ≤ N that the rule asks for and misses. */
export function exceptions(rule: Rule, N: number, table = primeTable(N)): number[] {
  const out: number[] = [];
  if (rule === 'two-primes') {
    next: for (let n = 4; n <= N; n += 2) {
      for (let p = 2; 2 * p <= n; p++) if (table[p] && table[n - p]) continue next;
      out.push(n);
    }
    return out;
  }
  const { first, step, skip, extras } = RULES[rule];
  const add = extras(N);
  next: for (let n = first; n <= N; n += step) {
    if (skip?.(n)) continue;
    for (const e of add) {
      if (e >= n) break;
      if (table[n - e]) continue next;
    }
    out.push(n);
  }
  return out;
}
