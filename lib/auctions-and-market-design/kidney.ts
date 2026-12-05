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
 * enumerating every allowed cycle and chain and searching over sets of
 * members, remembering the best answer for every set already decided.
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
 * For the lowest undecided member, either leave it out or pick one exchange
 * it leads; the best total for each set of decided members is memoised, so
 * the search visits at most 2ⁿ states (n ≤ 30).
 */
export function maxTransplants(pool: readonly Pair[], exchanges: readonly Exchange[], nodeLimit = 2_000_000): Solution {
  const n = pool.length;
  if (n > 30) throw new Error('maxTransplants handles pools of at most 30 members');
  // exchanges grouped by their lowest member, as bitmasks
  const byNode: { mask: number; k: number }[][] = Array.from({ length: n }, () => []);
  exchanges.forEach((e, k) => {
    let mask = 0;
    for (const v of e.nodes) mask |= 1 << v;
    byNode[Math.min(...e.nodes)].push({ mask, k });
  });
  const full = n === 30 ? 0x3fffffff : (1 << n) - 1;
  // best(mask): the most transplants among members not in mask. Memoised over the
  // sets of members already decided, branching on the lowest undecided member:
  // either it joins one exchange it leads, or it is left out.
  const memo = new Map<number, number>();
  let visited = 0;
  const best = (mask: number): number => {
    if (mask === full) return 0;
    const hit = memo.get(mask);
    if (hit !== undefined) return hit;
    if (++visited > nodeLimit) return 0;
    let i = 0;
    while (mask & (1 << i)) i++;
    let value = best(mask | (1 << i));
    for (const { mask: em, k } of byNode[i]) {
      if (em & mask) continue;
      const v = exchanges[k].transplants + best(mask | em);
      if (v > value) value = v;
    }
    memo.set(mask, value);
    return value;
  };
  const total = best(0);
  // walk the memo to recover one optimal set of exchanges
  const chosen: Exchange[] = [];
  let mask = 0;
  let left = total;
  while (left > 0 && mask !== full) {
    let i = 0;
    while (mask & (1 << i)) i++;
    const after = (m: number) => (m === full ? 0 : (memo.get(m) ?? -Infinity));
    const pick = byNode[i].find(({ mask: em, k }) => !(em & mask) && exchanges[k].transplants + after(mask | em) === left);
    if (pick) {
      chosen.push(exchanges[pick.k]);
      mask |= pick.mask;
      left -= exchanges[pick.k].transplants;
    } else mask |= 1 << i;
  }
  return { exchanges: chosen, transplants: total, nodesVisited: visited, exact: visited <= nodeLimit };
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

/** Chance a random donor can give to a patient of this type with this crossmatch probability. */
export function donorMatchChance(patient: BloodType, pra: number): number {
  return BLOOD_TYPES.reduce((s, d) => s + (bloodCompatible(d, patient) ? BLOOD_FREQUENCIES[d] * (1 - pra) : 0), 0);
}

/** The sensitisation mixture used by randomPool: 70% low (5%), 20% medium (45%), 10% high (90%). */
const PRA_MIX: readonly { share: number; pra: number }[] = [
  { share: 0.7, pra: 0.05 },
  { share: 0.2, pra: 0.45 },
  { share: 0.1, pra: 0.9 },
];

/**
 * Blood types of patients in the population, and among pairs whose donor
 * cannot give to them directly (the pairs that end up in an exchange pool),
 * computed exactly from the blood-type frequencies and PRA mixture.
 */
export function poolComposition(): Record<BloodType, { population: number; pool: number; incompatibleChance: number }> {
  const out = {} as Record<BloodType, { population: number; pool: number; incompatibleChance: number }>;
  let total = 0;
  for (const t of BLOOD_TYPES) {
    const direct = PRA_MIX.reduce((s, { share, pra }) => s + share * donorMatchChance(t, pra), 0);
    const inc = 1 - direct;
    out[t] = { population: BLOOD_FREQUENCIES[t], pool: BLOOD_FREQUENCIES[t] * inc, incompatibleChance: inc };
    total += BLOOD_FREQUENCIES[t] * inc;
  }
  for (const t of BLOOD_TYPES) out[t].pool /= total;
  return out;
}

export interface StudyConfig {
  label: string;
  cycleLen: number;
  chainLen: number;
  altruists: number;
}

/** The exchange designs compared in the cycle study. */
export const STUDY_CONFIGS: readonly StudyConfig[] = [
  { label: 'Pairwise swaps only', cycleLen: 2, chainLen: 0, altruists: 0 },
  { label: 'Cycles of up to 3', cycleLen: 3, chainLen: 0, altruists: 0 },
  { label: 'Cycles of 3 + one altruist chain', cycleLen: 3, chainLen: 4, altruists: 1 },
];

/**
 * Average share of patients transplanted over `pools` random pools of a
 * given size, for each design. The same patients are used for every design:
 * the altruist is drawn last, and simply ignored when a design has none.
 */
export function studyAtSize(rand: Rand, pairs: number, pools: number): number[] {
  const sums = STUDY_CONFIGS.map(() => 0);
  for (let k = 0; k < pools; k++) {
    const { pool, edges } = randomPool(rand, pairs, 1);
    const noAltruist = pool.filter((p) => !p.altruist);
    STUDY_CONFIGS.forEach((c, i) => {
      const P = c.altruists > 0 ? pool : noAltruist;
      sums[i] += solvePool(P, edges, c.cycleLen, c.chainLen).transplants / pairs;
    });
  }
  return sums.map((s) => s / Math.max(1, pools));
}

/**
 * The pool without some members (a patient who has left, a donor who has
 * withdrawn), renumbered so ids are positions again. `original[k]` is the
 * old id of new member k.
 */
export function subPool(pool: readonly Pair[], edges: readonly boolean[][], removed: ReadonlySet<number>) {
  const original = pool.filter((p) => !removed.has(p.id)).map((p) => p.id);
  return {
    pool: original.map((old, k) => ({ ...pool[old], id: k })),
    edges: original.map((a) => original.map((b) => edges[a][b])),
    original,
  };
}
