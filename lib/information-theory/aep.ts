/**
 * Asymptotic Equipartition Property — sequence-level utilities.
 *
 * The AEP says that for an i.i.d. source X with entropy H(X), the per-symbol
 * log-probability of a long sequence converges to −H(X) almost surely:
 *
 *     −(1/n) log P(X₁…X_n)  →  H(X)        (n → ∞)
 *
 * Equivalently, almost all probability mass concentrates on the typical set
 * T_ε^(n) of size ≈ 2^(nH(X)), where each typical sequence has probability
 * ≈ 2^(−nH(X)).
 *
 * This file provides:
 *   - a tiny seedable RNG (mulberry32) for reproducible demos
 *   - sampling from a categorical distribution
 *   - log-probability of a sequence
 *   - the empirical per-symbol log-probability  −(1/n) log P(seq)
 *   - a typicality test: |−(1/n) log P − H| ≤ ε
 *
 * All probabilities are arrays summing to 1 (use `normalize` from ./entropy
 * before calling). Sequences are arrays of symbol indices into that array.
 */

import { entropy } from './entropy';

/** A pseudo-random number generator with a fixed seed (mulberry32). */
export function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return function rng() {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Sample a single symbol index from a categorical distribution.
 * Uses a uniform draw from `rng` and inverse-CDF lookup.
 */
function sampleCategorical(probs: number[], rng: () => number): number {
  const u = rng();
  let acc = 0;
  for (let i = 0; i < probs.length; i++) {
    acc += probs[i];
    if (u <= acc) return i;
  }
  return probs.length - 1; // numerical fallback
}

/** Sample a length-n i.i.d. sequence as an array of symbol indices. */
export function sampleSequence(
  probs: number[],
  n: number,
  rng: () => number
): number[] {
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) out[i] = sampleCategorical(probs, rng);
  return out;
}

/**
 * log₂ P(seq) = Σ log₂ p(x_i). Returns -Infinity if any sampled symbol has
 * probability 0 (which sampleCategorical will never produce, but a hand-built
 * sequence might).
 */
function logProbBits(seq: number[], probs: number[]): number {
  let lp = 0;
  for (const i of seq) {
    const p = probs[i];
    if (p <= 0) return -Infinity;
    lp += Math.log2(p);
  }
  return lp;
}

/**
 * The empirical per-symbol log-probability   −(1/n) log₂ P(seq).
 * The AEP says this converges in probability to H(X) as n → ∞.
 */
export function empiricalEntropyRate(seq: number[], probs: number[]): number {
  if (seq.length === 0) return 0;
  return -logProbBits(seq, probs) / seq.length;
}

/**
 * Typical-set membership test (in bits).
 * A sequence x of length n is ε-typical when
 *     |−(1/n) log₂ P(x) − H(X)|  ≤  ε
 * (Cover & Thomas, eq. 3.6.) `H` defaults to the true entropy of `probs`.
 */
export function isTypical(
  seq: number[],
  probs: number[],
  epsilon: number,
  H?: number
): boolean {
  const h = H ?? entropy(probs, 'bits');
  return Math.abs(empiricalEntropyRate(seq, probs) - h) <= epsilon;
}

/**
 * Histogram of per-symbol log-probabilities for many independent samples.
 * Returns the raw values (one per sample) so the caller can bin them as
 * desired. Useful for the TypicalSetExplorer demo.
 */
export function sampleEntropyRates(
  probs: number[],
  n: number,
  numSamples: number,
  rng: () => number
): number[] {
  const out = new Array<number>(numSamples);
  for (let s = 0; s < numSamples; s++) {
    const seq = sampleSequence(probs, n, rng);
    out[s] = empiricalEntropyRate(seq, probs);
  }
  return out;
}

/**
 * Compute the fraction of samples whose per-symbol log-probability lies
 * within ε of H(X). Empirical estimate of P(X^n ∈ T_ε^(n)). The AEP says
 * this should approach 1 as n grows.
 */
export function typicalFraction(
  rates: number[],
  H: number,
  epsilon: number
): number {
  if (rates.length === 0) return 0;
  let count = 0;
  for (const r of rates) if (Math.abs(r - H) <= epsilon) count++;
  return count / rates.length;
}
