/**
 * Shannon entropy and related information-theoretic quantities.
 *
 * Conventions: probabilities are arrays summing to 1; entropy units are
 * controlled by `base` (2 → bits, e → nats, 10 → hartleys / dits).
 * 0 log 0 is taken as 0 (the standard convention from continuity).
 */

export type EntropyUnit = 'bits' | 'nats' | 'hartleys';

export function unitBase(unit: EntropyUnit): number {
  switch (unit) {
    case 'bits':     return 2;
    case 'nats':     return Math.E;
    case 'hartleys': return 10;
  }
}

export function unitLabel(unit: EntropyUnit): string {
  switch (unit) {
    case 'bits':     return 'bits';
    case 'nats':     return 'nats';
    case 'hartleys': return 'hartleys';
  }
}

/**
 * Shannon entropy H(X) = −Σ p_i log_b p_i.
 * Returns 0 for a deterministic distribution (any p_i = 1).
 */
export function entropy(probs: number[], unit: EntropyUnit = 'bits'): number {
  const b = unitBase(unit);
  const logb = Math.log(b);
  let h = 0;
  for (const p of probs) {
    if (p > 0) h -= (p * Math.log(p)) / logb;
  }
  return h;
}

/**
 * Self-information of a single outcome with probability p.
 * I(x) = -log_b p(x). Rare events carry more bits.
 */
export function selfInformation(p: number, unit: EntropyUnit = 'bits'): number {
  if (p <= 0) return Infinity;
  if (p >= 1) return 0;
  return -Math.log(p) / Math.log(unitBase(unit));
}

/**
 * Binary entropy function: H(p) = -p log p - (1-p) log (1-p).
 * Iconic concave curve from (0, 0) to (1, 0), peaking at (1/2, 1) in bits.
 */
export function binaryEntropy(p: number, unit: EntropyUnit = 'bits'): number {
  return entropy([p, 1 - p], unit);
}

/**
 * Maximum entropy for a k-symbol alphabet: log_b(k).
 * Achieved by the uniform distribution.
 */
export function maxEntropy(k: number, unit: EntropyUnit = 'bits'): number {
  if (k <= 0) return 0;
  return Math.log(k) / Math.log(unitBase(unit));
}

/**
 * Project an arbitrary array of nonnegative weights onto the probability simplex
 * (i.e. divide by the sum). Returns a uniform distribution if the sum is 0.
 */
export function normalize(weights: number[]): number[] {
  let s = 0;
  for (const w of weights) s += Math.max(0, w);
  if (s <= 0) return weights.map(() => 1 / weights.length);
  return weights.map((w) => Math.max(0, w) / s);
}

/**
 * Letter-frequency analysis on a string. Returns a 26-entry probability
 * array indexed A=0…Z=25 (case-insensitive, non-letters skipped).
 * Used by the entropy-of-text demo.
 */
export function letterFrequencies(text: string): number[] {
  const counts = new Array(26).fill(0);
  let total = 0;
  for (const ch of text) {
    const c = ch.toUpperCase().charCodeAt(0);
    const idx = c - 65;
    if (idx >= 0 && idx < 26) {
      counts[idx]++;
      total++;
    }
  }
  if (total === 0) return new Array(26).fill(1 / 26);
  return counts.map((c) => c / total);
}
