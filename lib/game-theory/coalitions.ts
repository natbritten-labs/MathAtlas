/** What a group of players can win together, and ways of sharing it. */

/** worth[S] is what the players in the bit set S can win on their own. worth[0] is 0. */
export type Worth = readonly number[];

export function orders(n: number): number[][] {
  if (n === 0) return [[]];
  return orders(n - 1).flatMap((o) => Array.from({ length: n }, (_, k) => [...o.slice(0, k), n - 1, ...o.slice(k)]));
}

/** What each player adds when they arrive in this order. */
export function additions(worth: Worth, order: readonly number[]): number[] {
  const adds = order.map(() => 0);
  let here = 0;
  for (const p of order) {
    adds[p] = worth[here | (1 << p)] - worth[here];
    here |= 1 << p;
  }
  return adds;
}

/** Shapley, 1953: the average of what a player adds, over every order of arrival. */
export function shapley(worth: Worth): number[] {
  const n = Math.log2(worth.length);
  const all = orders(n);
  const sum = Array.from({ length: n }, () => 0);
  for (const o of all) additions(worth, o).forEach((v, p) => { sum[p] += v; });
  return sum.map((v) => v / all.length);
}

/** The groups that would do better alone than under this division, with how much they would gain. */
export function objections(worth: Worth, shares: readonly number[]): { group: number; gain: number }[] {
  return worth.flatMap((w, s) => {
    const have = shares.reduce((t, v, p) => t + ((s >> p) & 1 ? v : 0), 0);
    return s > 0 && w > have + 1e-9 ? [{ group: s, gain: w - have }] : [];
  });
}

/**
 * The core of a three-player game: the divisions no group can object to, as the corners of a polygon.
 * One corner means a single division; none means that every division can be upset.
 */
export function core3(worth: Worth): [number, number, number][] {
  const all = worth[7];
  // Each player gets at least what they make alone, and at most what they add to the other two.
  const rules: { p: number; at: number; least: boolean }[] = [0, 1, 2].flatMap((p) => [{ p, at: worth[1 << p], least: true }, { p, at: all - worth[7 ^ (1 << p)], least: false }]);
  const ok = (x: readonly number[]) => rules.every((r) => (r.least ? x[r.p] >= r.at - 1e-9 : x[r.p] <= r.at + 1e-9));
  const found: [number, number, number][] = [];
  rules.forEach((r, i) => rules.slice(i + 1).forEach((s) => {
    if (r.p === s.p) return;
    const x: [number, number, number] = [0, 0, 0];
    x[r.p] = r.at;
    x[s.p] = s.at;
    x[3 - r.p - s.p] = all - r.at - s.at;
    if (ok(x) && !found.some((f) => f.every((v, k) => Math.abs(v - x[k]) < 1e-9))) found.push(x);
  }));
  if (found.length < 3) return found;
  // In order around the middle, so that they can be drawn.
  const [cx, cy] = [0, 1].map((k) => found.reduce((s, f) => s + f[k], 0) / found.length);
  return found.sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx));
}

export interface VotingRule {
  weights: readonly number[];
  /** Members needed. */
  members: number;
  /** Weight needed. */
  weight: number;
  /** With this many members in favour the weight no longer matters. */
  enough: number;
}

export const passes = (r: VotingRule, yes: readonly boolean[]): boolean => {
  const count = yes.filter(Boolean).length;
  return count >= r.members && (count >= r.enough || r.weights.reduce((s, w, i) => s + (yes[i] ? w : 0), 0) >= r.weight);
};

/** Sums of all subsets, grouped by size and sorted. */
function subsetSums(w: readonly number[]): Float64Array[] {
  let lists: number[][] = [[0]];
  for (const x of w) {
    const next = [...lists.map((l) => [...l]), []];
    lists.forEach((l, k) => { for (const v of l) next[k + 1].push(v + x); });
    lists = next;
  }
  return lists.map((l) => Float64Array.from(l).sort());
}

const chooseCount = (n: number, k: number): number => { let c = 1; for (let i = 0; i < k; i++) c = (c * (n - i)) / (i + 1); return Math.round(c); };

/**
 * Exact voting power. A member is decisive for a group of others that fails without them and passes with them.
 * Groups are counted by splitting the others into two halves, so 2²⁶ of them take a few milliseconds.
 * `swing` is the chance of being decisive when everybody else tosses a coin (Penrose and Banzhaf); `shapley` averages over orders of
 * joining (Shapley and Shubik, 1954). Whole-number weights keep every count exact.
 */
export function votingPower(r: VotingRule): { swing: number[]; shapley: number[]; passing: number } {
  const n = r.weights.length;
  const halves = (w: readonly number[]) => { const h = Math.floor(w.length / 2); return [subsetSums(w.slice(0, h)), subsetSums(w.slice(h))] as const; };
  /** Groups of each size with at least this weight. */
  const heavy = ([a, b]: readonly [Float64Array[], Float64Array[]], size: number, need: number): number => {
    let count = 0;
    for (let i = Math.max(0, size - b.length + 1); i < a.length && i <= size; i++) {
      const x = a[i];
      const y = b[size - i];
      let k = y.length;
      for (let p = 0; p < x.length; p++) {
        while (k > 0 && x[p] + y[k - 1] >= need) k--;
        count += y.length - k;
      }
    }
    return count;
  };
  const winning = (h: readonly [Float64Array[], Float64Array[]], others: number, size: number, extra: number, extraWeight: number) => {
    const count = size + extra;
    if (count < r.members) return 0;
    if (count >= r.enough) return chooseCount(others, size);
    return heavy(h, size, r.weight - extraWeight);
  };
  const swing: number[] = [];
  const shapley: number[] = [];
  for (let i = 0; i < n; i++) {
    const h = halves(r.weights.filter((_, k) => k !== i));
    let sum = 0;
    let index = 0;
    for (let s = 0; s < n; s++) {
      const c = winning(h, n - 1, s, 1, r.weights[i]) - winning(h, n - 1, s, 0, 0);
      sum += c;
      index += c / chooseCount(n - 1, s) / n;
    }
    swing.push(sum / 2 ** (n - 1));
    shapley.push(index);
  }
  const all = halves(r.weights);
  let pass = 0;
  for (let s = 0; s <= n; s++) pass += winning(all, n, s, 0, 0);
  return { swing, shapley, passing: pass / 2 ** n };
}
