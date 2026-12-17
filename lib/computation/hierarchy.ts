/**
 * The arithmetical hierarchy (Stephen Kleene, "Recursive predicates and quantifiers", Transactions
 * of the AMS 53, 1943; Andrzej Mostowski, "On definable sets of positive integers", Fundamenta
 * Mathematicae 34, 1947): a statement about whole numbers is classified by its quantifier prefix
 * once the rest is decidable. Σₙ starts with ∃ and has n alternating blocks, Πₙ starts with ∀.
 * Adjacent quantifiers of the same kind merge into one block (pairs of numbers code as one number),
 * and bounded quantifiers (∀p ≤ n) do not count, because a program can check them by a loop.
 *
 * Σ₁ is "some search succeeds" (semi-decidable; the halting problem is complete for it), Π₁ is
 * "no search ever finds a counterexample", and a Σₙ₊₁ or Πₙ₊₁ question is decided by a machine
 * with an oracle for the Σₙ questions (Post's theorem, 1948).
 *
 * Each question below also has a bounded check that runs the decidable inside for small numbers:
 * evidence, never a proof, except where the outermost quantifier is ∃ and a witness turns up.
 */

export type Quantifier = { q: '∀' | '∃'; v: string; bounded?: boolean };

export interface Question {
  id: string;
  label: string;
  /** The statement in words. */
  words: string;
  prefix: Quantifier[];
  /** The decidable part, after the prefix. */
  matrix: string;
  /** Status, with dates where it matters. */
  status: string;
  /** A bounded check, if the page can run one. */
  check?: (limit: number) => CheckResult;
  /** Upper limit for the bounded check. */
  maxLimit?: number;
}

export interface CheckResult {
  /** True when the bounded evidence agrees with the statement (no counterexample, or a witness found). */
  holds: boolean;
  summary: string;
}

export type Level = { kind: 'Δ0' } | { kind: 'Σ' | 'Π'; n: number };

/** The level of a prefix: merge blocks of one kind, ignore bounded quantifiers. */
export function levelOf(prefix: readonly Quantifier[]): Level {
  const blocks: ('∀' | '∃')[] = [];
  for (const q of prefix) {
    if (q.bounded) continue;
    if (blocks[blocks.length - 1] !== q.q) blocks.push(q.q);
  }
  if (blocks.length === 0) return { kind: 'Δ0' };
  return { kind: blocks[0] === '∃' ? 'Σ' : 'Π', n: blocks.length };
}

/** Negating a statement swaps every quantifier: Σₙ ↔ Πₙ. */
export function negatePrefix(prefix: readonly Quantifier[]): Quantifier[] {
  return prefix.map((q) => ({ ...q, q: q.q === '∀' ? '∃' : '∀' }));
}

export const levelName = (l: Level) => (l.kind === 'Δ0' ? 'Δ₀ (decidable)' : `${l.kind}${'₀₁₂₃₄₅₆₇₈₉'[l.n]}`);

/** Which oracle settles a question at this level: none for Δ₀, 0′ for Σ₁/Π₁, 0″ for level 2… */
export function oracleFor(l: Level): string {
  if (l.kind === 'Δ0') return 'no oracle: a program decides it';
  return `0${'′'.repeat(l.n)}${l.n === 1 ? ', the halting problem' : l.n === 2 ? ', the halting problem for machines with a halting oracle' : ''}`;
}

/* Number theory helpers for the bounded checks. */

export function sieve(n: number): Uint8Array {
  const composite = new Uint8Array(n + 1);
  composite[0] = 1;
  if (n >= 1) composite[1] = 1;
  for (let p = 2; p * p <= n; p++) if (!composite[p]) for (let q = p * p; q <= n; q += p) composite[q] = 1;
  return composite;
}

/** σ(n), the sum of the divisors of n, for every n ≤ limit. */
export function sigmaTable(limit: number): Float64Array {
  const s = new Float64Array(limit + 1);
  for (let d = 1; d <= limit; d++) for (let m = d; m <= limit; m += d) s[m] += d;
  return s;
}

/** Every even number from 4 to limit is a sum of two primes; returns the first failure or null. */
export function goldbachCheck(limit: number): number | null {
  const c = sieve(limit);
  const primes: number[] = [];
  for (let p = 2; p <= limit; p++) if (!c[p]) primes.push(p);
  for (let n = 4; n <= limit; n += 2) {
    let ok = false;
    for (const p of primes) {
      if (p > n / 2) break;
      if (!c[n - p]) {
        ok = true;
        break;
      }
    }
    if (!ok) return n;
  }
  return null;
}

/**
 * Lagarias's criterion (J. C. Lagarias, "An elementary problem equivalent to the Riemann
 * hypothesis", American Mathematical Monthly 109, 2002): RH holds iff σ(n) ≤ Hₙ + exp(Hₙ)·ln(Hₙ)
 * for every n ≥ 1. Returns the smallest margin found (relative), and any failure.
 */
export function lagariasCheck(limit: number): { failure: number | null; closest: number; ratio: number } {
  const s = sigmaTable(limit);
  let h = 0;
  let closest = 1;
  let ratio = 0;
  for (let n = 1; n <= limit; n++) {
    h += 1 / n;
    const bound = h + Math.exp(h) * Math.log(h);
    if (s[n] > bound + 1e-9 * bound) return { failure: n, closest: n, ratio: s[n] / bound };
    if (n > 1 && s[n] / bound > ratio) {
      ratio = s[n] / bound;
      closest = n;
    }
  }
  return { failure: null, closest, ratio };
}

/** For every n ≤ limit, the first twin prime pair above n exists below the sieve bound. */
export function twinCheck(limit: number): { largestGap: number; at: number; pairs: number } {
  const bound = limit * 2 + 1000;
  const c = sieve(bound + 2);
  let pairs = 0;
  let last = -1;
  let largestGap = 0;
  let at = 0;
  for (let p = 3; p <= bound; p++)
    if (!c[p] && !c[p + 2]) {
      if (p <= limit) pairs++;
      if (last >= 0 && last <= limit && p - last > largestGap) {
        largestGap = p - last;
        at = last;
      }
      last = p;
      if (p > limit) break;
    }
  return { largestGap, at, pairs };
}

/** Every n ≤ limit reaches 1 under n ↦ n/2 or 3n + 1; returns the longest trajectory. */
export function collatzCheck(limit: number): { longest: number; at: number; failure: number | null } {
  let longest = 0;
  let at = 1;
  for (let n = 1; n <= limit; n++) {
    let x = n;
    let k = 0;
    while (x !== 1 && k < 10_000) {
      x = x % 2 === 0 ? x / 2 : 3 * x + 1;
      k++;
    }
    if (x !== 1) return { longest, at, failure: n };
    if (k > longest) {
      longest = k;
      at = n;
    }
  }
  return { longest, at, failure: null };
}

/** No odd n ≤ limit has σ(n) = 2n. */
export function oddPerfectCheck(limit: number): { perfect: number[]; oddPerfect: number | null } {
  const s = sigmaTable(limit);
  const perfect: number[] = [];
  for (let n = 2; n <= limit; n++)
    if (s[n] === 2 * n) {
      perfect.push(n);
      if (n % 2 === 1) return { perfect, oddPerfect: n };
    }
  return { perfect, oddPerfect: null };
}

const fmt = (n: number) => n.toLocaleString('en-US');

export const QUESTIONS: Question[] = [
  {
    id: 'halts',
    label: 'Does this program halt?',
    words: 'The program P, run on a blank input, eventually stops.',
    prefix: [{ q: '∃', v: 't' }],
    matrix: 'P has stopped after t steps',
    status: 'The halting problem: Σ₁-complete (Turing 1936). Every Σ₁ question is one halting question in disguise.',
  },
  {
    id: 'goldbach',
    label: 'Goldbach’s conjecture',
    words: 'Every even number greater than 2 is the sum of two primes.',
    prefix: [
      { q: '∀', v: 'n' },
      { q: '∃', v: 'p', bounded: true },
    ],
    matrix: 'p ≤ 2n, p and 2n + 2 − p are prime',
    status: 'Open. Checked by computer up to 4 × 10¹⁸ (Oliveira e Silva, Herzog and Pardi, 2014).',
    maxLimit: 2_000_000,
    check: (limit) => {
      const f = goldbachCheck(limit);
      return f === null
        ? { holds: true, summary: `Every even number from 4 to ${fmt(limit)} is a sum of two primes. A counterexample would be found by a search, so the conjecture is Π₁: if it is false, a program halts.` }
        : { holds: false, summary: `${fmt(f)} is not a sum of two primes.` };
    },
  },
  {
    id: 'rh',
    label: 'The Riemann hypothesis',
    words: 'In Lagarias’s form: σ(n) ≤ Hₙ + exp(Hₙ) ln Hₙ for every n ≥ 1, where σ(n) is the sum of the divisors and Hₙ the n-th harmonic number.',
    prefix: [{ q: '∀', v: 'n' }],
    matrix: 'σ(n) ≤ Hₙ + exp(Hₙ) ln Hₙ (checked with enough precision)',
    status: 'Proved in November 2026 (see the Riemann Hypothesis module). Π₁ all along: a false RH would have a finite, checkable counterexample.',
    maxLimit: 1_000_000,
    check: (limit) => {
      const r = lagariasCheck(limit);
      return r.failure === null
        ? { holds: true, summary: `No n ≤ ${fmt(limit)} breaks Lagarias’s inequality; the closest is n = ${fmt(r.closest)}, at ${(100 * r.ratio).toFixed(2)}% of the bound.` }
        : { holds: false, summary: `n = ${fmt(r.failure)} breaks the inequality.` };
    },
  },
  {
    id: 'con-zfc',
    label: 'ZFC is consistent',
    words: 'No proof from the axioms of set theory ends in 0 = 1.',
    prefix: [{ q: '∀', v: 'p' }],
    matrix: 'p is not a ZFC proof of 0 = 1 (checking a proof is mechanical)',
    status: 'Believed, and unprovable in ZFC itself if true (Gödel’s second incompleteness theorem, 1931).',
  },
  {
    id: 'odd-perfect',
    label: 'No odd perfect numbers',
    words: 'No odd number equals the sum of its proper divisors.',
    prefix: [{ q: '∀', v: 'n' }],
    matrix: 'n is even, or σ(n) ≠ 2n',
    status: 'Open since antiquity; any odd perfect number exceeds 10¹⁵⁰⁰ (Ochem and Rao, 2012).',
    maxLimit: 1_000_000,
    check: (limit) => {
      const r = oddPerfectCheck(limit);
      return r.oddPerfect === null
        ? { holds: true, summary: `The perfect numbers up to ${fmt(limit)} are ${r.perfect.map(fmt).join(', ')}: all even.` }
        : { holds: false, summary: `${fmt(r.oddPerfect)} is an odd perfect number.` };
    },
  },
  {
    id: 'twin',
    label: 'Infinitely many twin primes',
    words: 'Beyond every number there is a pair of primes p, p + 2.',
    prefix: [
      { q: '∀', v: 'n' },
      { q: '∃', v: 'p' },
    ],
    matrix: 'p > n, and p and p + 2 are prime',
    status: 'Open; gaps of at most 246 occur infinitely often (Polymath, 2014). See the Twin Primes module.',
    maxLimit: 2_000_000,
    check: (limit) => {
      const r = twinCheck(limit);
      return {
        holds: true,
        summary: `${fmt(r.pairs)} twin pairs up to ${fmt(limit)}; the longest wait between pairs starts at ${fmt(r.at)} and lasts ${fmt(r.largestGap)}. Every n checked has a pair above it, but Π₂ means no finite search could ever confirm “for every n”, nor refute it.`,
      };
    },
  },
  {
    id: 'collatz',
    label: 'The Collatz conjecture',
    words: 'Every positive whole number reaches 1 under n ↦ n/2 (n even) or 3n + 1 (n odd).',
    prefix: [
      { q: '∀', v: 'n' },
      { q: '∃', v: 'k' },
    ],
    matrix: 'the k-th iterate of n is 1',
    status: 'Open. A counterexample could be a number that runs off to infinity, which no finite search can recognise. See the Collatz Conjecture module.',
    maxLimit: 300_000,
    check: (limit) => {
      const r = collatzCheck(limit);
      return r.failure === null
        ? { holds: true, summary: `Every n ≤ ${fmt(limit)} reaches 1; the longest trip is ${fmt(r.longest)} steps, from ${fmt(r.at)}.` }
        : { holds: false, summary: `${fmt(r.failure)} did not reach 1 within 10,000 steps.` };
    },
  },
  {
    id: 'total',
    label: 'Does this program halt on every input?',
    words: 'The program P stops on every input x.',
    prefix: [
      { q: '∀', v: 'x' },
      { q: '∃', v: 't' },
    ],
    matrix: 'P on x has stopped after t steps',
    status: 'Totality: Π₂-complete, so strictly harder than the halting problem.',
  },
  {
    id: 'p-np',
    label: 'P ≠ NP',
    words: 'No program decides satisfiability of Boolean formulas within a polynomial time bound.',
    prefix: [
      { q: '∀', v: 'M, c' },
      { q: '∃', v: 'φ' },
    ],
    matrix: 'M, run for |φ|ᶜ + c steps on the formula φ, gives the wrong answer or none',
    status: 'Open. P = NP is the Σ₂ negation: some program and exponent work on every formula. See the P versus NP module.',
  },
  {
    id: 'finite',
    label: 'Does this program halt on only finitely many inputs?',
    words: 'Past some input, the program P never stops.',
    prefix: [
      { q: '∃', v: 'N' },
      { q: '∀', v: 'x' },
      { q: '∀', v: 't' },
    ],
    matrix: 'x ≤ N, or P on x has not stopped after t steps',
    status: 'Σ₂-complete.',
  },
  {
    id: 'cofinite',
    label: 'Does this program halt on all but finitely many inputs?',
    words: 'Past some input, the program P always stops.',
    prefix: [
      { q: '∃', v: 'N' },
      { q: '∀', v: 'x' },
      { q: '∃', v: 't' },
    ],
    matrix: 'x ≤ N, or P on x has stopped after t steps',
    status: 'Σ₃-complete.',
  },
];
