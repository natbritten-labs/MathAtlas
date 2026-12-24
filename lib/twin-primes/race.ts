/**
 * The race to bound prime gaps, 2013–2026, and the computations behind it.
 *
 * Each milestone proves (or claims) DHL[k, 2]: every admissible k-tuple has infinitely many
 * translates containing at least two primes. Applied to the narrowest admissible k-tuple, of width
 * H(k), that gives infinitely many gaps of at most H(k). Zhang used a cruder tuple: the k₀ consecutive
 * primes after k₀, which is admissible because none of its members is divisible by a prime ≤ k₀.
 *
 * Sources: Zhang, Annals of Mathematics 179 (2014), submitted 17 April 2013; Polymath8a, Algebra &
 * Number Theory 8 (2014), H = 4680 with k₀ = 632 (July 2013); Maynard, Annals 181 (2015), arXiv
 * November 2013, k = 105; Polymath8b, Research in the Mathematical Sciences 1 (2014), k = 50, and
 * k = 5 and 3 under the Elliott–Halberstam conjecture and its generalisation; Stadlmann, arXiv
 * 2608.31126 (31 August 2026), k = 49; Charton et al., preliminary draft of 3 September 2026, k = 45;
 * OpenAI, paper dated 30 August 2026, k = 40; Song and Yue, arXiv 2612.03693 (2 December 2026),
 * k = 38; Liu, jihaoliu.org/abs/2612.0029v6 (15 December 2026), k = 34. The 2026 papers were unrefereed on
 * 24 December 2026. Only the notable steps are drawn; CLAIMED_BOUNDS in status.ts lists every claim.
 */
import { createPrimeStream, primeTable, runPrimeStreamFor, type PrimeStream } from './sieve';

export type MilestoneStatus = 'proved' | 'preprint' | 'claim' | 'conditional';

export interface Milestone {
  id: string;
  who: string;
  when: string;
  /** Decimal year, for plotting. */
  year: number;
  k: number;
  bound: number;
  status: MilestoneStatus;
  note: string;
}

export const MILESTONES: readonly Milestone[] = [
  { id: 'zhang', who: 'Yitang Zhang', when: 'April 2013', year: 2013.29, k: 3_500_000, bound: 70_000_000, status: 'proved', note: 'The first finite bound. Zhang took the 3,500,000 consecutive primes after 3,500,000 as his tuple.' },
  { id: 'polymath8a', who: 'Polymath8a', when: 'July 2013', year: 2013.55, k: 632, bound: 4680, status: 'proved', note: 'Zhang’s method, optimised in public online, with Deligne’s bounds on exponential sums.' },
  { id: 'maynard', who: 'James Maynard (and Terence Tao)', when: 'November 2013', year: 2013.88, k: 105, bound: 600, status: 'proved', note: 'Multidimensional sieve weights, using only Bombieri–Vinogradov: M₁₀₅ > 4.' },
  { id: 'polymath8b', who: 'Polymath8b', when: 'April 2014', year: 2014.3, k: 50, bound: 246, status: 'proved', note: 'Maynard’s sieve refined and enlarged: M₅₀,₁/₂₅ > 4.0043. The published record.' },
  { id: 'stadlmann', who: 'Julia Stadlmann', when: '31 August 2026', year: 2026.66, k: 49, bound: 240, status: 'preprint', note: 'An unrefereed preprint combining Bombieri–Vinogradov with newer estimates for smooth moduli.' },
  { id: 'charton', who: 'Charton et al. (Axiom Math)', when: '3 September 2026', year: 2026.67, k: 45, bound: 212, status: 'claim', note: 'Built on Stadlmann’s method; a Lean certificate of the deduction, with the analytic estimates as hypotheses.' },
  { id: 'openai', who: 'OpenAI', when: 'paper dated 30 August 2026', year: 2026.66, k: 40, bound: 186, status: 'claim', note: 'Attributed to the model GPT-6 Astra; Lean proof conditional on three input axioms.' },
  { id: 'song-yue', who: 'Zhao Song and Song Yue', when: '2 December 2026', year: 2026.92, k: 38, bound: 176, status: 'claim', note: 'A 324-page arXiv preprint building on the earlier 2026 papers; no formal verification reported.' },
  { id: 'liu', who: 'Jihao Liu', when: '15 December 2026', year: 2026.96, k: 34, bound: 156, status: 'claim', note: 'The sixth version of a manuscript whose web page says no human has verified it. Several other December manuscripts claim bounds between 158 and 180.' },
];

/** The horizontal plot domain of the race chart. */
export const RACE_X_DOMAIN: [number, number] = [-0.4, 7.9];

// The 2026 band, in order of release (OpenAI's paper is dated 30 August but appeared on 3 September,
// with Axiom's draft).
const SLOT_2026: Record<string, number> = { stadlmann: 4.9, charton: 5.5, openai: 6.1, 'song-yue': 6.7, liu: 7.3 };

/** Where a milestone sits on the race chart: 2013–14 spread out by date, 2026 in its own band. */
export function racePlotX(m: Milestone): number {
  if (m.status === 'conditional') return m.id === 'eh' ? 2.8 : 4.0;
  if (m.year < 2020) return (m.year - 2013.2) * 4;
  return SLOT_2026[m.id] ?? RACE_X_DOMAIN[1] - 0.3;
}

export const CONDITIONAL: readonly Milestone[] = [
  { id: 'eh', who: 'Maynard (2013)', when: 'assuming Elliott–Halberstam', year: 2013.88, k: 5, bound: 12, status: 'conditional', note: 'M₅ > 2, and the narrowest admissible 5-tuple has width 12.' },
  { id: 'geh', who: 'Polymath8b (2014)', when: 'assuming generalised Elliott–Halberstam', year: 2014.3, k: 3, bound: 6, status: 'conditional', note: 'DHL[3, 2]: of n, n + 2, n + 6, two are prime infinitely often. The parity problem stops sieves at 6.' },
];

export interface ZhangTuple {
  k0: number;
  stream: PrimeStream;
  /** Number of primes > k0 seen so far. */
  taken: number;
  first: number;
  last: number;
  done: boolean;
}

/** Zhang's tuple: the k₀ consecutive primes after k₀. Its width is last − first. */
export function createZhangTuple(k0: number): ZhangTuple {
  const k = Math.max(2, Math.min(3_500_000, Math.floor(k0)));
  // p_n < n (log n + log log n) for n ≥ 6, and we need about π(k) + k primes.
  const n = 2 * k + 10;
  const bound = Math.ceil(n * (Math.log(n) + Math.log(Math.log(n)))) + 100;
  return { k0: k, stream: createPrimeStream(bound), taken: 0, first: 0, last: 0, done: false };
}

export function runZhangTupleFor(z: ZhangTuple, budgetMs: number): boolean {
  if (z.done) return false;
  const more = runPrimeStreamFor(z.stream, budgetMs, (p) => {
    if (z.taken >= z.k0 || p <= z.k0) return;
    if (z.taken === 0) z.first = p;
    z.taken++;
    z.last = p;
  });
  if (z.taken >= z.k0 || !more) z.done = true;
  return !z.done;
}

export interface TranslateCensus {
  /** histogram[m] = number of n ≤ N with exactly m primes among n + h. */
  histogram: number[];
  /** The translates with the most primes (n values), up to 10. */
  best: number[];
  bestCount: number;
}

/** For every n in 1..N, count how many of n + h₁, …, n + h_k are prime. */
export function translateCensus(tuple: readonly number[], N: number): TranslateCensus {
  const top = Math.max(1, Math.min(5_000_000, Math.floor(N)));
  const width = Math.max(0, ...tuple);
  const table = primeTable(top + width);
  const histogram = new Array(tuple.length + 1).fill(0);
  let best: number[] = [];
  let bestCount = -1;
  for (let n = 1; n <= top; n++) {
    let m = 0;
    for (const h of tuple) m += table[n + h];
    histogram[m]++;
    if (m > bestCount) {
      bestCount = m;
      best = [n];
    } else if (m === bestCount && best.length < 10) best.push(n);
  }
  return { histogram, best, bestCount };
}
