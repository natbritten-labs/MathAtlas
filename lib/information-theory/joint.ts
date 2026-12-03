/**
 * Joint, conditional, and mutual information for discrete random variables.
 *
 * A joint distribution P(X, Y) is stored as a 2D array `joint[i][j]` whose
 * entries sum to 1, with i indexing X and j indexing Y. All quantities here
 * are pure functions of such matrices and reduce to the formulas in
 * Cover & Thomas, ch. 2.
 *
 * Units follow the same convention as `entropy.ts`: bits (base 2),
 * nats (base e), or hartleys (base 10), with 0 log 0 = 0 by continuity.
 */

import { entropy, type EntropyUnit } from './entropy';

/**
 * Compute the row sums (marginal P(X)) of a joint distribution.
 * Returns an array of length numRows.
 */
export function marginalX(joint: number[][]): number[] {
  return joint.map((row) => row.reduce((s, v) => s + v, 0));
}

/**
 * Compute the column sums (marginal P(Y)) of a joint distribution.
 * Returns an array of length numCols.
 */
export function marginalY(joint: number[][]): number[] {
  if (joint.length === 0) return [];
  const cols = joint[0].length;
  const out = new Array(cols).fill(0);
  for (let i = 0; i < joint.length; i++) {
    for (let j = 0; j < cols; j++) out[j] += joint[i][j];
  }
  return out;
}

/**
 * Joint entropy H(X, Y) = -ΣΣ p(x, y) log p(x, y).
 * Just the entropy of the flattened distribution.
 */
export function jointEntropy(joint: number[][], unit: EntropyUnit = 'bits'): number {
  const flat: number[] = [];
  for (const row of joint) for (const v of row) flat.push(v);
  return entropy(flat, unit);
}

/**
 * Conditional entropy H(X | Y) = H(X, Y) - H(Y).
 * Average uncertainty about X once you've observed Y.
 */
export function conditionalEntropyXgivenY(
  joint: number[][],
  unit: EntropyUnit = 'bits'
): number {
  return jointEntropy(joint, unit) - entropy(marginalY(joint), unit);
}

/**
 * Conditional entropy H(Y | X) = H(X, Y) - H(X).
 * Average uncertainty about Y once you've observed X.
 */
export function conditionalEntropyYgivenX(
  joint: number[][],
  unit: EntropyUnit = 'bits'
): number {
  return jointEntropy(joint, unit) - entropy(marginalX(joint), unit);
}

/**
 * Mutual information I(X; Y) = H(X) + H(Y) - H(X, Y)
 *                            = H(X) - H(X | Y)
 *                            = H(Y) - H(Y | X).
 *
 * Symmetric, nonnegative, and zero iff X and Y are independent.
 * Measures the bits of uncertainty about X that you eliminate by observing Y.
 */
export function mutualInformation(
  joint: number[][],
  unit: EntropyUnit = 'bits'
): number {
  const hX = entropy(marginalX(joint), unit);
  const hY = entropy(marginalY(joint), unit);
  const hXY = jointEntropy(joint, unit);
  // Numerical floor at 0 — small floating-point drift can produce tiny negatives.
  return Math.max(0, hX + hY - hXY);
}

/**
 * Normalize a 2D matrix of nonnegative weights into a joint probability
 * distribution (total mass 1). If the total is 0, returns a uniform joint.
 */
export function normalizeJoint(weights: number[][]): number[][] {
  let total = 0;
  for (const row of weights) for (const w of row) total += Math.max(0, w);
  if (total <= 0) {
    const rows = weights.length;
    const cols = rows > 0 ? weights[0].length : 0;
    const each = rows * cols > 0 ? 1 / (rows * cols) : 0;
    return weights.map((row) => row.map(() => each));
  }
  return weights.map((row) => row.map((w) => Math.max(0, w) / total));
}

/**
 * Independent joint with given marginals: P(X, Y) = P(X) P(Y).
 * Useful as a baseline — its mutual information is exactly 0.
 */
export function independentJoint(px: number[], py: number[]): number[][] {
  return px.map((a) => py.map((b) => a * b));
}

/**
 * Build a 2x2 joint for a binary symmetric channel:
 *   X ~ Bernoulli(p), Y = X XOR noise, noise ~ Bernoulli(eps).
 *
 * Returns joint[i][j] with i, j in {0, 1}:
 *   joint[0][0] = (1-p)(1-eps)    P(X=0, Y=0)
 *   joint[0][1] = (1-p) eps       P(X=0, Y=1)
 *   joint[1][0] = p eps           P(X=1, Y=0)
 *   joint[1][1] = p (1-eps)       P(X=1, Y=1)
 */
export function binarySymmetricChannelJoint(p: number, eps: number): number[][] {
  return [
    [(1 - p) * (1 - eps), (1 - p) * eps],
    [p * eps, p * (1 - eps)],
  ];
}
