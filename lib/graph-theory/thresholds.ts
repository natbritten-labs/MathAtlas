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

/** Where to look for each property: the natural scale of p. */
export const scaleOf = (what: Property, n: number) => (what === 'triangle' ? 1 / n : what === 'four' ? n ** (-2 / 3) : Math.log(n) / n);

/** The chance to have it at c times that scale, for a very large n. */
export function inTheLimit(what: Property, c: number): number {
  if (what === 'triangle') return 1 - Math.exp((-(c ** 3)) / 6);
  if (what === 'four') return 1 - Math.exp((-(c ** 6)) / 24);
  return c > 1 ? 1 : 0;
}
