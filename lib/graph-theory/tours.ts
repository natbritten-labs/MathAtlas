import type { Pt } from './graph';
import { neighbours, type Graph } from './graph';

/** Tours that visit every place once: through points of the plane, over a chessboard, along the edges of a graph. */

export const gap = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const tourLength = (pts: readonly Pt[], tour: readonly number[]) => tour.reduce((s, v, i) => s + gap(pts[v], pts[tour[(i + 1) % tour.length]]), 0);

/** Always go to the nearest place not yet visited. */
export function nearestNeighbour(pts: readonly Pt[], start = 0): number[] {
  const left = new Set(pts.keys());
  const tour: number[] = [];
  for (let v = start; left.size; ) {
    tour.push(v);
    left.delete(v);
    let near = -1;
    for (const w of left) if (near < 0 || gap(pts[v], pts[w]) < gap(pts[v], pts[near])) near = w;
    v = near;
  }
  return pts.length ? tour : [];
}

/**
 * The single best improvement by turning a stretch of the tour round (2-opt) or by moving up to three places
 * elsewhere (Or-opt), or null when neither helps.
 */
export function improveOnce(pts: readonly Pt[], tour: readonly number[]): number[] | null {
  const n = tour.length;
  if (n < 4) return null;
  const d = (i: number, j: number) => gap(pts[tour[(i + n) % n]], pts[tour[(j + n) % n]]);
  let best = -1e-9;
  let make: (() => number[]) | null = null;
  for (let i = 0; i < n - 1; i++) {
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const gain = d(i, j) + d(i + 1, j + 1) - d(i, i + 1) - d(j, j + 1);
      if (gain < best) {
        best = gain;
        make = () => [...tour.slice(0, i + 1), ...tour.slice(i + 1, j + 1).reverse(), ...tour.slice(j + 1)];
      }
    }
  }
  for (let len = 1; len <= Math.min(3, n - 3); len++) {
    for (let i = 0; i < n; i++) {
      // Places i … i + len − 1 are lifted out and set down between j and j + 1.
      const lift = d(i - 1, i + len) - d(i - 1, i) - d(i + len - 1, i + len);
      for (let s = len; s < n - 1; s++) {
        const j = i + s;
        for (const flip of [false, true]) {
          const [a, b] = flip ? [i + len - 1, i] : [i, i + len - 1];
          const gain = lift + d(j, a) + d(b, j + 1) - d(j, j + 1);
          if (gain < best) {
            best = gain;
            make = () => {
              const turned = Array.from({ length: n }, (_, k) => tour[(i + k) % n]);
              const moved = turned.slice(0, len);
              return [...turned.slice(len, s + 1), ...(flip ? moved.reverse() : moved), ...turned.slice(s + 1)];
            };
          }
        }
      }
    }
  }
  return make && make();
}

/** Improve until nothing helps, shake the tour by a double bridge, and repeat; the best tour of all is kept. */
export function localSearch(pts: readonly Pt[], rand: () => number, shakes = 30, start: readonly number[] = nearestNeighbour(pts)): number[] {
  const settle = (t: readonly number[]) => {
    let now = [...t];
    for (let next = improveOnce(pts, now); next; next = improveOnce(pts, now)) now = next;
    return now;
  };
  let best = settle(start);
  let length = tourLength(pts, best);
  const n = pts.length;
  if (n < 8) return best;
  for (let k = 0; k < shakes; k++) {
    const [a, b, c] = [0, 0, 0].map(() => 1 + Math.floor(rand() * (n - 1))).sort((x, y) => x - y);
    const next = settle([...best.slice(0, a), ...best.slice(b, c), ...best.slice(a, b), ...best.slice(c)]);
    const l = tourLength(pts, next);
    if (l < length - 1e-12) [best, length] = [next, l];
  }
  return best;
}

/** The shortest tour there is, by the subset method of Held and Karp (1962), for up to 13 places. */
export function shortestTour(pts: readonly Pt[]): number[] {
  const n = pts.length;
  if (n > 13) throw new Error('shortestTour: at most 13 places');
  if (n < 4) return [...pts.keys()];
  const m = n - 1;
  const size = 1 << m;
  const best = new Float64Array(size * m).fill(Infinity);
  const from = new Int8Array(size * m).fill(-1);
  for (let j = 0; j < m; j++) best[(1 << j) * m + j] = gap(pts[m], pts[j]);
  for (let s = 1; s < size; s++) {
    for (let j = 0; j < m; j++) {
      const c = best[s * m + j];
      if (!(c < Infinity)) continue;
      for (let k = 0; k < m; k++) {
        if ((s >> k) & 1) continue;
        const at = (s | (1 << k)) * m + k;
        const next = c + gap(pts[j], pts[k]);
        if (next < best[at]) {
          best[at] = next;
          from[at] = j;
        }
      }
    }
  }
  let s = size - 1;
  let j = 0;
  for (let k = 1; k < m; k++) if (best[s * m + k] + gap(pts[k], pts[m]) < best[s * m + j] + gap(pts[j], pts[m])) j = k;
  const tour = [m];
  while (j >= 0) {
    tour.push(j);
    const p = from[s * m + j];
    s &= ~(1 << j);
    j = p;
  }
  return tour;
}

/**
 * A length that no tour can beat (Held and Karp, 1970). A tour is a path through all places but one, and two
 * links to that one; so the cheapest tree on the rest with the two cheapest links is no longer than any tour.
 * Tolls on the places, which every tour pays in full, are then adjusted to push the bound up.
 */
export function lowerBound(pts: readonly Pt[], rounds = 400, target = Infinity): { bound: number; edges: [number, number][] } {
  const n = pts.length;
  if (n < 3) return { bound: n === 2 ? 2 * gap(pts[0], pts[1]) : 0, edges: [] };
  const toll = new Float64Array(n);
  const D = pts.map((p) => Float64Array.from(pts, (q) => gap(p, q)));
  let best = -Infinity;
  let edges: [number, number][] = [];
  let step = D.reduce((s, r) => s + r.reduce((a, b) => a + b, 0), 0) / n / n / 4;
  for (let round = 0; round < rounds; round++) {
    const deg = new Int32Array(n);
    const near = new Float64Array(n).fill(Infinity);
    const by = new Int32Array(n).fill(-1);
    const done = new Uint8Array(n);
    const now: [number, number][] = [];
    let total = 0;
    near[1] = 0;
    for (let k = 1; k < n; k++) {
      let v = -1;
      for (let w = 1; w < n; w++) if (!done[w] && (v < 0 || near[w] < near[v])) v = w;
      done[v] = 1;
      total += near[v];
      if (by[v] >= 0) {
        now.push([by[v], v]);
        deg[v]++;
        deg[by[v]]++;
      }
      for (let w = 1; w < n; w++) {
        const c = D[v][w] + toll[v] + toll[w];
        if (!done[w] && c < near[w]) {
          near[w] = c;
          by[w] = v;
        }
      }
    }
    let [a, b] = [-1, -1];
    for (let w = 1; w < n; w++) {
      const c = D[0][w] + toll[w];
      if (a < 0 || c < D[0][a] + toll[a]) [b, a] = [a, w];
      else if (b < 0 || c < D[0][b] + toll[b]) b = w;
    }
    for (const w of [a, b]) {
      total += D[0][w] + toll[0] + toll[w];
      deg[0]++;
      deg[w]++;
      now.push([0, w]);
    }
    const bound = total - 2 * toll.reduce((s, t) => s + t, 0);
    if (bound > best) {
      best = bound;
      edges = now;
    }
    const off = deg.reduce((s, d) => s + (d - 2) ** 2, 0);
    // Every degree is two: the tree is itself a tour, so the bound is exact.
    if (!off || best > target - 1e-12) break;
    for (let v = 0; v < n; v++) toll[v] += step * (deg[v] - 2);
    step *= 0.985;
  }
  return { bound: best, edges };
}

const KNIGHT = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];

/** The squares a knight can reach from each square of a board with some squares missing. */
export function knightMoves(w: number, h: number, missing: ReadonlySet<number> = new Set()): number[][] {
  return Array.from({ length: w * h }, (_, i) => {
    if (missing.has(i)) return [];
    const [x, y] = [i % w, Math.floor(i / w)];
    return KNIGHT.map(([a, b]) => [x + a, y + b])
      .filter(([a, b]) => a >= 0 && b >= 0 && a < w && b < h && !missing.has(b * w + a))
      .map(([a, b]) => b * w + a);
  });
}

/**
 * Completes a path to one through every vertex, always trying the neighbour with the fewest ways on first
 * (Warnsdorff, 1823) and backing out of dead ends. 'none' means that no completion exists; 'unknown' that the
 * search was stopped at its limit of steps.
 */
export function completePath(adj: readonly (readonly number[])[], begun: readonly number[], { closed = false, skip = new Set<number>(), limit = 200000 } = {}): { path: number[] } | 'none' | 'unknown' {
  const n = adj.length;
  const used = new Uint8Array(n);
  for (const v of skip) used[v] = 1;
  for (const v of begun) used[v] = 1;
  const total = n - skip.size;
  const path = [...begun];
  let steps = 0;
  const free = (v: number) => adj[v].reduce((s, w) => s + (used[w] ? 0 : 1), 0);
  /** Whether what is left is still in one piece that the end of the path touches, with at most one dead end. */
  const hopeless = () => {
    if (path.length === total) return false;
    const end = path[path.length - 1];
    const seen = new Uint8Array(n);
    const stack = [end];
    seen[end] = 1;
    let reached = 0;
    let deadEnds = 0;
    const home = path[0];
    while (stack.length) {
      const v = stack.pop()!;
      for (const w of adj[v]) {
        if (used[w] || seen[w]) continue;
        seen[w] = 1;
        reached++;
        stack.push(w);
        let ways = 0;
        for (const x of adj[w]) if (!used[x] || x === end || (closed && x === home)) ways++;
        if (ways < 1 || (ways < 2 && (closed || ++deadEnds > 1))) return true;
      }
    }
    return reached !== total - path.length;
  };
  const go = (): boolean | null => {
    if (path.length === total) return !closed || adj[path[path.length - 1]].includes(path[0]);
    if (++steps > limit) return null;
    if (hopeless()) return false;
    const end = path[path.length - 1];
    const next = adj[end].filter((w) => !used[w]).map((w) => [free(w), w]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    for (const [, w] of next) {
      used[w] = 1;
      path.push(w);
      const r = go();
      if (r !== false) return r;
      path.pop();
      used[w] = 0;
    }
    return false;
  };
  if (!begun.length) return 'unknown';
  const r = go();
  if (r === null && closed) {
    const open = completePath(adj, begun, { skip, limit });
    const round = typeof open === 'object' && bringHome(adj, open.path, begun.length);
    if (round) return { path: round };
  }
  return r ? { path } : r === null ? 'unknown' : 'none';
}

/**
 * Turns a path through every vertex into a round trip, keeping its first `fixed` places (Pósa, 1976): the end has
 * a neighbour somewhere along the path, and turning round the stretch after that neighbour gives a new end.
 */
function bringHome(adj: readonly (readonly number[])[], begun: readonly number[], fixed: number, turns = 40000): number[] | null {
  const path = [...begun];
  const place = new Int32Array(adj.length).fill(-1);
  path.forEach((v, i) => (place[v] = i));
  let seed = 1;
  for (let k = 0; k < turns; k++) {
    const end = path[path.length - 1];
    if (adj[end].includes(path[0])) return path;
    const ways = adj[end].filter((v) => place[v] >= fixed - 1 && place[v] < path.length - 2);
    if (!ways.length) return null;
    seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
    const tail = path.splice(place[ways[(seed >>> 16) % ways.length]] + 1).reverse();
    for (const v of tail) place[v] = path.push(v) - 1;
  }
  return null;
}

/** Hamilton's question: does the graph have a tour along its edges through every vertex once? */
export const hamiltonCycle = (g: Graph, limit?: number) => (g.n < 3 ? ('none' as const) : completePath(neighbours(g), [0], { closed: true, limit }));
