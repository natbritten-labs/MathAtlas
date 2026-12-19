/**
 * Markov chains: distributions evolving under a transition matrix, the stationary distribution
 * found two independent ways, absorbing chains for board games, PageRank, and Markov's own
 * vowel-and-consonant chain from Eugene Onegin.
 */

import { pick, type Rng } from './random';

export type Matrix = number[][];

/** Solve A x = b by Gaussian elimination with partial pivoting. Returns null if A is singular. */
export function solve(A: readonly (readonly number[])[], b: readonly number[]): number[] | null {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let best = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[best][c])) best = r;
    if (Math.abs(M[best][c]) < 1e-13) return null;
    [M[c], M[best]] = [M[best], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      if (f) for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((row, i) => row[n] / row[i]);
}

/** Make each row non-negative and sum to 1 (an all-zero row becomes "stay put"). */
export function normaliseRows(P: readonly (readonly number[])[]): Matrix {
  return P.map((row, i) => {
    const clean = row.map((v) => (Number.isFinite(v) && v > 0 ? v : 0));
    const s = clean.reduce((a, b) => a + b, 0);
    return s > 0 ? clean.map((v) => v / s) : clean.map((_, j) => (j === i ? 1 : 0));
  });
}

/** One step: the distribution π P. */
export function step(pi: readonly number[], P: readonly (readonly number[])[]): number[] {
  return P[0].map((_, j) => pi.reduce((s, p, i) => s + p * P[i][j], 0));
}

/** The stationary distribution by solving π(P − I) = 0 with Σπ = 1. Null if it is not unique. */
export function stationary(P: readonly (readonly number[])[]): number[] | null {
  const n = P.length;
  // Transpose of (P − I), with the last equation replaced by the normalisation.
  const A = Array.from({ length: n }, (_, j) => Array.from({ length: n }, (_, i) => P[i][j] - (i === j ? 1 : 0)));
  A[n - 1] = new Array(n).fill(1);
  const b = new Array(n).fill(0);
  b[n - 1] = 1;
  const x = solve(A, b);
  if (!x || x.some((v) => v < -1e-9 || !Number.isFinite(v))) return null;
  return x.map((v) => Math.max(0, v));
}

/** Repeated steps from pi0 until the change is below tol: the distribution and the number of steps. */
export function powerIterate(P: readonly (readonly number[])[], pi0: readonly number[], tol = 1e-12, maxSteps = 10_000) {
  let pi = pi0.slice();
  for (let k = 1; k <= maxSteps; k++) {
    const next = step(pi, P);
    const change = next.reduce((s, v, i) => s + Math.abs(v - pi[i]), 0);
    pi = next;
    if (change < tol) return { pi, steps: k };
  }
  return { pi, steps: maxSteps };
}

/** Total variation distance between two distributions. */
export function tvDistance(a: readonly number[], b: readonly number[]): number {
  return 0.5 * a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0);
}

/** A run of the chain: the states visited, starting at `start`. */
export function simulateChain(rng: Rng, P: readonly (readonly number[])[], start: number, steps: number): number[] {
  const path = [start];
  let s = start;
  for (let i = 0; i < steps; i++) {
    s = pick(rng, P[s]);
    path.push(s);
  }
  return path;
}

/** Share of time spent in each state along a path. */
export function occupancy(path: readonly number[], states: number): number[] {
  const c = new Array<number>(states).fill(0);
  for (const s of path) c[s]++;
  return c.map((v) => v / Math.max(1, path.length));
}

// ---------------------------------------------------------------------------
// Absorbing chains: expected steps to finish
// ---------------------------------------------------------------------------

/**
 * Expected steps to reach any absorbing state from each state: t = (I − Q)⁻¹ 1, where Q is P
 * restricted to the transient states. Absorbing states get 0; states that can never finish get Infinity.
 */
export function expectedStepsToAbsorb(P: readonly (readonly number[])[], absorbing: readonly boolean[]): number[] {
  const transient = P.map((_, i) => i).filter((i) => !absorbing[i]);
  const A = transient.map((i) => transient.map((j) => (i === j ? 1 : 0) - P[i][j]));
  const t = solve(A, transient.map(() => 1));
  const out = P.map(() => 0);
  transient.forEach((i, k) => (out[i] = t && t[k] >= 0 && Number.isFinite(t[k]) ? t[k] : Infinity));
  return out;
}

export interface Board {
  /** Squares 0 (start) to size (finish). */
  size: number;
  /** Jumps from one square to another: shortcuts forward, slips back. */
  jumps: Readonly<Record<number, number>>;
  /** If true, a roll that would pass the finish leaves the counter where it is. */
  exact: boolean;
}

/** An original board for the module: thirty squares, three shortcuts and three slips. */
export const BOARD: Board = {
  size: 30,
  jumps: { 3: 12, 9: 17, 20: 27, 14: 5, 24: 16, 29: 19 },
  exact: false,
};

/** The square a counter on `from` reaches after rolling `roll`. */
export function boardMove(board: Board, from: number, roll: number): number {
  let to = from + roll;
  if (to > board.size) to = board.exact ? from : board.size;
  return board.jumps[to] ?? to;
}

/** The board's transition matrix for one roll of a fair six-sided die. */
export function boardMatrix(board: Board): Matrix {
  const n = board.size + 1;
  const P = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let s = 0; s < n; s++) {
    if (s === board.size) {
      P[s][s] = 1;
      continue;
    }
    for (let r = 1; r <= 6; r++) P[s][boardMove(board, s, r)] += 1 / 6;
  }
  return P;
}

/** Exact P(the game is over after exactly t turns) for t = 0..maxT, and the mean. */
export function boardFinishDistribution(board: Board, maxT: number): number[] {
  const P = boardMatrix(board);
  let pi = new Array<number>(board.size + 1).fill(0);
  pi[0] = 1;
  const out = [0];
  let done = 0;
  for (let t = 1; t <= maxT; t++) {
    pi = step(pi, P);
    out.push(pi[board.size] - done);
    done = pi[board.size];
  }
  return out;
}

/** Play one game: the squares visited, one per turn. */
export function playBoard(rng: Rng, board: Board, maxTurns = 10_000): number[] {
  const path = [0];
  let s = 0;
  while (s !== board.size && path.length <= maxTurns) {
    s = boardMove(board, s, 1 + Math.floor(rng() * 6));
    path.push(s);
  }
  return path;
}

// ---------------------------------------------------------------------------
// PageRank
// ---------------------------------------------------------------------------

/**
 * PageRank of a directed graph given as out-links: the stationary distribution of a surfer who
 * follows a random out-link with probability d and jumps to a random page otherwise. A page with
 * no out-links sends the surfer to a random page.
 */
export function pageRank(links: readonly (readonly number[])[], d = 0.85, tol = 1e-12) {
  const n = links.length;
  const G = links.map((out) =>
    Array.from({ length: n }, (_, j) => (1 - d) / n + (out.length ? (d * out.filter((t) => t === j).length) / out.length : d / n)),
  );
  return { ...powerIterate(G, new Array(n).fill(1 / n), tol), matrix: G };
}

/** A random surfer: visit counts after `steps` moves. */
export function surf(rng: Rng, links: readonly (readonly number[])[], d: number, steps: number): number[] {
  const n = links.length;
  const visits = new Array<number>(n).fill(0);
  let s = 0;
  for (let i = 0; i < steps; i++) {
    const out = links[s];
    s = rng() < d && out.length ? out[Math.floor(rng() * out.length)] : Math.floor(rng() * n);
    visits[s]++;
  }
  return visits;
}

// ---------------------------------------------------------------------------
// Markov's Eugene Onegin
// ---------------------------------------------------------------------------

/**
 * A. A. Markov's count of the first 20,000 letters of Pushkin's Eugene Onegin, presented to the
 * Imperial Academy of Sciences on 23 January 1913: 8,638 vowels and 11,362 consonants; 1,104
 * vowel–vowel pairs, 3,827 consonant–consonant pairs and 15,069 mixed pairs. As reported by Brian
 * Hayes, "First Links in the Markov Chain", American Scientist 101(2), March–April 2013. (The
 * three pair counts total 20,000 rather than the 19,999 adjacent pairs; the difference is immaterial.)
 */
export const ONEGIN = { letters: 20_000, vowels: 8_638, consonants: 11_362, vv: 1_104, cc: 3_827, mixed: 15_069 } as const;

/**
 * The two-state chain those counts imply (state 0 vowel, 1 consonant). A vowel is followed by
 * another vowel 1,104 times out of about 8,638. The last letter has no successor, which moves the
 * row totals by at most one pair in twenty thousand, and is ignored.
 */
export function oneginChain(): { P: Matrix; vowelShare: number } {
  const { vowels, consonants, vv, cc } = ONEGIN;
  const vc = vowels - vv; // vowel followed by a consonant
  const cv = consonants - cc;
  return {
    P: [
      [vv / (vv + vc), vc / (vv + vc)],
      [cv / (cv + cc), cc / (cv + cc)],
    ],
    vowelShare: vowels / (vowels + consonants),
  };
}

/** Count vowel–vowel and consonant–consonant pairs in a 0/1 sequence (0 = vowel). */
export function pairCounts(seq: readonly number[]): { vv: number; cc: number; mixed: number } {
  let vv = 0;
  let cc = 0;
  let mixed = 0;
  for (let i = 1; i < seq.length; i++) {
    if (seq[i - 1] === 0 && seq[i] === 0) vv++;
    else if (seq[i - 1] === 1 && seq[i] === 1) cc++;
    else mixed++;
  }
  return { vv, cc, mixed };
}
