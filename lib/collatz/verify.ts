/**
 * Checking the conjecture by computer, and the tricks that make it fast.
 *
 * Starts are checked in increasing order, so a start n is done as soon as its orbit drops below n:
 * everything smaller already reaches 1. Two sieves then skip most starts without iterating at all.
 *
 *  - The 2ᵏ sieve. Write n = r + 2ᵏm with r = n mod 2ᵏ. For j ≤ k, Tʲ(n) = Tʲ(r) + 3^f·2^(k−j)·m,
 *    where f counts the odd steps among the first j (the lemma behind Terras's theorem). If for some
 *    j ≤ k this is below r + 2ᵏm for every m ≥ 1, the whole residue class drops within k steps and
 *    never needs checking beyond the first 2ᵏ numbers. Only the surviving classes are run.
 *    Counting by the leading coefficient alone (3^f < 2ʲ for some j ≤ k) gives OEIS A076227; for
 *    k ≤ 24 the exact test keeps exactly the same classes (checked in the tests).
 *  - The mod 3 sieve. T(2t + 1) = 3t + 2, and 2t + 1 < 3t + 2, so every n ≡ 2 (mod 3) is the
 *    successor of a smaller start, already checked (Barina 2025, Section 3.2).
 *
 * The verifier below uses Numbers while values stay below 2⁵³/3 and BigInt beyond, so it is exact.
 */

import { ONE, THREE, ZERO } from './core';

const SAFE = Math.floor((Number.MAX_SAFE_INTEGER - 1) / 3);

/**
 * The residues r mod 2ᵏ (k ≤ 24) that the sieve keeps: those for which no j ≤ k guarantees
 * Tʲ(n) < n for every n ≡ r with n ≥ 2ᵏ. `coefficientOnly` uses the weaker test 3^f < 2ʲ alone,
 * which is the count in OEIS A076227.
 */
export function sieveSurvivors(k: number, coefficientOnly = false): Uint32Array {
  if (!Number.isInteger(k) || k < 0 || k > 24) throw new RangeError('k must be from 0 to 24');
  const out: number[] = [];
  const pow3 = [1];
  for (let i = 1; i <= k; i++) pow3.push(pow3[i - 1] * 3);
  // Depth-first over residues, adding one binary digit at a time. State at depth j: r mod 2ʲ,
  // t = Tʲ(r) for the representative r, f = odd steps so far.
  const stack: [number, number, number, number][] = [[0, 0, 0, 0]]; // [r, j, t, f]
  while (stack.length) {
    const [r, j, t, f] = stack.pop() as [number, number, number, number];
    if (j === k) {
      out.push(r);
      continue;
    }
    for (const bit of [0, 1]) {
      const r1 = r + bit * 2 ** j;
      // T^j(r1) = T^j(r) + 3^f·bit; its parity decides step j + 1.
      const x = t + pow3[f] * bit;
      const odd = x % 2 === 1;
      const t1 = odd ? (3 * x + 1) / 2 : x / 2;
      const f1 = f + (odd ? 1 : 0);
      const j1 = j + 1;
      const coeffDrops = pow3[f1] < 2 ** j1;
      // Exact test for all n = r1 + 2^k m, m ≥ 1: T^{j1}(n) − n = (t1 − r1) + m·2^(k−j1)·(3^f1 − 2^j1) < 0.
      const drops = coefficientOnly ? coeffDrops : coeffDrops && t1 - r1 < 2 ** (k - j1) * (2 ** j1 - pow3[f1]);
      if (!drops) stack.push([r1, j1, t1, f1]);
    }
  }
  return Uint32Array.from(out.sort((a, b) => a - b));
}

/** The share of starts the sieves leave to iterate: (survivors mod 2ᵏ)/2ᵏ, times 2/3 with the mod 3 sieve. */
export function sievedShare(k: number, survivors: number, mod3 = false): number {
  return (survivors / 2 ** k) * (mod3 ? 2 / 3 : 1);
}

export type VerifyMode = 'full' | 'drop' | 'sieve';

export interface VerifyState {
  mode: VerifyMode;
  /** First start of the run. */
  start: number;
  /** All starts below this have been accounted for. */
  frontier: number;
  /** Starts actually iterated. */
  checked: number;
  /** Total steps of T taken. */
  steps: number;
  /** Largest value met, as a BigInt (orbits pass 2⁵³ only rarely). */
  peak: bigint;
  /** Start with the largest number of steps in this run, and that number. */
  longest: { n: number; steps: number };
  /** For the sieve: k, the surviving residues, and the position within the current block. */
  k: number;
  survivors: Uint32Array | null;
  index: number;
}

export function startVerify(mode: VerifyMode, start: number, k = 16): VerifyState {
  const kk = Math.max(1, Math.min(24, Math.floor(k)));
  // The sieve works on whole blocks of 2^k; start it at a block boundary at or below `start`.
  const block = 2 ** kk;
  const s = Math.max(1, Math.floor(start));
  const first = mode === 'sieve' ? Math.max(block, Math.floor(s / block) * block) : s;
  return {
    mode,
    start: first,
    frontier: first,
    checked: 0,
    steps: 0,
    peak: BigInt(first),
    longest: { n: first, steps: 0 },
    k: kk,
    survivors: mode === 'sieve' ? sieveSurvivors(kk) : null,
    index: 0,
  };
}

/**
 * T-steps for start n: to 1 (`toOne`) or until the orbit drops below n. Returns the steps and peak.
 * Gives up after `maxSteps` (never reached for n < 2⁷¹, which are all verified).
 */
export function runStart(n: number, toOne: boolean, maxSteps = 100_000): { steps: number; peak: number | bigint } {
  // 1 never drops below itself; its orbit is the cycle 1 → 2 → 1, so run it (and 2) to 1.
  const target = toOne || n <= 2 ? 2 : n;
  let x = n;
  let peak: number | bigint = n;
  let k = 0;
  while (x >= target && k < maxSteps) {
    if (x > SAFE) {
      let big = BigInt(x);
      const goal = BigInt(target);
      let bigPeak = BigInt(peak as number);
      while (big >= goal && k < maxSteps) {
        big = (big & ONE) === ZERO ? big >> ONE : (THREE * big + ONE) >> ONE;
        k++;
        if (big > bigPeak) bigPeak = big;
      }
      return { steps: k, peak: bigPeak };
    }
    x = x % 2 === 0 ? x / 2 : (3 * x + 1) / 2;
    k++;
    if (x > (peak as number)) peak = x;
  }
  return { steps: k, peak };
}

/** Process up to `budget` starts (iterated or skipped) and return the updated state (mutated). */
export function advanceVerify(s: VerifyState, budget = 20_000): VerifyState {
  const note = (n: number, r: { steps: number; peak: number | bigint }) => {
    s.checked++;
    s.steps += r.steps;
    const p = typeof r.peak === 'bigint' ? r.peak : BigInt(r.peak);
    if (p > s.peak) s.peak = p;
    if (r.steps > s.longest.steps) s.longest = { n, steps: r.steps };
  };
  if (s.mode !== 'sieve') {
    const end = Math.min(Number.MAX_SAFE_INTEGER, s.frontier + budget);
    for (let n = s.frontier; n < end; n++) note(n, runStart(n, s.mode === 'full'));
    s.frontier = end;
    return s;
  }
  const surv = s.survivors as Uint32Array;
  const block = 2 ** s.k;
  let work = 0;
  while (work < budget) {
    const base = s.frontier - (s.frontier % block);
    if (s.index >= surv.length) {
      s.index = 0;
      s.frontier = base + block;
      continue;
    }
    const n = base + surv[s.index];
    s.index++;
    work++;
    if (n % 3 === 2) continue;
    note(n, runStart(n, false));
    if (s.index >= surv.length) {
      s.index = 0;
      s.frontier = base + block;
    }
  }
  return s;
}

/** Starts accounted for so far (iterated or skipped by a sieve). */
export function covered(s: VerifyState): number {
  if (s.mode !== 'sieve' || !s.survivors) return s.frontier - s.start;
  const block = 2 ** s.k;
  const base = s.frontier - (s.frontier % block);
  const within = s.index === 0 ? 0 : s.index >= s.survivors.length ? block : s.survivors[s.index - 1] + 1;
  return base - s.start + within;
}
