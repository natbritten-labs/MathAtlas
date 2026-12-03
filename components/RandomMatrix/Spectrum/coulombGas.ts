/**
 * The Coulomb gas: eigenvalues as charges on a line.
 *
 * For the Gaussian ensembles the joint density of the eigenvalues is exactly
 *
 *   p(x) ∝ exp( -(beta*n/4) * sum x_k^2 + beta * sum_{j<k} log|x_j - x_k| )
 *
 * which is the Boltzmann weight of n unit charges on a line, repelling each
 * other logarithmically and held in by a quadratic well. Maximising it is the
 * same as minimising
 *
 *   E(x) = (n/4) * sum x_k^2 - sum_{j<k} log|x_j - x_k|
 *
 * and the minimiser is where the semicircle comes from. This module runs that
 * minimisation by gradient descent, so a reader can watch charges settle.
 *
 * The independent check on all of it: the minimiser is not merely
 * semicircle-shaped, it is known in closed form. Stieltjes showed the roots
 * y_k of the physicists' Hermite polynomial H_n satisfy
 *
 *   sum_{j != k} 1 / (y_k - y_j) = y_k
 *
 * and the stationarity condition here is sum_{j != k} 1/(x_k - x_j) = (n/2) x_k,
 * so the equilibrium is exactly sqrt(2/n) times the roots of H_n. Those roots
 * come from a tridiagonal eigenvalue problem that shares no code with the
 * gradient descent, which makes `hermiteEquilibrium` a genuine second opinion
 * on where the flow settles, not a restatement of it.
 */

import { tridiagonalEigenvalues } from '@/lib/random-matrix/eigen';
import type { Random } from '@/lib/random-matrix/ensembles';

/**
 * Roots of the physicists' Hermite polynomial H_n, as the eigenvalues of the
 * Gauss-Hermite Jacobi matrix: zero diagonal, sub-diagonal sqrt(k/2).
 *
 * H_2 has roots ±1/sqrt(2) ≈ ±0.7071 and H_4 has roots ±0.524648, ±1.650680,
 * which is what the tests check against.
 */
export function hermiteRoots(n: number): number[] {
  if (n <= 0) return [];
  const diagonal = new Array<number>(n).fill(0);
  const offDiagonal = Array.from({ length: Math.max(0, n - 1) }, (_, i) =>
    Math.sqrt((i + 1) / 2),
  );
  return tridiagonalEigenvalues(diagonal, offDiagonal);
}

/**
 * The exact equilibrium of the Coulomb gas: sqrt(2/n) times the roots of H_n.
 * Spans very nearly [-2, 2], and the empirical density is the semicircle.
 */
export function hermiteEquilibrium(n: number): number[] {
  const scale = Math.sqrt(2 / n);
  return hermiteRoots(n).map((y) => y * scale);
}

/**
 * The net force on each charge, normalised by n so the scale is O(1)
 * regardless of how many charges there are:
 *
 *   f_k = -x_k / 2 + (1/n) * sum_{j != k} 1 / (x_k - x_j)
 *
 * The first term is the confining well pulling inward; the second is every
 * other charge pushing outward. A zero of f is a stationary point of E.
 */
interface CoulombOptions {
  /** The quadratic well pulling every charge toward the origin. */
  confine?: boolean;
  /** The logarithmic repulsion pushing every pair apart. */
  repel?: boolean;
}

export function coulombForces(
  positions: readonly number[],
  { confine = true, repel = true }: CoulombOptions = {},
): number[] {
  const n = positions.length;
  const forces = new Array<number>(n).fill(0);
  for (let k = 0; k < n; k++) {
    let repulsion = 0;
    if (repel) {
      for (let j = 0; j < n; j++) {
        if (j === k) continue;
        const d = positions[k] - positions[j];
        // Softened only enough to survive an exact collision in the initial
        // condition; the equilibrium is far from any such configuration.
        repulsion += 1 / (Math.abs(d) < 1e-9 ? Math.sign(d || 1) * 1e-9 : d);
      }
    }
    forces[k] = (confine ? -positions[k] / 2 : 0) + repulsion / n;
  }
  return forces;
}

/**
 * One step of gradient descent on E, from a sorted configuration.
 *
 * While the repulsion is switched on, no charge may move more than a quarter of
 * the way to its nearer neighbour. That is what keeps the flow stable: charges
 * can never cross or collide, so the 1/(x_k - x_j) term never blows up. Without
 * the cap the scheme is fine at twenty charges and diverges at a hundred,
 * because the equilibrium spacing near the centre shrinks like pi/n while a
 * fixed step size does not.
 *
 * With the repulsion off there is no singularity to protect and the cap would
 * be actively wrong — charges jam against their frozen neighbours instead of
 * collapsing to the origin, which is the thing that mode exists to show. So it
 * only applies when charges actually repel.
 */
export function coulombStep(
  positions: readonly number[],
  dt = 0.05,
  maxStep = 0.08,
  options: CoulombOptions = {},
): number[] {
  const n = positions.length;
  const forces = coulombForces(positions, options);
  const guardNeighbours = options.repel ?? true;
  const next = positions.map((x, k) => {
    const left = k > 0 ? x - positions[k - 1] : Infinity;
    const right = k + 1 < n ? positions[k + 1] - x : Infinity;
    const cap = guardNeighbours
      ? Math.min(maxStep, 0.25 * Math.min(left, right))
      : maxStep;
    return x + Math.max(-cap, Math.min(cap, forces[k] * dt));
  });
  next.sort((a, b) => a - b);
  return next;
}

/** How far the configuration still is from stationary, in the sup norm. */
export function coulombResidual(positions: readonly number[]): number {
  let worst = 0;
  for (const f of coulombForces(positions)) worst = Math.max(worst, Math.abs(f));
  return worst;
}

/**
 * A starting configuration: n charges scattered over [-3, 3]. Deliberately a
 * bad guess, so the settling is worth watching.
 */
export function scatterCharges(n: number, random: Random): number[] {
  return Array.from({ length: n }, () => (random() * 2 - 1) * 3).sort(
    (a, b) => a - b,
  );
}
