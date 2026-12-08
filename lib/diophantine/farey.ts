/**
 * Farey sequences, Ford circles and the Stern–Brocot tree: three maps of where the fractions sit.
 *
 * The Farey sequence Fₙ lists the reduced fractions in [0, 1] with denominator at most n. Neighbours
 * a/b < c/d satisfy bc − ad = 1, and the first fraction to appear between them is the mediant
 * (a + c)/(b + d). Ford circles put a circle of radius 1/(2q²) on each p/q; neighbours touch.
 * Descending the Stern–Brocot tree towards α, the run lengths of left and right turns are the
 * partial quotients of α.
 */

export const MAX_FAREY_ORDER = 400;

export interface SmallFraction {
  p: number;
  q: number;
}

/** Fₙ in increasing order, by the next-term rule; n is clamped to [1, MAX_FAREY_ORDER]. */
export function farey(n: number): SmallFraction[] {
  const N = Math.max(1, Math.min(MAX_FAREY_ORDER, Math.floor(Number.isFinite(n) ? n : 1)));
  const out: SmallFraction[] = [{ p: 0, q: 1 }];
  let a = 0;
  let b = 1;
  let c = 1;
  let d = N;
  while (c <= N) {
    out.push({ p: c, q: d });
    const k = Math.floor((N + b) / d);
    [a, b, c, d] = [c, d, k * c - a, k * d - b];
  }
  return out;
}

/** |Fₙ| = 1 + Σ_{q ≤ n} φ(q), by a totient sieve. */
export function fareyLength(n: number): number {
  const N = Math.max(1, Math.floor(n));
  const phi = totients(N);
  let total = 1;
  for (let q = 1; q <= N; q++) total += phi[q];
  return total;
}

/** φ(0..n) by a sieve. */
export function totients(n: number): Int32Array {
  const phi = new Int32Array(n + 1);
  for (let i = 0; i <= n; i++) phi[i] = i;
  for (let p = 2; p <= n; p++) {
    if (phi[p] !== p) continue;
    for (let m = p; m <= n; m += p) phi[m] -= phi[m] / p;
  }
  return phi;
}

/** The fraction with the smallest denominator strictly between a/b and c/d (with bc − ad = 1, the mediant). */
export function mediant(x: SmallFraction, y: SmallFraction): SmallFraction {
  return { p: x.p + y.p, q: x.q + y.q };
}

/** The Ford circle of p/q: centre (p/q, 1/(2q²)), radius 1/(2q²). */
export function fordCircle(f: SmallFraction): { x: number; y: number; r: number } {
  const r = 1 / (2 * f.q * f.q);
  return { x: f.p / f.q, y: r, r };
}

/** Whether two Ford circles touch (|ps − qr| = 1), overlap never, or are apart. */
export function fordTangent(x: SmallFraction, y: SmallFraction): boolean {
  return Math.abs(x.p * y.q - x.q * y.p) === 1;
}

export interface TreeStep {
  /** 'L' or 'R': which way the path turns at this node. */
  dir: 'L' | 'R';
  /** The node the path is at before turning. */
  node: SmallFraction;
}

/**
 * The path from 1/1 down the Stern–Brocot tree towards the irrational number [a₀; a₁, a₂, …]:
 * a₀ turns right, a₁ left, a₂ right and so on, cut off after maxSteps steps.
 */
export function sternBrocotPath(terms: readonly number[], maxSteps = 60): { steps: TreeStep[]; end: SmallFraction } {
  const steps: TreeStep[] = [];
  let lo = { p: 0, q: 1 };
  let hi = { p: 1, q: 0 };
  let node = { p: 1, q: 1 };
  // For an irrational number the turns are R^(a₀) L^(a₁) R^(a₂) …, starting at 1/1.
  const runs = terms;
  outer: for (let i = 0; i < runs.length; i++) {
    const dir: 'L' | 'R' = i % 2 === 0 ? 'R' : 'L';
    for (let k = 0; k < runs[i]; k++) {
      if (steps.length >= maxSteps) break outer;
      steps.push({ dir, node });
      if (dir === 'R') lo = node;
      else hi = node;
      node = mediant(lo, hi);
    }
  }
  return { steps, end: node };
}

/** Run lengths of a path string such as "RRLLLR" → [2, 3, 1]. */
export function runLengths(dirs: readonly ('L' | 'R')[]): number[] {
  const out: number[] = [];
  let prev: string | null = null;
  for (const d of dirs) {
    if (d === prev) out[out.length - 1]++;
    else out.push(1);
    prev = d;
  }
  return out;
}

/** The fractions that first appear in Fₙ: those with denominator exactly n (n ≥ 2). */
export function newInFarey(n: number): SmallFraction[] {
  const N = Math.max(1, Math.min(MAX_FAREY_ORDER, Math.floor(Number.isFinite(n) ? n : 1)));
  if (N === 1) return [{ p: 0, q: 1 }, { p: 1, q: 1 }];
  const out: SmallFraction[] = [];
  for (let p = 1; p < N; p++) if (gcd(p, N) === 1) out.push({ p, q: N });
  return out;
}

function gcd(a: number, b: number): number {
  while (b) [a, b] = [b, a % b];
  return a;
}

/** Whether every pair of neighbours in the list a/b < c/d has bc − ad = 1. */
export function neighboursUnimodular(seq: readonly SmallFraction[]): boolean {
  for (let i = 0; i + 1 < seq.length; i++) if (seq[i + 1].p * seq[i].q - seq[i].p * seq[i + 1].q !== 1) return false;
  return true;
}

export interface TreeNode extends SmallFraction {
  depth: number;
  /** Position in the in-order listing of the tree to this depth, from 0. */
  order: number;
}

/**
 * The Stern–Brocot tree to the given depth (1/1 at depth 0; depth clamped to [0, 9]), every node with
 * its in-order position, which is also its order along the number line.
 */
export function sternBrocotTree(depth: number): TreeNode[] {
  const D = Math.max(0, Math.min(9, Math.floor(Number.isFinite(depth) ? depth : 0)));
  const out: TreeNode[] = [];
  const walk = (lo: SmallFraction, hi: SmallFraction, d: number) => {
    if (d > D) return;
    const m = mediant(lo, hi);
    walk(lo, m, d + 1);
    out.push({ ...m, depth: d, order: out.length });
    walk(m, hi, d + 1);
  };
  walk({ p: 0, q: 1 }, { p: 1, q: 0 }, 0);
  return out;
}
