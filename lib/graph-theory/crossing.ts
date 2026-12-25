import { makeGraph, type Edge, type Pt } from './graph';
import type { Drawn } from './presets';

/**
 * Drawings with few crossings: every vertex joined to every other, drawn on a tin can (Anthony Hill's
 * drawing, published with Frank Harary in 1963), and two sets of vertices laid out along two crossing lines
 * (Zarankiewicz, 1954).
 */

/** The number of crossings in Hill's drawing of the complete graph on n vertices. */
export const hillNumber = (n: number) => (Math.floor(n / 2) * Math.floor((n - 1) / 2) * Math.floor((n - 2) / 2) * Math.floor((n - 3) / 2)) / 4;
/** The number of crossings in Zarankiewicz's drawing of a set of a joined to a set of b. */
export const zarankiewicz = (a: number, b: number) => Math.floor(a / 2) * Math.floor((a - 1) / 2) * Math.floor(b / 2) * Math.floor((b - 1) / 2);

export interface Can {
  /** How many vertices stand round the top; the rest are round the bottom. */
  top: number;
  bottom: number;
  /** Angle of each vertex. */
  angle: number[];
  edges: { a: number; b: number; where: 'top' | 'bottom' | 'side'; /** For an edge on the side, how far it turns on the way down. */ turn: number }[];
  /** Where edges cross: on a lid as a point of the unit disc, on the side as an angle and a depth from 0 to 1. */
  meet: { where: 'top' | 'bottom' | 'side'; p: Pt }[];
}

const TAU = 2 * Math.PI;

/** Every pair of n vertices joined on the surface of a can: chords on the lids, the shorter way round on the side. */
export function canDrawing(n: number): Can {
  const top = Math.ceil(n / 2);
  const bottom = n - top;
  const angle = Array.from({ length: n }, (_, v) => (v < top ? (TAU * v) / top : (TAU * (v - top + 0.25)) / bottom));
  const edges: Can['edges'] = [];
  for (let a = 0; a < n; a++) {
    for (let b = a + 1; b < n; b++) {
      if (b < top || a >= top) {
        edges.push({ a, b, where: b < top ? 'top' : 'bottom', turn: 0 });
        continue;
      }
      const d = (((angle[b] - angle[a]) % TAU) + TAU) % TAU;
      edges.push({ a, b, where: 'side', turn: d > Math.PI + 1e-9 ? d - TAU : d });
    }
  }
  const meet: Can['meet'] = [];
  for (let i = 0; i < edges.length; i++) {
    for (let j = i + 1; j < edges.length; j++) {
      const [e, f] = [edges[i], edges[j]];
      if (e.where !== f.where || e.a === f.a || e.b === f.b || e.a === f.b || e.b === f.a) continue;
      if (e.where === 'side') {
        for (const lap of [-TAU, 0, TAU]) {
          const above = angle[f.a] + lap - angle[e.a];
          const below = above + f.turn - e.turn;
          if (above * below >= 0) continue;
          const depth = above / (above - below);
          meet.push({ where: 'side', p: [angle[e.a] + depth * e.turn, depth] });
        }
        continue;
      }
      // Chords of a circle cross when their ends alternate.
      const inside = (v: number) => v > e.a && v < e.b;
      if (inside(f.a) === inside(f.b)) continue;
      const at = (v: number): Pt => [Math.cos(angle[v]), Math.sin(angle[v])];
      const [p, q, r, s] = [at(e.a), at(e.b), at(f.a), at(f.b)];
      const t = ((r[0] - p[0]) * (s[1] - r[1]) - (r[1] - p[1]) * (s[0] - r[0])) / ((q[0] - p[0]) * (s[1] - r[1]) - (q[1] - p[1]) * (s[0] - r[0]));
      meet.push({ where: e.where, p: [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])] });
    }
  }
  return { top, bottom, angle, edges, meet };
}

/** One set along the horizontal line and the other along the vertical one, half on either side of the middle. */
export function crossDrawing(a: number, b: number): Drawn {
  const along = (k: number, n: number) => {
    const half = Math.ceil(n / 2);
    return k < half ? -0.18 - (0.74 * (half - k)) / half : 0.18 + (0.74 * (k - half + 1)) / Math.max(1, n - half);
  };
  const edges: Edge[] = Array.from({ length: a * b }, (_, k) => [Math.floor(k / b), a + (k % b)]);
  return {
    graph: makeGraph(a + b, edges),
    at: [...Array.from({ length: a }, (_, k): Pt => [along(k, a), 0]), ...Array.from({ length: b }, (_, k): Pt => [0, along(k, b)])],
  };
}
