/**
 * When properties of a random graph switch on. Every pair of vertices gets a number between 0 and 1 by chance,
 * and the graph at p has the pairs whose number is below p. So one draw gives a graph for every p at once,
 * and a property that new edges can't destroy begins at one exact value of p.
 */
export type Property = 'joined' | 'nobodyAlone' | 'triangle' | 'four';

export interface Onset {
  joined: number;
  nobodyAlone: number;
  triangle: number;
  four: number;
}

export function onsets(n: number, rand: () => number): Onset {
  const w = new Float32Array(n * n).fill(2);
  const least = new Float32Array(n).fill(2);
  for (let a = 0; a < n; a++) {
    for (let b = 0; b < a; b++) {
      const r = Math.fround(rand());
      w[a * n + b] = w[b * n + a] = r;
      if (r < least[a]) least[a] = r;
      if (r < least[b]) least[b] = r;
    }
  }
  const nobodyAlone = least.reduce((a, b) => Math.max(a, b), 0);
  // In one piece from the largest number in the cheapest spanning tree on (Prim's method).
  const near = w.slice(0, n);
  const done = new Uint8Array(n);
  done[0] = 1;
  let joined = 0;
  for (let k = 1; k < n; k++) {
    let v = -1;
    for (let i = 0; i < n; i++) if (!done[i] && (v < 0 || near[i] < near[v])) v = i;
    joined = Math.max(joined, near[v]);
    done[v] = 1;
    for (let i = 0; i < n; i++) if (w[v * n + i] < near[i]) near[i] = w[v * n + i];
  }
  // The first triangle and the first four who all know each other, adding edges in order and widening the net until both are caught.
  let [triangle, four] = [n < 3 ? 1 : 2, n < 4 ? 1 : 2];
  for (let cap = Math.min(1, 4 * n ** (-2 / 3)); triangle > 1 || four > 1; cap = Math.min(1, 2 * cap)) {
    const some: number[] = [];
    for (let a = 1; a < n; a++) for (let b = 0; b < a; b++) if (w[a * n + b] <= cap) some.push(a * n + b);
    some.sort((x, y) => w[x] - w[y]);
    const adj: number[][] = Array.from({ length: n }, () => []);
    [triangle, four] = [n < 3 ? 1 : 2, n < 4 ? 1 : 2];
    for (const e of some) {
      const [a, b, r] = [Math.floor(e / n), e % n, w[e]];
      const both = adj[a].filter((v) => w[b * n + v] < r);
      if (both.length && triangle > 1) triangle = r;
      if (four > 1 && both.some((u, i) => both.some((v, j) => j < i && w[u * n + v] < r))) four = r;
      if (triangle <= 1 && four <= 1) break;
      adj[a].push(b);
      adj[b].push(a);
    }
  }
  return { joined, nobodyAlone, triangle, four };
}

/** A graph that grows as p does, with its edges in the order in which they appear, and the first triangle and the first four who all know each other. */
export interface Growing {
  n: number;
  edges: [number, number][];
  /** The number of each edge: it is there once p exceeds it. */
  from: Float32Array;
  triangle: { from: number; who: number[] } | null;
  four: { from: number; who: number[] } | null;
}

export function growing(n: number, most: number, rand: () => number): Growing {
  const some: [number, number, number][] = [];
  for (let a = 1; a < n; a++) {
    for (let b = 0; b < a; b++) {
      const r = rand();
      if (r < most) some.push([r, a, b]);
    }
  }
  some.sort((x, y) => x[0] - y[0]);
  const adj = Array.from({ length: n }, () => new Set<number>());
  const out: Growing = { n, edges: some.map(([, a, b]) => [a, b]), from: Float32Array.from(some, (e) => e[0]), triangle: null, four: null };
  for (const [from, a, b] of some) {
    if (out.four && out.triangle) break;
    const both = [...adj[a]].filter((v) => adj[b].has(v));
    if (both.length) out.triangle ??= { from, who: [a, b, both[0]] };
    for (const u of both) {
      const v = both.find((x) => adj[u].has(x));
      if (v !== undefined) out.four ??= { from, who: [a, b, u, v] };
    }
    adj[a].add(b);
    adj[b].add(a);
  }
  return out;
}

/** Where to look for each property: the natural scale of p. */
export const scaleOf = (what: Property, n: number) => (what === 'triangle' ? 1 / n : what === 'four' ? n ** (-2 / 3) : Math.log(n) / n);

/** The chance to have it at c times that scale, for a very large n. */
export function inTheLimit(what: Property, c: number): number {
  if (what === 'triangle') return 1 - Math.exp((-(c ** 3)) / 6);
  if (what === 'four') return 1 - Math.exp((-(c ** 6)) / 24);
  return c > 1 ? 1 : 0;
}
