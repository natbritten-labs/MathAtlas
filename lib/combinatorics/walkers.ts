import { binomial, determinant, frac } from './exact';
import type { Rng } from './random';

/** Walkers on a line. Each step takes every walker up or down by one; the picture shows time from left to right. */

/** Ways for one walker to go from height s to height e in t steps. */
export const walks = (s: number, e: number, t: number): bigint => ((t + e - s) % 2 !== 0 || Math.abs(e - s) > t ? BigInt(0) : binomial(t, (t + e - s) / 2));

export const walkMatrix = (starts: readonly number[], ends: readonly number[], t: number): bigint[][] => starts.map((s) => ends.map((e) => walks(s, e, t)));

/** Families that never meet, by the theorem of Lindström, Gessel and Viennot (and Karlin and McGregor). Starts and ends are listed in the same order. */
export const apartFamilies = (starts: readonly number[], ends: readonly number[], t: number): bigint => determinant(walkMatrix(starts, ends, t));

/** The same count step by step, without a determinant. */
export function apartFamiliesDirect(starts: readonly number[], ends: readonly number[], t: number): bigint {
  let now = new Map<string, bigint>([[starts.join(), BigInt(1)]]);
  for (let s = 0; s < t; s++) {
    const next = new Map<string, bigint>();
    for (const [key, ways] of now) {
      const at = key.split(',').map(Number);
      for (let m = 0; m < 1 << at.length; m++) {
        const to = at.map((v, i) => v + (m & (1 << i) ? 1 : -1));
        if (to.some((v, i) => i && v >= to[i - 1])) continue;
        next.set(to.join(), (next.get(to.join()) ?? BigInt(0)) + ways);
      }
    }
    now = next;
  }
  return now.get(ends.join()) ?? BigInt(0);
}

/** Walks for all, without regard to meetings: each start keeps its own end. */
export function randomWalks(starts: readonly number[], ends: readonly number[], t: number, rng: Rng): number[][] | null {
  if (starts.some((s, i) => walks(s, ends[i], t) === BigInt(0))) return null;
  return starts.map((s, i) => {
    const path = [s];
    let up = (t + ends[i] - s) / 2;
    for (let left = t; left > 0; left--) {
      const goUp = rng() * left < up;
      if (goUp) up--;
      path.push(path[path.length - 1] + (goUp ? 1 : -1));
    }
    return path;
  });
}

/** Walks that never meet, all families equally likely: each joint step is weighed by the determinant for what remains. */
export function randomApart(starts: readonly number[], ends: readonly number[], t: number, rng: Rng): number[][] | null {
  if (starts.some((v, i) => i && v >= starts[i - 1]) || apartFamilies(starts, ends, t) <= BigInt(0)) return null;
  const paths = starts.map((s) => [s]);
  let at = [...starts];
  for (let left = t - 1; left >= 0; left--) {
    const options: { to: number[]; ways: bigint }[] = [];
    let total = BigInt(0);
    for (let m = 0; m < 1 << at.length; m++) {
      const to = at.map((v, i) => v + (m & (1 << i) ? 1 : -1));
      if (to.some((v, i) => i && v >= to[i - 1])) continue;
      const ways = apartFamilies(to, ends, left);
      if (ways > BigInt(0)) {
        options.push({ to, ways });
        total += ways;
      }
    }
    let u = BigInt(Math.floor(rng() * 2 ** 48)) * total;
    let pick = 0;
    while (pick < options.length - 1 && u >= options[pick].ways * BigInt(2) ** BigInt(48)) u -= options[pick++].ways * BigInt(2) ** BigInt(48);
    at = options[pick].to;
    at.forEach((v, i) => paths[i].push(v));
  }
  return paths;
}

export interface Meeting {
  t: number;
  height: number;
  a: number;
  b: number;
}

/** The first moment at which two walkers stand on the same spot, and which two (the highest such pair). */
export function firstMeeting(paths: readonly (readonly number[])[]): Meeting | null {
  const steps = paths[0]?.length ?? 0;
  for (let t = 0; t < steps; t++)
    for (let a = 0; a < paths.length; a++)
      for (let b = a + 1; b < paths.length; b++) if (paths[a][t] === paths[b][t]) return { t, height: paths[a][t], a, b };
  return null;
}

/** Swap everything the two walkers do after their first meeting. Doing it twice changes nothing. */
export function swapTails(paths: readonly (readonly number[])[]): number[][] {
  const m = firstMeeting(paths);
  const out = paths.map((p) => [...p]);
  if (!m) return out;
  out[m.a] = [...paths[m.a].slice(0, m.t), ...paths[m.b].slice(m.t)];
  out[m.b] = [...paths[m.b].slice(0, m.t), ...paths[m.a].slice(m.t)];
  return out;
}

/** Every permutation's term of the determinant: its sign and its number of families, crossing or not. */
export function determinantTerms(matrix: readonly (readonly bigint[])[]): { to: number[]; sign: 1 | -1; ways: bigint }[] {
  const n = matrix.length;
  const out: { to: number[]; sign: 1 | -1; ways: bigint }[] = [];
  const grow = (to: number[], sign: 1 | -1, ways: bigint) => {
    if (to.length === n) {
      out.push({ to, sign, ways });
      return;
    }
    for (let c = 0; c < n; c++) {
      if (to.includes(c)) continue;
      const flips = to.filter((v) => v > c).length;
      grow([...to, c], flips % 2 ? (-sign as 1 | -1) : sign, ways * matrix[to.length][c]);
    }
  };
  grow([], 1, BigInt(1));
  return out;
}

/** The chance that independent walkers with these starts and ends never meet, as an ordinary number. */
export function apartChance(starts: readonly number[], ends: readonly number[], t: number): number {
  const all = starts.reduce((a, s, i) => a * walks(s, ends[i], t), BigInt(1));
  if (all === BigInt(0)) return 0;
  const f = frac(apartFamilies(starts, ends, t) * BigInt(10) ** BigInt(18), all);
  return Number(f.n / f.d) / 1e18;
}

/* A planar network with a weight on every road. */

export interface Road {
  from: number;
  to: number;
  weight: number;
  /** Fixed roads always have weight 1 and are not shown as adjustable. */
  fixed?: boolean;
}
export interface Network {
  /** Junctions as [across, line]; lines count from the top. */
  spots: [number, number][];
  roads: Road[];
  starts: number[];
  ends: number[];
}

/**
 * Three lines from left to right with slanting roads between them. The nine adjustable weights give
 * every 3 × 3 matrix whose minors are all positive (Loewner and Whitney; see Fomin and Zelevinsky, 2000).
 */
export function threeLineNetwork(w: readonly number[]): Network {
  // [across, from line, to line] for the slanting roads, in the order of the weights around the middle.
  const slants: [number, number, number][] = [[1, 2, 1], [2, 1, 0], [3, 2, 1], [5, 1, 2], [6, 0, 1], [7, 1, 2]];
  const spots: [number, number][] = [];
  const id = new Map<string, number>();
  const spot = (x: number, line: number) => {
    const key = `${x},${line}`;
    if (!id.has(key)) {
      id.set(key, spots.length);
      spots.push([x, line]);
    }
    return id.get(key)!;
  };
  const stops: number[][] = [0, 1, 2].map((line) => [0, 4, 4.8, 8.6, ...slants.flatMap(([x, a, b]) => (a === line ? [x] : b === line ? [x + 0.6] : []))].sort((p, q) => p - q));
  const roads: Road[] = [];
  stops.forEach((xs, line) => xs.slice(1).forEach((x, i) => {
    const middle = xs[i] === 4;
    roads.push({ from: spot(xs[i], line), to: spot(x, line), weight: middle ? w[3 + line] : 1, fixed: !middle });
  }));
  slants.forEach(([x, a, b], i) => roads.push({ from: spot(x, a), to: spot(x + 0.6, b), weight: w[i < 3 ? i : i + 3] }));
  return { spots, roads, starts: [0, 1, 2].map((l) => spot(0, l)), ends: [0, 1, 2].map((l) => spot(8.6, l)) };
}

/** All routes between two junctions, as lists of road numbers. */
export function networkRoutes(net: Network, from: number, to: number): number[][] {
  if (from === to) return [[]];
  return net.roads.flatMap((r, i) => (r.from === from && net.spots[r.from][0] < net.spots[to][0] ? networkRoutes(net, r.to, to).map((rest) => [i, ...rest]) : []));
}

const routeWeight = (net: Network, route: readonly number[]) => route.reduce((a, i) => a * net.roads[i].weight, 1);
const visited = (net: Network, start: number, route: readonly number[]) => [start, ...route.map((i) => net.roads[i].to)];

/** Entry (i, j) is the total weight of all routes from start i to end j. */
export const networkMatrix = (net: Network): number[][] => net.starts.map((s) => net.ends.map((e) => networkRoutes(net, s, e).reduce((a, r) => a + routeWeight(net, r), 0)));

/** The families of routes from the chosen starts to the chosen ends that share no junction, with their weights. */
export function apartRoutes(net: Network, rows: readonly number[], cols: readonly number[]): { routes: number[][]; weight: number }[] {
  const options = rows.map((r, i) => networkRoutes(net, net.starts[r], net.ends[cols[i]]));
  const out: { routes: number[][]; weight: number }[] = [];
  const grow = (routes: number[][], used: Set<number>, weight: number) => {
    const i = routes.length;
    if (i === rows.length) {
      out.push({ routes, weight });
      return;
    }
    for (const r of options[i]) {
      const spots = visited(net, net.starts[rows[i]], r);
      if (spots.some((s) => used.has(s))) continue;
      grow([...routes, r], new Set([...used, ...spots]), weight * routeWeight(net, r));
    }
  };
  grow([], new Set(), 1);
  return out;
}

export function smallDeterminant(m: readonly (readonly number[])[]): number {
  if (m.length === 0) return 1;
  if (m.length === 1) return m[0][0];
  return m[0].reduce((s, v, c) => s + (c % 2 ? -1 : 1) * v * smallDeterminant(m.slice(1).map((r) => r.filter((_, j) => j !== c))), 0);
}

