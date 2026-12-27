import type { Vec } from '@/lib/polytopes/vec';
import type { Surface } from './surface';

/**
 * Morse theory for a height given at the corners of a triangulated closed surface and straight in between.
 * Corners with the same height are told apart by their number, as if tilted by a hair.
 */
export type CriticalKind = 'pit' | 'pass' | 'peak';
export interface Critical {
  corner: number;
  kind: CriticalKind;
  /** 1 for an ordinary pass, 2 for one where three valleys meet, and so on. */
  weight: number;
  height: number;
}
const lower = (h: ArrayLike<number>, a: number, b: number) => h[a] < h[b] || (h[a] === h[b] && a < b);
export const heights = (points: readonly Vec[], up: Vec): number[] => points.map((p) => p[0] * up[0] + p[1] * up[1] + p[2] * up[2]);

export function criticalPoints(s: Surface, h: ArrayLike<number>): Critical[] {
  const out: Critical[] = [];
  s.around.forEach((ring, v) => {
    const below = ring.map((w) => lower(h, w, v));
    const runs = below.filter((b, i) => b && !below[(i + 1) % ring.length]).length;
    const height = h[v];
    if (below.every((b) => !b)) out.push({ corner: v, kind: 'pit', weight: 1, height });
    else if (below.every((b) => b)) out.push({ corner: v, kind: 'peak', weight: 1, height });
    else if (runs > 1) out.push({ corner: v, kind: 'pass', weight: runs - 1, height });
  });
  return out.sort((a, b) => (lower(h, a.corner, b.corner) ? -1 : 1));
}
export interface Stage3 {
  critical: Critical;
  /** What the critical point did: opened a new piece, joined two, made a loop, filled one, or closed the surface. */
  did: ('piece' | 'join' | 'loop' | 'fill' | 'close')[];
  /** Pieces, loops and hollows of the part under water just after it. */
  betti: [number, number, number];
}
/** What happens to the part under water as the water rises past each critical point. */
export function flood(s: Surface, h: ArrayLike<number>): Stage3[] {
  const order = s.points.map((_, i) => i).sort((a, b) => (lower(h, a, b) ? -1 : 1));
  const critical = new Map(criticalPoints(s, h).map((c) => [c.corner, c]));
  const parent = s.points.map((_, i) => i);
  const find = (i: number): number => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]];
    return i;
  };
  let [b0, b1, b2] = [0, 0, 0];
  const out: Stage3[] = [];
  order.forEach((v, step) => {
    const c = critical.get(v);
    const did: Stage3['did'] = [];
    // Begin where a run of lower neighbours begins, so that no run is met in two parts.
    const turn = s.around[v].map((w) => lower(h, w, v));
    const start0 = Math.max(0, turn.findIndex((b, i) => b && !turn[(i + turn.length - 1) % turn.length]));
    const ring = s.around[v].map((_, i, r) => r[(i + start0) % r.length]);
    const below = ring.map((w) => lower(h, w, v));
    if (c?.kind === 'pit') {
      b0++;
      did.push('piece');
    }
    let first = true;
    ring.forEach((w, i) => {
      if (!below[i]) return;
      const start = !below[(i + ring.length - 1) % ring.length];
      const [a, b] = [find(v), find(w)];
      if (a !== b) {
        parent[a] = b;
        if (start && !first) {
          b0--;
          did.push('join');
        }
      } else if (start && !first) {
        b1++;
        did.push('loop');
      }
      if (start) first = false;
    });
    if (c?.kind === 'peak') {
      if (step === order.length - 1) {
        b2++;
        did.push('close');
      } else {
        b1--;
        did.push('fill');
      }
    }
    if (c) out.push({ critical: c, did, betti: [b0, b1, b2] });
  });
  return out;
}

/** One level curve: the edges it crosses, in turn, each as [lower corner, higher corner]. */
export type Contour = [number, number][];
/** The closed curves on which the height has a given value. The value should not be the height of a corner. */
export function contours(s: Surface, h: ArrayLike<number>, level: number): Contour[] {
  const crossed = s.edges.map(([a, b]) => h[a] < level !== h[b] < level);
  const seen = new Uint8Array(s.edges.length);
  const out: Contour[] = [];
  s.edges.forEach((_, first) => {
    if (!crossed[first] || seen[first]) return;
    const loop: Contour = [];
    let e = first;
    // Walk with the high side always on the same hand.
    const [a, b] = s.edges[e];
    let face = s.sides[e][h[a] < h[b] ? 0 : 1];
    while (!seen[e]) {
      seen[e] = 1;
      const [p, q] = s.edges[e];
      loop.push(h[p] < h[q] ? [p, q] : [q, p]);
      const next = s.faceEdges[face].find(([f]) => f !== e && crossed[f])![0];
      face = s.sides[next][0] === face ? s.sides[next][1] : s.sides[next][0];
      e = next;
    }
    out.push(loop);
  });
  return out;
}
export const contourPoint = (points: readonly Vec[], h: ArrayLike<number>, [a, b]: readonly [number, number], level: number): number[] => {
  const t = Math.max(0, Math.min(1, (level - h[a]) / (h[b] - h[a] || 1)));
  return points[a].map((v, i) => v + t * (points[b][i] - v));
};

export interface ReebArc {
  /** Critical corners at the lower and the upper end. */
  from: number;
  to: number;
  /** Middles of the level curve along the way, from bottom to top. */
  path: number[][];
}
/** The Reeb graph: every level curve shrunk to a point. For an orientable surface it has one loop for each handle. */
export function reeb(s: Surface, h: ArrayLike<number>, samples = 60): { nodes: number[]; arcs: ReebArc[]; loops: number } {
  const order = s.points.map((_, i) => i).sort((a, b) => (lower(h, a, b) ? -1 : 1));
  const rank = new Int32Array(order.length);
  order.forEach((v, i) => (rank[v] = i));
  const label = new Int32Array(s.edges.length).fill(-1);
  const arcs: ReebArc[] = [];
  const nodes: number[] = [];
  const members: Set<number>[] = [];
  const [lo, hi] = [h[order[0]], h[order[order.length - 1]]];
  let sample = 1;
  for (const v of order) {
    while (sample < samples && lo + ((hi - lo) * sample) / samples <= h[v]) {
      const level = lo + ((hi - lo) * sample) / samples;
      members.forEach((m, k) => {
        if (!m.size) return;
        const mid = [0, 0, 0];
        for (const e of m) {
          const [a, b] = s.edges[e];
          const p = contourPoint(s.points, h, rank[a] < rank[b] ? [a, b] : [b, a], level);
          for (let i = 0; i < 3; i++) mid[i] += p[i] / m.size;
        }
        arcs[k].path.push(mid);
      });
      sample++;
    }
    const ring = s.around[v];
    const up = ring.map((w) => rank[w] > rank[v]);
    const runs = up.filter((b, i) => b && !up[(i + 1) % ring.length]).length;
    const edgesUp = ring.filter((_, i) => up[i]).map((w) => s.edgeOf(v, w));
    const edgesDown = ring.filter((_, i) => !up[i]).map((w) => s.edgeOf(v, w));
    if (edgesUp.length && edgesDown.length && runs === 1) {
      // Nothing happens here: the curve slides over the corner.
      const k = label[edgesDown[0]];
      for (const e of edgesDown) members[k].delete(e);
      for (const e of edgesUp) {
        label[e] = k;
        members[k].add(e);
      }
      continue;
    }
    nodes.push(v);
    const old = new Set(edgesDown.map((e) => label[e]));
    const rest = new Set<number>(edgesUp);
    for (const k of old) {
      arcs[k].to = v;
      for (const e of members[k]) if (!edgesDown.includes(e)) rest.add(e);
      members[k].clear();
    }
    for (const first of [...rest]) {
      if (!rest.has(first)) continue;
      const k = arcs.length;
      arcs.push({ from: v, to: v, path: [] });
      const own = new Set<number>();
      const stack = [first];
      while (stack.length) {
        const e = stack.pop()!;
        if (!rest.has(e)) continue;
        rest.delete(e);
        own.add(e);
        label[e] = k;
        for (const f of s.sides[e]) for (const [g] of s.faceEdges[f]) if (rest.has(g)) stack.push(g);
      }
      members.push(own);
    }
  }
  return { nodes, arcs, loops: arcs.length - nodes.length + 1 };
}
/** Pulls a dent or a bump out of a surface, or pushes it in. */
export function pull(points: readonly Vec[], normals: readonly Vec[], at: Vec, amount: number, width: number): number[][] {
  return points.map((p, i) => {
    const d2 = (p[0] - at[0]) ** 2 + (p[1] - at[1]) ** 2 + (p[2] - at[2]) ** 2;
    const k = amount * Math.exp(-d2 / (width * width));
    return k * k < 1e-10 ? p.slice() : p.map((v, c) => v + k * normals[i][c]);
  });
}
