/**
 * Kidney exchange (Roth, Sönmez & Ünver 2004, 2005, 2007).
 *
 * A patient with a willing but incompatible donor joins a pool as a pair.
 * Pair i's donor can give to pair j's patient if their blood types are
 * compatible and the patient has no antibodies against that donor (a
 * positive crossmatch, more likely for highly sensitised patients). The
 * pool is a directed graph. A cycle i → j → … → i is a swap: every donor in
 * it gives and every patient in it receives, so cycles must be short
 * (operations are simultaneous). A chain starts with an altruistic donor who
 * needs nothing back and runs through pairs.
 *
 * The exchange chooses disjoint cycles (length ≤ L) and chains (≤ C pairs)
 * to maximise the number of transplants. That is NP-hard for L ≥ 3
 * (Abraham, Blum & Sandholm 2007); for a small pool we solve it exactly by
 * enumerating every allowed cycle and chain and running branch and bound.
 */
import type { Rand } from './random';

export type BloodType = 'O' | 'A' | 'B' | 'AB';

export const BLOOD_TYPES: readonly BloodType[] = ['O', 'A', 'B', 'AB'];

/** ABO compatibility: O gives to all, A to A and AB, B to B and AB, AB only to AB. */
export function bloodCompatible(donor: BloodType, patient: BloodType): boolean {
  if (donor === 'O') return true;
  if (donor === 'AB') return patient === 'AB';
  return patient === donor || patient === 'AB';
}

/**
 * Approximate US blood type frequencies (O 44%, A 42%, B 10%, AB 4% in the
 * white population; Roth, Sönmez & Ünver 2007 use similar shares). Used only
 * to generate random pools.
 */
export const BLOOD_FREQUENCIES: Record<BloodType, number> = { O: 0.44, A: 0.42, B: 0.1, AB: 0.04 };

export interface Pair {
  id: number;
  patient: BloodType;
  donor: BloodType;
  /** probability that this patient has a positive crossmatch with a random donor (sensitisation, PRA) */
  pra: number;
  /** altruistic donors have no patient */
  altruist?: boolean;
}

function drawType(rand: Rand): BloodType {
  const u = rand();
  let acc = 0;
  for (const t of BLOOD_TYPES) {
    acc += BLOOD_FREQUENCIES[t];
    if (u < acc) return t;
  }
  return 'AB';
}

/**
 * A random pool of incompatible pairs and altruistic donors. Pairs are drawn
 * until `pairs` incompatible ones are found (compatible pairs would simply
 * transplant directly). Patients are low, medium or highly sensitised with
 * crossmatch probabilities 5%, 45% and 90%, as in Saidman et al. (2006).
 */
export function randomPool(rand: Rand, pairs: number, altruists: number): { pool: Pair[]; edges: boolean[][] } {
  const pool: Pair[] = [];
  let guard = 0;
  while (pool.length < pairs && guard++ < 10000) {
    const patient = drawType(rand);
    const donor = drawType(rand);
    const u = rand();
    const pra = u < 0.7 ? 0.05 : u < 0.9 ? 0.45 : 0.9;
    // the pair is in the pool only if it cannot transplant directly
    const direct = bloodCompatible(donor, patient) && rand() >= pra;
    if (!direct) pool.push({ id: pool.length, patient, donor, pra });
  }
  for (let a = 0; a < altruists; a++) pool.push({ id: pool.length, patient: 'O', donor: drawType(rand), pra: 0, altruist: true });
  const edges = pool.map((from) =>
    pool.map((to) => !to.altruist && from.id !== to.id && bloodCompatible(from.donor, to.patient) && rand() >= to.pra)
  );
  return { pool, edges };
}

export interface Exchange {
  kind: 'cycle' | 'chain';
  /** pair ids in order; a chain starts with its altruist */
  nodes: number[];
  /** transplants performed: the cycle length, or the chain's pairs */
  transplants: number;
}

/** Every simple cycle of length ≤ maxLen among pairs, each listed once (smallest id first). */
export function enumerateCycles(pool: readonly Pair[], edges: readonly boolean[][], maxLen: number): Exchange[] {
  const out: Exchange[] = [];
  const pairs = pool.filter((p) => !p.altruist).map((p) => p.id);
  const path: number[] = [];
  const dfs = (start: number, v: number) => {
    for (const w of pairs) {
      if (!edges[v][w]) continue;
      if (w === start && path.length >= 2) out.push({ kind: 'cycle', nodes: path.slice(), transplants: path.length });
      if (w <= start || path.includes(w) || path.length >= maxLen) continue;
      path.push(w);
      dfs(start, w);
      path.pop();
    }
  };
  for (const s of pairs) {
    path.length = 0;
    path.push(s);
    dfs(s, s);
  }
  return out;
}

/** Every chain from an altruist through 1..maxLen distinct pairs (it may stop at any pair). */
export function enumerateChains(pool: readonly Pair[], edges: readonly boolean[][], maxLen: number): Exchange[] {
  const out: Exchange[] = [];
  const pairs = pool.filter((p) => !p.altruist).map((p) => p.id);
  for (const a of pool.filter((p) => p.altruist)) {
    const path = [a.id];
    const dfs = (v: number) => {
      for (const w of pairs) {
        if (!edges[v][w] || path.includes(w)) continue;
        path.push(w);
        out.push({ kind: 'chain', nodes: path.slice(), transplants: path.length - 1 });
        if (path.length - 1 < maxLen) dfs(w);
        path.pop();
      }
    };
    dfs(a.id);
  }
  return out;
}

export interface Solution {
  exchanges: Exchange[];
  transplants: number;
  /** how many partial selections the search visited, to show the cost of exactness */
  nodesVisited: number;
  /** false if the search hit its node limit, so the answer may not be the maximum */
  exact: boolean;
}

/**
 * The exact maximum: choose disjoint exchanges with the most transplants.
 * Branch and bound over pairs in id order: for the lowest uncovered pair,
 * either leave it out or pick one exchange that contains it.
 */
export function maxTransplants(pool: readonly Pair[], exchanges: readonly Exchange[], nodeLimit = 2_000_000): Solution {
  const n = pool.length;
  const byNode: Exchange[][] = Array.from({ length: n }, () => []);
  for (const e of exchanges) byNode[Math.min(...e.nodes)].push(e);
  // longest exchanges first finds good solutions early
  byNode.forEach((list) => list.sort((a, b) => b.transplants - a.transplants));
  const used = new Array(n).fill(false);
  let best: Exchange[] = [];
  let bestCount = 0;
  let visited = 0;
  const chosen: Exchange[] = [];
  const remainingPairs = (from: number) => {
    let c = 0;
    for (let i = from; i < n; i++) if (!used[i] && !pool[i].altruist) c++;
    return c;
  };
  const go = (i: number, count: number) => {
    if (++visited > nodeLimit) return;
    while (i < n && used[i]) i++;
    if (count > bestCount) {
      bestCount = count;
      best = chosen.slice();
    }
    if (i >= n) return;
    // bound: even covering every remaining pair cannot beat the best
    if (count + remainingPairs(i) <= bestCount) return;
    for (const e of byNode[i]) {
      if (e.nodes.some((v) => used[v])) continue;
      e.nodes.forEach((v) => (used[v] = true));
      chosen.push(e);
      go(i + 1, count + e.transplants);
      chosen.pop();
      e.nodes.forEach((v) => (used[v] = false));
    }
    // leave pair i out
    used[i] = true;
    go(i + 1, count);
    used[i] = false;
  };
  go(0, 0);
  return { exchanges: best, transplants: bestCount, nodesVisited: visited, exact: visited <= nodeLimit };
}

/**
 * A greedy exchange for comparison: repeatedly take the longest remaining
 * exchange that does not clash, as a clearinghouse matching pairs as they
 * are found might.
 */
export function greedyTransplants(pool: readonly Pair[], exchanges: readonly Exchange[]): Solution {
  const used = new Set<number>();
  const chosen: Exchange[] = [];
  const order = exchanges.slice().sort((a, b) => b.transplants - a.transplants || a.nodes[0] - b.nodes[0]);
  for (const e of order) {
    if (e.nodes.some((v) => used.has(v))) continue;
    e.nodes.forEach((v) => used.add(v));
    chosen.push(e);
  }
  return { exchanges: chosen, transplants: chosen.reduce((s, e) => s + e.transplants, 0), nodesVisited: chosen.length, exact: false };
}

/** Solve a pool with the given limits: cycles up to `cycleLen`, chains up to `chainLen` pairs. */
export function solvePool(pool: readonly Pair[], edges: readonly boolean[][], cycleLen: number, chainLen: number): Solution {
  const ex = [...(cycleLen >= 2 ? enumerateCycles(pool, edges, cycleLen) : []), ...(chainLen >= 1 ? enumerateChains(pool, edges, chainLen) : [])];
  return maxTransplants(pool, ex);
}
