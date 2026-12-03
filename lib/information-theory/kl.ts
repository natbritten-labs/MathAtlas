/**
 * KL divergence (relative entropy), cross-entropy, and Gaussian closed form.
 *
 * Conventions:
 *   - Discrete distributions are arrays of nonnegative numbers summing to 1.
 *   - The unit (bits / nats / hartleys) is selected by the EntropyUnit type
 *     reused from ./entropy.ts.
 *   - 0 log 0 := 0 (taken from continuity).
 *   - If p(x) > 0 but q(x) = 0, KL(p ‖ q) is +Infinity — that contribution
 *     is genuinely infinite, not a numerical artifact.
 */

import { unitBase, type EntropyUnit } from './entropy';

/**
 * Kullback-Leibler divergence D(p ‖ q) = Σ p log(p/q).
 *
 * Always ≥ 0 (Gibbs' inequality), with equality iff p = q.
 * Returns +Infinity if there is any x with p(x) > 0 and q(x) = 0
 * (the cost of coding "an event q says is impossible" is unbounded).
 *
 * Asymmetric: in general klDivergence(p, q) ≠ klDivergence(q, p).
 */
export function klDivergence(
  p: number[],
  q: number[],
  unit: EntropyUnit = 'bits'
): number {
  if (p.length !== q.length) {
    throw new Error('klDivergence: distributions must have the same length');
  }
  const logb = Math.log(unitBase(unit));
  let kl = 0;
  for (let i = 0; i < p.length; i++) {
    const pi = p[i];
    if (pi <= 0) continue;
    const qi = q[i];
    if (qi <= 0) return Infinity; // p>0 on a q-null set ⇒ KL diverges
    kl += (pi * (Math.log(pi) - Math.log(qi))) / logb;
  }
  // Numerical noise can push values just below zero — clamp.
  return Math.max(0, kl);
}

/**
 * Cross-entropy H(p, q) = − Σ p log q = H(p) + D(p ‖ q).
 *
 * Operationally, the average code length when coding samples from p with a
 * code optimal for q (in the chosen unit). Diverges to +Infinity whenever
 * p is positive on a q-null event.
 */
export function crossEntropy(
  p: number[],
  q: number[],
  unit: EntropyUnit = 'bits'
): number {
  if (p.length !== q.length) {
    throw new Error('crossEntropy: distributions must have the same length');
  }
  const logb = Math.log(unitBase(unit));
  let h = 0;
  for (let i = 0; i < p.length; i++) {
    const pi = p[i];
    if (pi <= 0) continue;
    const qi = q[i];
    if (qi <= 0) return Infinity;
    h -= (pi * Math.log(qi)) / logb;
  }
  return h;
}

/**
 * Closed-form KL between two univariate Gaussians:
 *
 *   D( N(μ_p, σ_p²) ‖ N(μ_q, σ_q²) )
 *     = log(σ_q / σ_p)
 *       + (σ_p² + (μ_p − μ_q)²) / (2 σ_q²)
 *       − 1/2
 *
 * The natural-log form is in nats; convert to the requested unit at the end.
 */
export function gaussianKL(
  muP: number,
  sigmaP: number,
  muQ: number,
  sigmaQ: number,
  unit: EntropyUnit = 'nats'
): number {
  const sp = Math.max(1e-12, sigmaP);
  const sq = Math.max(1e-12, sigmaQ);
  const nats =
    Math.log(sq / sp) + (sp * sp + (muP - muQ) * (muP - muQ)) / (2 * sq * sq) - 0.5;
  const value = Math.max(0, nats);
  return value / Math.log(unitBase(unit));
}

/**
 * Probability density of N(μ, σ²) at x.
 */
export function gaussianPdf(x: number, mu: number, sigma: number): number {
  const s = Math.max(1e-12, sigma);
  const z = (x - mu) / s;
  return Math.exp(-0.5 * z * z) / (s * Math.sqrt(2 * Math.PI));
}

/**
 * Construct a length-k Huffman code from weights (used as proxy probabilities
 * for q). Returns an array of integer code lengths in symbol order; the
 * average length under any p is Σ p_i · L_i.
 *
 * Implementation: standard greedy merge of a min-heap of (weight, indices)
 * trees; the depth of leaf i in the resulting tree is the code length.
 */
export function huffmanCodeLengths(weights: number[]): number[] {
  const k = weights.length;
  if (k === 0) return [];
  if (k === 1) return [1]; // degenerate but well-defined: 1-bit minimum

  // Each "node" is a tree: { weight, leaves: indices included }
  type Node = { weight: number; leaves: number[] };
  const heap: Node[] = weights.map((w, i) => ({
    weight: Math.max(0, w),
    leaves: [i],
  }));

  // depth[i] tracks how deep leaf i is in the merge tree.
  const depth = new Array<number>(k).fill(0);

  while (heap.length > 1) {
    // Pop two smallest. Stable sort by weight, ties broken by leaves.length so
    // shallower trees merge first — keeps lengths balanced.
    heap.sort((a, b) => a.weight - b.weight || a.leaves.length - b.leaves.length);
    const a = heap.shift()!;
    const b = heap.shift()!;
    for (const i of a.leaves) depth[i] += 1;
    for (const i of b.leaves) depth[i] += 1;
    heap.push({ weight: a.weight + b.weight, leaves: a.leaves.concat(b.leaves) });
  }
  return depth;
}

