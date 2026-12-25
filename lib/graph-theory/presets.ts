import { makeGraph, neighbours, type Graph, type Pt } from './graph';

/** Famous graphs, each with a drawing. */
export interface Drawn {
  graph: Graph;
  at: Pt[];
}

const TAU = 2 * Math.PI;
const round = (v: number) => Math.round(v * 1e6) / 1e6;

/** Points evenly round a circle, the first at the top. */
export const ring = (n: number, r = 0.85, turn = 0): Pt[] => Array.from({ length: n }, (_, i) => [round(r * Math.sin(TAU * (i / n + turn))), round(-r * Math.cos(TAU * (i / n + turn)))]);
export const row = (n: number, y: number, half = 0.8): Pt[] => Array.from({ length: n }, (_, i) => [n === 1 ? 0 : round(-half + (2 * half * i) / (n - 1)), y]);

export const complete = (n: number): Drawn => ({ graph: makeGraph(n, Array.from({ length: n * n }, (_, k) => [Math.floor(k / n), k % n])), at: ring(n) });
export const cycle = (n: number): Drawn => ({ graph: makeGraph(n, Array.from({ length: n }, (_, i) => [i, (i + 1) % n])), at: ring(n) });
export const path = (n: number): Drawn => ({ graph: makeGraph(n, Array.from({ length: n - 1 }, (_, i) => [i, i + 1])), at: row(n, 0) });
export const star = (n: number): Drawn => ({ graph: makeGraph(n, Array.from({ length: n - 1 }, (_, i) => [0, i + 1])), at: [[0, 0], ...ring(n - 1)] });
export const wheel = (n: number): Drawn => ({
  graph: makeGraph(n, Array.from({ length: n - 1 }, (_, i) => [[0, i + 1], [i + 1, 1 + ((i + 1) % (n - 1))]]).flat()),
  at: [[0, 0], ...ring(n - 1)],
});
export const bipartite = (a: number, b: number): Drawn => ({
  graph: makeGraph(a + b, Array.from({ length: a * b }, (_, k) => [Math.floor(k / b), a + (k % b)])),
  at: [...row(a, -0.6), ...row(b, 0.6)],
});
export const grid = (w: number, h: number): Drawn => ({
  graph: makeGraph(w * h, Array.from({ length: w * h }, (_, i) => [...(i % w < w - 1 ? [[i, i + 1]] : []), ...(i + w < w * h ? [[i, i + w]] : [])]).flat()),
  at: Array.from({ length: w * h }, (_, i) => [round(-0.85 + (1.7 * (i % w)) / Math.max(1, w - 1)), round(-0.85 + (1.7 * Math.floor(i / w)) / Math.max(1, h - 1))]),
});
/** The corners of a cube in d dimensions, joined where one coordinate differs. */
export const hypercube = (d: number): Drawn => ({
  graph: makeGraph(1 << d, Array.from({ length: 1 << d }, (_, i) => Array.from({ length: d }, (_, k) => [i, i ^ (1 << k)])).flat()),
  at: d === 3
    ? [[-0.85, -0.85], [0.85, -0.85], [-0.85, 0.85], [0.85, 0.85], [-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]]
    : Array.from({ length: 1 << d }, (_, i) => {
      const axes = [[0.52, 0.06], [0.05, 0.5], [0.24, -0.2], [0.13, 0.13], [0.07, -0.05]];
      return [0, 1].map((c) => round(axes.slice(0, d).reduce((s, a, k) => s + (i >> k & 1 ? a[c] : -a[c]), 0))) as unknown as Pt;
    }),
});
/** The generalised Petersen graph: an outer ring of n, spokes, and an inner ring joined k apart. */
export const petersenLike = (n: number, k: number): Drawn => ({
  graph: makeGraph(2 * n, Array.from({ length: n }, (_, i) => [[i, (i + 1) % n], [i, n + i], [n + i, n + ((i + k) % n)]]).flat()),
  at: [...ring(n, 0.88), ...ring(n, 0.45)],
});
/** Every vertex joined to those a fixed number of places round the ring. */
export const circulant = (n: number, steps: readonly number[]): Drawn => ({
  graph: makeGraph(n, Array.from({ length: n }, (_, i) => steps.map((s) => [i, (i + s) % n])).flat()),
  at: ring(n),
});
/** A cubic graph from its LCF code: a ring, and from the i-th vertex a chord of the i-th length. */
export const lcf = (jumps: readonly number[], times: number): Drawn => {
  const n = jumps.length * times;
  return { graph: makeGraph(n, Array.from({ length: n }, (_, i) => [[i, (i + 1) % n], [i, (((i + jumps[i % jumps.length]) % n) + n) % n]]).flat()), at: ring(n, 0.88) };
};
export const petersen = () => petersenLike(5, 2);
/** The dodecahedron drawn flat: five corners outside, ten in a ring, five inside. */
export const dodecahedron = (): Drawn => ({
  graph: petersenLike(10, 2).graph,
  at: [...ring(10, 0.6), ...ring(10, 1).map(([x, y], i): Pt => (i % 2 ? [round(0.28 * x), round(0.28 * y)] : [round(0.94 * x), round(0.94 * y)]))],
});
export const octahedron = (): Drawn => ({
  graph: makeGraph(6, [[0, 1], [1, 2], [0, 2], [3, 4], [4, 5], [3, 5], [0, 3], [1, 3], [1, 4], [2, 4], [2, 5], [0, 5]]),
  at: [...ring(3, 0.92), ...ring(3, 0.36, 1 / 6)],
});
export const icosahedron = (): Drawn => ({
  graph: makeGraph(12, [
    [0, 1], [1, 2], [0, 2],
    // The three outer corners each see the ring of six through these.
    [0, 3], [0, 4], [0, 8], [1, 4], [1, 5], [1, 6], [2, 6], [2, 7], [2, 8],
    [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 3],
    [9, 10], [10, 11], [9, 11], [3, 9], [4, 9], [5, 9], [5, 10], [6, 10], [7, 10], [7, 11], [8, 11], [3, 11],
  ]),
  at: [...ring(3, 0.95), ...ring(6, 0.46), ...ring(3, 0.18, 1 / 6)],
});

/** Moser's spindle of 1961: seven points of the plane, joined where they lie at distance one. It needs four colours. */
export const moserSpindle = (): Drawn => ({
  graph: makeGraph(7, [[0, 1], [0, 2], [1, 2], [1, 3], [2, 3], [0, 4], [0, 5], [4, 5], [4, 6], [5, 6], [3, 6]]),
  at: [[0, -0.85], [-0.75, -0.25], [-0.22, 0.05], [-0.62, 0.8], [0.22, 0.05], [0.75, -0.25], [0.62, 0.8]],
});

/** Mycielski's step: a triangle-free graph stays so and needs one more colour. */
export function mycielski({ graph: { n, edges }, at }: Drawn): Drawn {
  return {
    graph: makeGraph(2 * n + 1, [...edges, ...edges.flatMap(([a, b]) => [[a, n + b], [b, n + a]]), ...Array.from({ length: n }, (_, i) => [n + i, 2 * n])]),
    at: [...at, ...at.map(([x, y]): Pt => [round(x * 0.5), round(y * 0.5)]), [0, 0]],
  };
}
export const grotzsch = () => mycielski(cycle(5));

/** The pattern on a football: every corner of an icosahedron is cut off, which leaves twelve pentagons and twenty hexagons. */
export const football = (): Graph => {
  const adj = neighbours(icosahedron().graph);
  const id = new Map(adj.flatMap((l, v) => l.map((w) => `${v},${w}`)).map((k, i) => [k, i]));
  return makeGraph(60, adj.flatMap((l, v) => l.flatMap((w) => [
    [id.get(`${v},${w}`)!, id.get(`${w},${v}`)!],
    ...l.filter((u) => adj[w].includes(u)).map((u) => [id.get(`${v},${w}`)!, id.get(`${v},${u}`)!]),
  ])));
};

/** The smallest two connected graphs whose Laplacians have the same eigenvalues: one contains a triangle and the other does not. */
export const soundalikes = (): [Drawn, Drawn] => [
  { graph: makeGraph(6, [[0, 1], [0, 2], [1, 3], [2, 3], [1, 4], [2, 4], [0, 5]]), at: [[0.35, 0], [-0.1, -0.8], [-0.1, 0.8], [-0.85, 0], [-0.3, 0], [0.9, 0]] },
  { graph: makeGraph(6, [[0, 1], [0, 3], [2, 3], [0, 4], [2, 4], [0, 5], [1, 5]]), at: [[0, 0], [0.8, -0.65], [-0.9, 0], [-0.45, -0.7], [-0.45, 0.7], [0.8, 0.65]] },
];
