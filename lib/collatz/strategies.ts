/**
 * Two plausible proof strategies for the Collatz conjecture, run until they break.
 *
 * 1. Induction on residue classes mod 2ᵏ. Under the shortcut map T(n) = n/2 or (3n + 1)/2, the first
 *    k parities of n depend only on n mod 2ᵏ (Terras 1976). If within those k steps the class has
 *    taken o odd steps by some step j with 3ᵒ < 2ʲ, then Tʲ(n) = (3ᵒn + c)/2ʲ < n for every n in the
 *    class beyond a small bound, and the class is "settled": strong induction covers it. The
 *    proportion of unsettled classes tends to 0 as k grows, but never reaches it: the class of
 *    2ᵏ − 1 rises at every one of its first k steps, Tʲ(2ᵏm + 2ᵏ − 1) = 3ʲ2^{k−j}(m + 1) − 1.
 *
 * 2. The probabilistic argument. If parities behave like fair coin flips, each T-step multiplies by
 *    about 3/2 or 1/2, so log n drifts down and every orbit "should" fall. The same argument applies
 *    word for word to T₋(n) = n/2 or (3n − 1)/2 (equivalently, to 3n + 1 on the negative integers),
 *    which has three cycles, with smallest members 1, 5 and 17. So no argument that only uses those
 *    statistics can prove the conjecture.
 */

/** For each k, exact counts of unsettled classes mod 2ᵏ (and 2ᵏ), by dynamic programming over (steps, odd steps). */
export function settledCounts(kMax: number): { k: number; unsettled: bigint; total: bigint; share: number }[] {
  const K = Math.max(1, Math.min(200, Math.floor(kMax)));
  const LOG3 = Math.log2(3);
  const zero = BigInt(0);
  // live[o] = number of parity prefixes of the current length with o odd steps, not yet settled.
  let live: bigint[] = [BigInt(1)];
  const out: { k: number; unsettled: bigint; total: bigint; share: number }[] = [];
  for (let j = 1; j <= K; j++) {
    const next: bigint[] = new Array(j + 1).fill(zero);
    for (let o = 0; o < live.length; o++) {
      if (live[o] === zero) continue;
      next[o] += live[o]; // even step
      next[o + 1] += live[o]; // odd step
    }
    // Prefixes with 3ᵒ < 2ʲ are settled at step j.
    for (let o = 0; o <= j; o++) if (o * LOG3 < j) next[o] = zero;
    live = next;
    const unsettled = live.reduce((a, b) => a + b, zero);
    const total = BigInt(2) ** BigInt(j);
    out.push({ k: j, unsettled, total, share: Number(unsettled) / Number(total) });
  }
  return out;
}

export interface ClassReport {
  residue: number;
  k: number;
  parities: string;
  /** The step at which the class settles, or null if it does not within k steps. */
  settledAt: number | null;
  /** At that step: Tʲ(n) = (3ᵒ n + c)/2ʲ for n ≡ residue (mod 2ᵏ). */
  odd: number;
  c: number;
  /** Every n in the class above this bound drops below itself by that step. */
  bound: number;
}

/** The first k shortcut parities of the residue r mod 2ᵏ, and whether and when its class settles. */
export function classReport(residue: number, k: number): ClassReport {
  const K = Math.max(1, Math.min(26, Math.floor(k)));
  const mod = 2 ** K;
  const r = ((Math.floor(residue) % mod) + mod) % mod;
  // Track Tʲ(n) = (3ᵒ n + c)/2ʲ symbolically for n = r + 2ᵏ m; the parity at step j depends on r only.
  let x = r; // Tʲ(r), exact while j ≤ K since r < 2²⁶
  let odd = 0;
  let c = 0;
  let parities = '';
  for (let j = 1; j <= K; j++) {
    if (x % 2 === 0) {
      parities += '0';
      x = x / 2;
    } else {
      parities += '1';
      x = (3 * x + 1) / 2;
      // (3(3ᵒn + c)/2^{j−1} + 1)/2 = (3^{o+1} n + 3c + 2^{j−1})/2ʲ
      c = 3 * c + 2 ** (j - 1);
      odd++;
    }
    if (3 ** odd < 2 ** j) {
      const bound = c / (2 ** j - 3 ** odd);
      return { residue: r, k: K, parities, settledAt: j, odd, c, bound };
    }
  }
  return { residue: r, k: K, parities, settledAt: null, odd, c, bound: Infinity };
}

/** The unsettled residues mod 2ᵏ (k ≤ 20), in increasing order, up to `limit` of them. */
export function unsettledResidues(k: number, limit = 64): { residues: number[]; count: number } {
  const K = Math.max(1, Math.min(20, Math.floor(k)));
  const residues: number[] = [];
  let count = 0;
  for (let r = 0; r < 2 ** K; r++) {
    if (classReport(r, K).settledAt === null) {
      count++;
      if (residues.length < limit) residues.push(r);
    }
  }
  return { residues, count };
}

export type HeuristicMap = 'plus' | 'minus' | 'five';

export const HEURISTIC_MAPS: readonly { id: HeuristicMap; label: string; multiplier: number; offset: number }[] = [
  { id: 'plus', label: '3n + 1', multiplier: 3, offset: 1 },
  { id: 'minus', label: '3n − 1', multiplier: 3, offset: -1 },
  { id: 'five', label: '5n + 1', multiplier: 5, offset: 1 },
];

export interface CycleCensus {
  map: HeuristicMap;
  /** Starts classified so far (1..n). */
  n: number;
  /** label[i] = index into cycles, −1 for unresolved (escaped the cap), 0 for not yet reached. Stored as cycle index + 1. */
  labels: Int32Array;
  /** The cycles found, each listed from its smallest member, with how many starts end there. */
  cycles: { members: number[]; starts: number }[];
  unresolved: number;
  /** Sum of ln(T(x)/x) over shortcut steps taken, and the number of steps and odd steps. */
  logSum: number;
  steps: number;
  oddSteps: number;
}

/** Values above this are treated as escaping (the 5n + 1 orbits that appear to diverge). */
const ESCAPE = 2 ** 50;
const STEP_CAP = 5000;

export function startCensus(map: HeuristicMap, N: number): CycleCensus {
  return { map, n: 0, labels: new Int32Array(Math.max(2, N + 1)), cycles: [], unresolved: 0, logSum: 0, steps: 0, oddSteps: 0 };
}

/** Classify the next starts, up to `until` (and the census size). Mutates and returns the census. */
export function advanceCensus(census: CycleCensus, until: number): CycleCensus {
  const spec = HEURISTIC_MAPS.find((m) => m.id === census.map) ?? HEURISTIC_MAPS[0];
  const { multiplier: q, offset: b } = spec;
  const labels = census.labels;
  const N = labels.length - 1;
  const last = Math.min(N, until);
  for (let n = census.n + 1; n <= last; n++) {
    const path = new Map<number, number>();
    let x = n;
    let label = 0;
    for (let k = 0; ; k++) {
      if (x < n && x >= 1) {
        label = labels[x];
        break;
      }
      if (path.has(x)) {
        // A new cycle: collect it from x, listed from its smallest member.
        const members: number[] = [];
        let y = x;
        do {
          members.push(y);
          y = y % 2 === 0 ? y / 2 : (q * y + b) / 2;
        } while (y !== x && members.length < 10_000);
        const min = Math.min(...members);
        const at = members.indexOf(min);
        census.cycles.push({ members: members.slice(at).concat(members.slice(0, at)), starts: 0 });
        label = census.cycles.length;
        break;
      }
      if (x > ESCAPE || k >= STEP_CAP) {
        label = -1;
        break;
      }
      path.set(x, k);
      const odd = x % 2 !== 0;
      const y = odd ? (q * x + b) / 2 : x / 2;
      census.logSum += Math.log(y / x);
      census.steps++;
      if (odd) census.oddSteps++;
      x = y;
    }
    labels[n] = label;
    if (label > 0) census.cycles[label - 1].starts++;
    else census.unresolved++;
  }
  census.n = last;
  return census;
}

/** The heuristic's mean of ln(T(x)/x) per shortcut step: ½ ln(q/4) for multiplier q. */
export function predictedDrift(multiplier: number): number {
  return 0.5 * Math.log(multiplier / 4);
}
