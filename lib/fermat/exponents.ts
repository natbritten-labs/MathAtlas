/**
 * Which exponents matter. If n = m·d, a solution for n is a solution for d, because x^(md) = (x^m)^d.
 * Every n ≥ 3 is divisible by 4 or by an odd prime, so those exponents are enough.
 */
import { factorNumber, primesUpTo } from '@/lib/abc/factor';
import { irregularIndices } from './bernoulli';

export interface Milestone {
  year: number;
  who: string;
  what: string;
  /** Exponents 4 or odd primes (or 14) that are newly settled by year's end. */
  settles: (d: number) => boolean;
  source: string;
}

let regularCache: Set<number> | null = null;
function isRegularBelow1000(p: number): boolean {
  regularCache ??= new Set(primesUpTo(1000).filter((q) => q > 2 && irregularIndices(q).length === 0));
  return regularCache.has(p);
}

/**
 * When each exponent was settled. Sources: P. Ribenboim, 13 Lectures on Fermat's Last Theorem (1979);
 * L. Corry, “Fermat Meets SWAC” (IEEE Annals of the History of Computing, 2008); Wagstaff, Math. Comp. 32
 * (1978); Buhler, Crandall, Ernvall and Metsänkylä, Math. Comp. 61 (1993).
 */
export const MILESTONES: readonly Milestone[] = [
  { year: 1640, who: 'Pierre de Fermat', what: 'n = 4, by infinite descent on right triangles. The proof was printed in 1670; its date is not known exactly.', settles: (d) => d === 4, source: 'Observation on Diophantus, printed 1670' },
  { year: 1770, who: 'Leonhard Euler', what: 'n = 3. Claimed in a letter of 1753 and printed in 1770, with a gap that his other work can fill.', settles: (d) => d === 3, source: 'Vollständige Anleitung zur Algebra' },
  { year: 1825, who: 'Dirichlet and Legendre', what: 'n = 5. Dirichlet did one half in July, Legendre the other by September.', settles: (d) => d === 5, source: 'Ribenboim (1979)' },
  { year: 1832, who: 'Peter Gustav Lejeune Dirichlet', what: 'n = 14, on the way to 7, which he did not reach.', settles: (d) => d === 14, source: 'Journal für die reine und angewandte Mathematik 9' },
  { year: 1839, who: 'Gabriel Lamé', what: 'n = 7.', settles: (d) => d === 7, source: 'Ribenboim (1979)' },
  { year: 1850, who: 'Ernst Kummer', what: 'Every regular prime, announced in 1847 and printed in 1850: all the odd primes below 100 except 37, 59 and 67.', settles: (d) => isRegularBelow1000(d), source: 'Journal für die reine und angewandte Mathematik 40' },
  { year: 1857, who: 'Ernst Kummer', what: 'New criteria that cover 37, 59 and 67, so every exponent up to 100. The paper had gaps, repaired by Vandiver in the 1920s.', settles: (d) => d < 100, source: 'Ribenboim (1979)' },
  { year: 1937, who: 'Harry Vandiver', what: 'Every prime below 619, by hand and desk calculator with assistants; 587 and 617 needed extra work.', settles: (d) => d < 619, source: 'Corry (2008)' },
  { year: 1954, who: 'D. H. and Emma Lehmer, Vandiver', what: 'Every prime below 2,000, on the SWAC computer; Vandiver reached 2,521 the same year.', settles: (d) => d <= 2521, source: 'Proceedings of the National Academy of Sciences 40' },
  { year: 1978, who: 'Samuel Wagstaff', what: 'Every prime below 125,000.', settles: (d) => d < 125_000, source: 'Mathematics of Computation 32' },
  { year: 1993, who: 'Buhler, Crandall, Ernvall and Metsänkylä', what: 'Every prime below four million.', settles: (d) => d < 4_000_000, source: 'Mathematics of Computation 61' },
  { year: 1995, who: 'Andrew Wiles, with Richard Taylor', what: 'Every exponent.', settles: () => true, source: 'Annals of Mathematics 141' },
];

export interface Reduction {
  n: number;
  factors: [number, number][];
  /** 4 and the odd primes dividing n: any one of them settles n. */
  divisors: number[];
  /** The earliest milestone that settles n, and the divisor it uses. */
  first: { milestone: Milestone; divisor: number } | null;
}

/** The 4-or-odd-prime divisors of n, plus 14, which was settled before 7. */
function routes(n: number): number[] {
  const out = factorNumber(n)
    .map(([p]) => p)
    .filter((p) => p > 2);
  if (n % 4 === 0) out.unshift(4);
  return out;
}

export function reduceExponent(n: number): Reduction {
  const divisors = routes(n);
  const all = n % 14 === 0 ? [...divisors, 14] : divisors;
  let first: Reduction['first'] = null;
  for (const milestone of MILESTONES) {
    const divisor = all.find((d) => milestone.settles(d));
    if (divisor !== undefined) {
      first = { milestone, divisor };
      break;
    }
  }
  return { n, factors: factorNumber(n), divisors, first };
}

/** For each n from 3 to N, the index of the milestone that first settled it. */
export function settledTable(N: number): number[] {
  const out: number[] = [];
  for (let n = 3; n <= N; n++) {
    const r = reduceExponent(n);
    out.push(r.first ? MILESTONES.indexOf(r.first.milestone) : MILESTONES.length - 1);
  }
  return out;
}

/** Share of the exponents 3..N divisible by one of `settled`, and the limiting density ∏(1 − 1/d) predicts. */
export function coverage(settled: readonly number[], N: number): { covered: number; total: number; density: number } {
  let covered = 0;
  for (let n = 3; n <= N; n++) if (settled.some((d) => n % d === 0)) covered++;
  const density = 1 - settled.reduce((acc, d) => acc * (1 - 1 / d), 1);
  return { covered, total: Math.max(0, N - 2), density };
}
