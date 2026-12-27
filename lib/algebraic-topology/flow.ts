import type { ChainComplex, Column } from './algebra';
import { criticalPoints, type Critical } from './morse';
import type { Surface } from './surface';

export interface FlowLine {
  pass: number;
  end: number;
  walk: number[];
  /** Which way the line runs in the boundary of the pass, or 0 for a line that goes up. */
  sign: 1 | -1 | 0;
}
export interface FlowPicture {
  critical: Critical[];
  down: FlowLine[];
  up: FlowLine[];
  /** One cell for each critical point, or null when three valleys meet in one pass. */
  complex: ChainComplex | null;
}
const lower = (h: ArrayLike<number>, a: number, b: number) => h[a] < h[b] || (h[a] === h[b] && a < b);
/**
 * Lines of steepest fall from every pass, and of steepest rise. The lines down cut the surface into one region for each
 * peak, and the sides of the lines on which these regions lie give the boundary of the peaks.
 */
export function flowLines(s: Surface, h: ArrayLike<number>): FlowPicture {
  const critical = criticalPoints(s, h);
  const of = (kind: Critical['kind']) => critical.filter((c) => c.kind === kind).map((c) => c.corner);
  const [pits, passes, peaks] = [of('pit'), of('pass'), of('peak')];
  const slope = (v: number, w: number) => (h[w] - h[v]) / Math.hypot(...s.points[v].map((x, i) => x - s.points[w][i]));
  const follow = (v: number, first: number, dir: 1 | -1): number[] => {
    const walk = [v, first];
    for (;;) {
      const at = walk[walk.length - 1];
      const next = s.around[at].filter((w) => (dir > 0 ? lower(h, at, w) : lower(h, w, at)));
      if (!next.length) return walk;
      walk.push(next.reduce((a, b) => (dir * slope(at, b) > dir * slope(at, a) ? b : a)));
    }
  };
  const [down, up]: FlowLine[][] = [[], []];
  for (const v of passes) {
    const ring = s.around[v];
    const below = ring.map((w) => lower(h, w, v));
    for (const dir of [-1, 1] as const) {
      const starts = ring.map((_, i) => i).filter((i) => below[i] === dir < 0 && below[(i + ring.length - 1) % ring.length] !== dir < 0);
      starts.forEach((i, k) => {
        const run: number[] = [];
        for (let j = i; below[j % ring.length] === dir < 0 && run.length < ring.length; j++) run.push(ring[j % ring.length]);
        const walk = follow(v, run.reduce((a, b) => (dir * slope(v, b) > dir * slope(v, a) ? b : a)), dir);
        (dir < 0 ? down : up).push({ pass: v, end: walk[walk.length - 1], walk, sign: dir < 0 ? (k ? 1 : -1) : 0 });
      });
    }
  }
  if (critical.some((c) => c.weight > 1)) return { critical, down, up, complex: null };
  // Regions left when the surface is cut along the lines down.
  const cut = new Set(down.flatMap((l) => l.walk.slice(1).map((w, i) => s.edgeOf(l.walk[i], w))));
  const region = new Int32Array(s.faces.length).fill(-1);
  let count = 0;
  s.faces.forEach((_, f) => {
    if (region[f] >= 0) return;
    const stack = [f];
    region[f] = count;
    while (stack.length) for (const [e] of s.faceEdges[stack.pop()!]) if (!cut.has(e)) for (const g of s.sides[e]) if (region[g] < 0) {
      region[g] = count;
      stack.push(g);
    }
    count++;
  });
  const add = (c: Column, k: number, v: number) => {
    const n = (c.get(k) ?? 0) + v;
    if (n) c.set(k, n);
    else c.delete(k);
  };
  const one = passes.map((v): Column => {
    const c: Column = new Map();
    for (const l of down) if (l.pass === v) add(c, pits.indexOf(l.end), l.sign);
    return c;
  });
  const two = Array.from({ length: count }, (): Column => new Map());
  passes.forEach((v, k) => {
    // Look along one of the two lines away from the pass: one region lies on each side. A line from a higher pass may run
    // through this one and share its steeper way down, so take the line that is not shared.
    const own = down.filter((x) => x.pass === v);
    const l = own.find((x) => !down.some((y) => y.pass !== v && y.walk.includes(v) && y.walk[y.walk.indexOf(v) + 1] === x.walk[1])) ?? own[0];
    const e = s.edgeOf(l.walk[0], l.walk[1]);
    const [along, against] = s.sides[e];
    const forward = l.walk[0] < l.walk[1];
    add(two[region[forward ? along : against]], k, l.sign);
    add(two[region[forward ? against : along]], k, -l.sign);
  });
  // One region for each peak, listed in the order of the peaks.
  const home = peaks.map((v) => region[s.faces.findIndex((f) => f.includes(v))]);
  const fits = count === peaks.length && new Set(home).size === count;
  return { critical, down, up, complex: fits ? { sizes: [pits.length, passes.length, count], d: [[], one, home.map((r) => two[r])] } : null };
}
