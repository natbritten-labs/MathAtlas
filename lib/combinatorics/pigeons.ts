/** Extremal questions: how large can a collection grow before something is forced? */

/* Families of subsets of {0, …, n − 1}, written as bit masks. */

export const popcount = (m: number): number => {
  let c = 0;
  for (let v = m; v; v &= v - 1) c++;
  return c;
};

export const contains = (big: number, small: number): boolean => (big & small) === small;

/** Pairs in the family where one set holds the other. An antichain has none. */
export function comparablePairs(family: readonly number[]): [number, number][] {
  const out: [number, number][] = [];
  for (const a of family) for (const b of family) if (a !== b && contains(b, a)) out.push([a, b]);
  return out;
}

/**
 * The share of all n! ways to build the full set one element at a time that pass through the set:
 * 1 / C(n, size). For an antichain the shares add up to at most one.
 */
export function chainShare(n: number, mask: number): number {
  const k = popcount(mask);
  let c = 1;
  for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i;
  return 1 / c;
}

/**
 * The symmetric chains of de Bruijn, van Ebbenhorst Tengbergen and Kruyswijk, by the bracket rule
 * of Greene and Kleitman: read each missing element as an opening bracket and each present one as a
 * closing one. Matched pairs stay fixed along a chain; the free ones switch on from the left.
 */
export function chainOf(n: number, mask: number): number[] {
  const open: number[] = [];
  const free: number[] = [];
  let core = 0;
  for (let i = 0; i < n; i++) {
    if (!(mask & (1 << i))) open.push(i);
    else if (open.length) {
      open.pop();
      core |= 1 << i;
    } else free.push(i);
  }
  const order = [...free, ...open].sort((a, b) => a - b);
  const chain = [core];
  for (const i of order) chain.push(chain[chain.length - 1] | (1 << i));
  return chain;
}

export function symmetricChains(n: number): number[][] {
  const seen = new Set<number>();
  const out: number[][] = [];
  for (let m = 0; m < 1 << n; m++) {
    if (seen.has(m)) continue;
    const chain = chainOf(n, m);
    chain.forEach((c) => seen.add(c));
    out.push(chain);
  }
  return out;
}

/* Sets of whole numbers whose subsets all have different sums. */

/** Two different subsets with the same sum, with their common members removed, or null if there are none. */
export function equalSums(numbers: readonly number[]): { first: number[]; second: number[]; sum: number } | null {
  const seen = new Map<number, number>([[0, 0]]);
  for (let i = 0; i < numbers.length; i++) {
    for (const [sum, mask] of [...seen]) {
      const s = sum + numbers[i];
      const m = mask | (1 << i);
      const other = seen.get(s);
      if (other !== undefined) {
        const [a, b] = [m & ~other, other & ~m];
        const pick = (x: number) => numbers.filter((_, j) => x & (1 << j));
        return { first: pick(a), second: pick(b), sum: pick(a).reduce((x, y) => x + y, 0) };
      }
      seen.set(s, m);
    }
  }
  return null;
}

/** How many of the subset sums from 0 up are hit, and by how many subsets each. */
export function sumCounts(numbers: readonly number[]): Uint32Array {
  const total = numbers.reduce((a, b) => a + b, 0);
  const ways = new Uint32Array(total + 1);
  ways[0] = 1;
  let top = 0;
  for (const v of numbers) {
    top += v;
    for (let s = top; s >= v; s--) ways[s] += ways[s - v];
  }
  return ways;
}

/** The best possible largest member for sets of 1 to 9 numbers with distinct subset sums (OEIS A276661), checked in the tests up to 6. */
export const SMALLEST_TOP = [0, 1, 2, 4, 7, 13, 24, 44, 84, 161] as const;
/** Sets that reach it, of the Conway–Guy family. */
export const CONWAY_GUY: Record<number, number[]> = {
  3: [1, 2, 4],
  4: [3, 5, 6, 7],
  5: [6, 9, 11, 12, 13],
  6: [11, 17, 20, 22, 23, 24],
  7: [20, 31, 37, 40, 42, 43, 44],
  8: [40, 60, 71, 77, 80, 82, 83, 84],
  9: [77, 117, 137, 148, 154, 157, 159, 160, 161],
};

/* Points on an n × n grid with no three on a line. Points are numbered row by row. */

export type Spot = readonly [number, number];

/** Every triple of the points that lies on one straight line. */
export function triplesInLine(points: readonly Spot[]): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let a = 0; a < points.length; a++)
    for (let b = a + 1; b < points.length; b++)
      for (let c = b + 1; c < points.length; c++) {
        const [p, q, r] = [points[a], points[b], points[c]];
        if ((q[0] - p[0]) * (r[1] - p[1]) === (q[1] - p[1]) * (r[0] - p[0])) out.push([a, b, c]);
      }
  return out;
}

/** The free places where one more point would make no line of three. */
export function safeSpots(n: number, points: readonly Spot[]): Spot[] {
  const blocked = new Set<number>(points.map(([x, y]) => y * n + x));
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
  for (let a = 0; a < points.length; a++)
    for (let b = a + 1; b < points.length; b++) {
      const [x, y] = points[a];
      const g = gcd(points[b][0] - x, points[b][1] - y);
      const [dx, dy] = [(points[b][0] - x) / g, (points[b][1] - y) / g];
      for (const s of [1, -1]) for (let i = x, j = y; i >= 0 && j >= 0 && i < n && j < n; i += s * dx, j += s * dy) blocked.add(j * n + i);
    }
  const out: Spot[] = [];
  for (let k = 0; k < n * n; k++) if (!blocked.has(k)) out.push([k % n, Math.floor(k / n)]);
  return out;
}

/**
 * Search for 2n points with no three in line that contain the given ones, two to a row.
 * Gives up after `budget` steps; `proved` says whether a null means that there is none.
 */
export function completeNoThree(n: number, start: readonly Spot[], budget = 400_000, rng: () => number = Math.random): { points: Spot[] | null; proved: boolean } {
  if (triplesInLine(start).length) return { points: null, proved: true };
  const perRow = Array.from({ length: n }, (_, y) => start.filter((p) => p[1] === y).length);
  const columns = new Array<number>(n).fill(0);
  start.forEach(([x]) => columns[x]++);
  if ([...perRow, ...columns].some((c) => c > 2)) return { points: null, proved: true };
  const blocked = new Int32Array(n * n);
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
  const chosen: Spot[] = [];
  const mark = (p: Spot, q: Spot, by: number) => {
    const g = gcd(q[0] - p[0], q[1] - p[1]);
    const [dx, dy] = [(q[0] - p[0]) / g, (q[1] - p[1]) / g];
    for (let i = p[0] + dx, j = p[1] + dy; i >= 0 && j >= 0 && i < n && j < n; i += dx, j += dy) blocked[j * n + i] += by;
    for (let i = p[0] - dx, j = p[1] - dy; i >= 0 && j >= 0 && i < n && j < n; i -= dx, j -= dy) blocked[j * n + i] += by;
  };
  const place = (p: Spot) => {
    for (const q of chosen) mark(p, q, 1);
    chosen.push(p);
  };
  const unplace = () => {
    const p = chosen.pop()!;
    for (const q of chosen) mark(p, q, -1);
  };
  for (const p of start) place(p);
  let steps = 0;
  let out = false;
  const taken = new Set(start.map(([x, y]) => y * n + x));
  // Always extend the row with the fewest open places.
  const search = (): boolean => {
    if (chosen.length === 2 * n) return true;
    if (++steps > budget) {
      out = true;
      return false;
    }
    let best = -1;
    let open: number[] = [];
    for (let y = 0; y < n; y++) {
      if (perRow[y] >= 2) continue;
      const here: number[] = [];
      for (let x = 0; x < n; x++) if (!blocked[y * n + x] && !taken.has(y * n + x)) here.push(x);
      if (here.length < 2 - perRow[y]) return false;
      const slack = here.length - (2 - perRow[y]);
      if (best < 0 || slack < open.length - (2 - perRow[best])) [best, open] = [y, here];
      if (slack === 0) break;
    }
    const tried: number[] = [];
    for (let i = open.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [open[i], open[j]] = [open[j], open[i]];
    }
    let good = false;
    for (const x of open) {
      const k = best * n + x;
      if (blocked[k]) continue;
      place([x, best]);
      taken.add(k);
      perRow[best]++;
      good = search();
      if (good) break;
      perRow[best]--;
      taken.delete(k);
      unplace();
      if (out) break;
      // Without this point from here on: every set holding it has been tried.
      blocked[k] += 1;
      tried.push(k);
    }
    if (!good) for (const k of tried) blocked[k] -= 1;
    return good;
  };
  return search() ? { points: chosen, proved: true } : { points: null, proved: !out };
}
