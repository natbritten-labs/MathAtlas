import { mulberry32 } from '../supply-and-demand/markets';

/**
 * Contagion through a network of interbank loans.
 *
 * The cascade model follows Gai and Kapadia (2010). Each bank has a balance
 * sheet of size 1: a share `interbank` lent to other banks, split equally
 * among its borrowers, and a capital buffer `capital`. A borrower that fails
 * repays nothing, so a bank fails once the loans it has lost exceed its
 * capital. Banks with few borrowers are vulnerable (one loss can sink them);
 * banks with many are protected by diversification. The network is random,
 * each possible loan existing with the same probability, so the average
 * number of borrowers per bank is the connectivity z.
 *
 * The clearing model follows Eisenberg and Noe (2001): when banks cannot pay
 * in full they pay what they can, pro rata, and the clearing vector is the
 * set of payments consistent with everyone else’s.
 */

export interface Network {
  n: number;
  /** lends[i] = the banks that i has lent to (i loses if they fail) */
  lends: number[][];
}

/** A random lending network on n banks where each bank lends to z others on average. */
export function randomNetwork(n: number, z: number, seed = 1): Network {
  const rng = mulberry32(seed);
  const prob = Math.min(1, z / (n - 1));
  const lends: number[][] = Array.from({ length: n }, () => []);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j && rng() < prob) lends[i].push(j);
  return { n, lends };
}

export interface BalanceSheet {
  /** share of assets lent to other banks */
  interbank: number;
  /** capital buffer as a share of assets */
  capital: number;
}

/** Gai and Kapadia’s baseline: 20% of assets lent to other banks, 4% capital. */
const DEFAULT_SHEET: BalanceSheet = { interbank: 0.2, capital: 0.04 };

/** Whether a bank lending to `degree` others fails if just one of them does. */
export function isVulnerable(degree: number, s: BalanceSheet = DEFAULT_SHEET): boolean {
  return degree > 0 && s.interbank / degree > s.capital;
}

/**
 * Knock out the `initial` banks and let failures spread. Returns the banks
 * that fail in each round (round 0 is the initial shock).
 */
export function cascade(net: Network, initial: readonly number[], s: BalanceSheet = DEFAULT_SHEET): number[][] {
  const failed = new Uint8Array(net.n);
  for (const i of initial) failed[i] = 1;
  const rounds = [[...initial]];
  for (;;) {
    const next: number[] = [];
    for (let i = 0; i < net.n; i++) {
      if (failed[i]) continue;
      const deg = net.lends[i].length;
      if (!deg) continue;
      let lost = 0;
      for (const j of net.lends[i]) lost += failed[j];
      if ((lost / deg) * s.interbank > s.capital + 1e-12) next.push(i);
    }
    if (!next.length) break;
    for (const i of next) failed[i] = 1;
    rounds.push(next);
  }
  return rounds;
}

/** Share of banks that fail in a cascade. */
export function cascadeSize(rounds: readonly number[][], n: number): number {
  return rounds.reduce((s, r) => s + r.length, 0) / n;
}

/** Gai and Kapadia count a shock as contagious if more than 5% of banks fail. */
const CONTAGION_THRESHOLD = 0.05;

export interface SweepPoint {
  z: number;
  /** share of trials where a single failure spread to more than 5% of banks */
  frequency: number;
  /** average share of banks failing in those trials */
  extent: number;
}

/**
 * The robust-yet-fragile curve: for each connectivity, knock out one random
 * bank in `trials` random networks and record how often contagion breaks out
 * and how far it goes when it does.
 */
export function contagionPoint(n: number, z: number, trials: number, s: BalanceSheet = DEFAULT_SHEET, seed = 1): SweepPoint {
  const rng = mulberry32(seed);
  let hits = 0;
  let total = 0;
  for (let k = 0; k < trials; k++) {
    const net = randomNetwork(n, z, Math.floor(rng() * 2 ** 31));
    const size = cascadeSize(cascade(net, [Math.floor(rng() * n)], s), n);
    if (size > CONTAGION_THRESHOLD) {
      hits++;
      total += size;
    }
  }
  return { z, frequency: hits / trials, extent: hits ? total / hits : 0 };
}

/**
 * Eisenberg–Noe clearing. `owes[i][j]` is what bank i owes bank j and
 * `outside[i]` its assets outside the banking system. Each bank pays the
 * smaller of what it owes and what it has, its outside assets plus what it
 * is paid, sharing payments among creditors in proportion to the debts.
 * Solved by the fictitious default algorithm: assume the current set of
 * defaulters, solve the linear equations for their payments, add any bank
 * that now cannot pay, and repeat (at most n rounds). Returns the greatest
 * clearing vector and the round in which each bank defaulted (−1 if never).
 */
export function clearingVector(owes: readonly number[][], outside: readonly number[]) {
  const n = outside.length;
  const total = owes.map((row) => row.reduce((a, b) => a + b, 0));
  const share = owes.map((row, i) => row.map((v) => (total[i] > 0 ? v / total[i] : 0)));
  const defaultRound = new Array<number>(n).fill(-1);
  let pay = [...total];
  for (let round = 0; round <= n; round++) {
    const income = (i: number) => outside[i] + pay.reduce((s, pj, j) => s + share[j][i] * pj, 0);
    const newly = [];
    for (let i = 0; i < n; i++) if (defaultRound[i] < 0 && income(i) < total[i] - 1e-9) newly.push(i);
    if (!newly.length) break;
    for (const i of newly) defaultRound[i] = round;
    pay = solveDefaulters(total, share, outside, defaultRound);
  }
  return { pay, total, defaultRound };
}

/** Payments when the banks with defaultRound ≥ 0 pay everything they receive and the rest pay in full. */
function solveDefaulters(total: number[], share: number[][], outside: readonly number[], defaultRound: number[]): number[] {
  const D = defaultRound.flatMap((r, i) => (r >= 0 ? [i] : []));
  const m = D.length;
  // p_i − Σ_{j∈D} share[j][i] p_j = outside_i + Σ_{j∉D} share[j][i] total_j for i ∈ D
  const A = D.map((i) => D.map((j) => (i === j ? 1 : 0) - share[j][i]));
  const b = D.map((i) => outside[i] + total.reduce((s, t, j) => s + (defaultRound[j] < 0 ? share[j][i] * t : 0), 0));
  for (let c = 0; c < m; c++) {
    let piv = c;
    for (let r = c + 1; r < m; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r;
    [A[c], A[piv]] = [A[piv], A[c]];
    [b[c], b[piv]] = [b[piv], b[c]];
    for (let r = 0; r < m; r++) {
      if (r === c || !A[r][c]) continue;
      const k = A[r][c] / A[c][c];
      for (let q = c; q < m; q++) A[r][q] -= k * A[c][q];
      b[r] -= k * b[c];
    }
  }
  const pay = [...total];
  D.forEach((i, k) => (pay[i] = Math.max(0, Math.min(total[i], b[k] / A[k][k]))));
  return pay;
}
