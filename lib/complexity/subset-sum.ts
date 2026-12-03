/**
 * Subset Sum: given positive integers a₀ … aₙ₋₁ and a target T, is there a
 * subset adding up to exactly T?
 *
 * Checking a proposed subset costs at most n additions. Finding one, as far as
 * anyone knows, costs exponential time in the worst case: brute force tries up
 * to 2ⁿ subsets, and meet in the middle (Horowitz & Sahni 1974) lists 2^(n/2)
 * sums on each side and scans them.
 *
 * Subsets are boolean arrays indexed 0 … n−1 (true = tile chosen).
 */

export interface SubsetSumInstance {
  values: number[];
  target: number;
  /** The hidden subset used to make the target reachable (null for a random target). */
  planted: boolean[] | null;
}

/**
 * A random instance with a planted solution. Values are uniform in
 * [1, maxValue]; by default maxValue ≈ 2ⁿ, so a typical instance has only a
 * handful of solutions and search really has to look. Each tile joins the
 * planted subset with probability ½ (at least one tile is always chosen).
 */
export function generateInstance(
  n: number,
  rng: () => number,
  maxValue: number = Math.max(16, Math.min(2 ** n, 2 ** 40))
): SubsetSumInstance {
  const values: number[] = [];
  for (let i = 0; i < n; i++) values.push(1 + Math.floor(rng() * maxValue));
  const planted = values.map(() => rng() < 0.5);
  if (n > 0 && !planted.some(Boolean)) planted[Math.floor(rng() * n)] = true;
  return { values, target: subsetSum(values, planted), planted };
}

/** A random target near half the total — usually (not always) a no-instance when values are large. */
export function randomTargetInstance(n: number, rng: () => number, maxValue?: number): SubsetSumInstance {
  const { values } = generateInstance(n, rng, maxValue);
  const total = values.reduce((s, v) => s + v, 0);
  return { values, target: Math.floor(total * (0.35 + 0.3 * rng())), planted: null };
}

/** Sum of the chosen values — the whole of “checking”: one addition per tile. */
export function subsetSum(values: number[], subset: boolean[]): number {
  let s = 0;
  for (let i = 0; i < values.length; i++) if (subset[i]) s += values[i];
  return s;
}

/** The verifier: does this certificate (subset) hit the target? */
export function verify(instance: SubsetSumInstance, subset: boolean[]): boolean {
  return subset.length === instance.values.length && subsetSum(instance.values, subset) === instance.target;
}

/** Number of trailing zeros of a positive 32-bit integer. */
function ctz(i: number): number {
  return 31 - Math.clz32(i & -i);
}

/**
 * Resumable brute force over all 2ⁿ subsets in Gray-code order, so consecutive
 * subsets differ in one tile and each step is a single addition or
 * subtraction. Call `step(k)` repeatedly (e.g. in 10 ms slices) until `done`.
 * Supports n ≤ 31.
 */
export class BruteForceSearch {
  readonly n: number;
  readonly total: number;
  readonly values: number[];
  readonly target: number;
  /** Current subset, as 0/1 per tile. */
  readonly mask: Uint8Array;
  /** Subsets examined so far (the empty subset counts as the first). */
  examined = 0;
  /** The first subset found that hits the target, or null. */
  found: boolean[] | null = null;
  private sum = 0;

  constructor(instance: SubsetSumInstance, limit = Infinity) {
    this.n = instance.values.length;
    if (this.n > 31) throw new Error('BruteForceSearch supports n ≤ 31');
    this.values = instance.values;
    this.target = instance.target;
    this.total = Math.min(2 ** this.n, limit);
    this.mask = new Uint8Array(this.n);
  }

  get done(): boolean {
    return this.found !== null || this.examined >= this.total;
  }

  /** Examine up to `count` more subsets; returns how many were examined. */
  step(count: number): number {
    const { mask, values, target } = this;
    let k = 0;
    while (k < count && !this.done) {
      const i = this.examined;
      if (i > 0) {
        const b = ctz(i);
        if (mask[b]) {
          mask[b] = 0;
          this.sum -= values[b];
        } else {
          mask[b] = 1;
          this.sum += values[b];
        }
      }
      this.examined++;
      k++;
      if (this.sum === target) this.found = Array.from(mask, (x) => x === 1);
    }
    return k;
  }

  /** Run to completion (for tests and small n). */
  run(): this {
    while (!this.done) this.step(1 << 20);
    return this;
  }
}

/** All 2^len subset sums of values[offset … offset+len−1], with their bitmasks. */
function listSums(values: number[], offset: number, len: number): { sum: number; bits: number }[] {
  const out: { sum: number; bits: number }[] = [{ sum: 0, bits: 0 }];
  for (let j = 0; j < len; j++) {
    const v = values[offset + j];
    const size = out.length;
    for (let t = 0; t < size; t++) out.push({ sum: out[t].sum + v, bits: out[t].bits | (1 << j) });
  }
  return out;
}

/**
 * Meet in the middle (Horowitz & Sahni 1974). Split the tiles into a left and
 * right half, list the 2^(n/2) subset sums of each, sort the left ascending
 * and the right descending, then walk two pointers: if L[i] + R[j] is too
 * small advance i, too big advance j. About 2·2^(n/2) sums listed, at most as
 * many comparisons, plus the sorting — still exponential, but the square root
 * of brute force. The scan is resumable through `step`.
 */
export class MeetInTheMiddle {
  readonly n: number;
  readonly half: number;
  readonly target: number;
  /** Left-half sums, ascending. */
  readonly left: { sum: number; bits: number }[];
  /** Right-half sums, descending. */
  readonly right: { sum: number; bits: number }[];
  /** Sums written down while listing both halves: 2^⌊n/2⌋ + 2^⌈n/2⌉. */
  readonly listed: number;
  i = 0;
  j = 0;
  comparisons = 0;
  found: boolean[] | null = null;

  constructor(instance: SubsetSumInstance) {
    const { values, target } = instance;
    this.n = values.length;
    if (this.n > 60) throw new Error('MeetInTheMiddle supports n ≤ 60');
    this.half = Math.floor(this.n / 2);
    this.target = target;
    this.left = listSums(values, 0, this.half).sort((a, b) => a.sum - b.sum);
    this.right = listSums(values, this.half, this.n - this.half).sort((a, b) => b.sum - a.sum);
    this.listed = this.left.length + this.right.length;
  }

  get done(): boolean {
    return this.found !== null || this.i >= this.left.length || this.j >= this.right.length;
  }

  /** Total work counted: sums listed plus comparisons made in the scan. */
  get work(): number {
    return this.listed + this.comparisons;
  }

  step(count: number): number {
    let k = 0;
    while (k < count && !this.done) {
      const s = this.left[this.i].sum + this.right[this.j].sum;
      this.comparisons++;
      k++;
      if (s === this.target) {
        const lb = this.left[this.i].bits;
        const rb = this.right[this.j].bits;
        this.found = Array.from({ length: this.n }, (_, t) =>
          t < this.half ? (lb >> t) & 1 : (rb >> (t - this.half)) & 1
        ).map((x) => x === 1);
      } else if (s < this.target) this.i++;
      else this.j++;
    }
    return k;
  }

  run(): this {
    while (!this.done) this.step(1 << 20);
    return this;
  }
}

/**
 * Pseudo-polynomial dynamic programming: which sums 0 … T are reachable?
 * O(n·T) time — fast when T is small, hopeless when T has many digits.
 * Used in tests as an independent check.
 */
export function reachableByDP(values: number[], target: number): boolean {
  if (target < 0) return false;
  const reach = new Uint8Array(target + 1);
  reach[0] = 1;
  for (const v of values) {
    for (let s = target; s >= v; s--) if (reach[s - v]) reach[s] = 1;
  }
  return reach[target] === 1;
}
