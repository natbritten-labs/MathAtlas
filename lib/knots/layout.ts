/**
 * Drawing a knot diagram from its PD code, by circle packing.
 *
 * A PD code says which crossings are joined to which, and in what order round each crossing, but not
 * where anything goes. To draw it: build a triangulation of the sphere from the diagram (a vertex for
 * each crossing, two for each edge, and a centre with a ring of vertices for each face), pack circles
 * with that pattern of tangencies (Koebe–Andreev–Thurston: the packing exists and is essentially
 * unique), and draw the knot through the centres of its circles. The packing is found with Collins and
 * Stephenson's iteration (2003), with the largest face sent to infinity. This is the method behind the
 * drawings in Bar-Natan's KnotTheory and Kyle Miller's KnotFolio.
 */
import { type Diagram, edgeEnds, faces, isConnected, overInPos, splitPieces } from './diagram';

export type Vec2 = [number, number];

export interface DrawnCrossing {
  /** Position in the drawing. */
  p: Vec2;
  /** Component and sample index (fractional) of the over- and under-passes. */
  over: [number, number];
  under: [number, number];
  sign: 1 | -1;
}

/** A drawing of a diagram: closed polylines (one per component) and where they cross. */
export interface Drawing {
  strands: Vec2[][];
  crossings: DrawnCrossing[];
}

interface Triangulation {
  count: number;
  /** Triangles with counterclockwise vertex order. */
  tris: [number, number, number][];
  /** Vertex ids of crossings, and of the two points on each edge (tail side first). */
  crossingVertex: number[];
  edgePoints: Map<number, [number, number]>;
  /** The centre of the face sent to infinity. */
  outer: number;
}

function triangulate(d: Diagram): Triangulation {
  const fs = faces(d);
  let count = 0;
  const crossingVertex = d.x.map(() => count++);
  const edgePoints = new Map<number, [number, number]>();
  for (const e of new Set(d.x.flat())) edgePoints.set(e, [count++, count++]);
  const { tail } = edgeEnds(d);
  const tris: [number, number, number][] = [];
  let outer = -1;
  let outerSize = -1;
  fs.forEach((f) => {
    // Boundary in walk order (the face is on the left, so this runs counterclockwise round it).
    const ring: number[] = [];
    for (const [i, p] of f) {
      const e = d.x[i][p];
      const [a, b] = edgePoints.get(e)!;
      const fromTail = tail.get(e)![0] === i && tail.get(e)![1] === p;
      ring.push(crossingVertex[i], ...(fromTail ? [a, b] : [b, a]));
    }
    const L = ring.length;
    const inner = ring.map(() => count++);
    const centre = count++;
    for (let k = 0; k < L; k++) {
      const k1 = (k + 1) % L;
      tris.push([ring[k], ring[k1], inner[k]]);
      tris.push([inner[k], ring[k1], inner[k1]]);
      tris.push([inner[k], inner[k1], centre]);
    }
    if (f.length > outerSize) {
      outerSize = f.length;
      outer = centre;
    }
  });
  return { count, tris, crossingVertex, edgePoints, outer };
}

/** Cyclic neighbour lists (counterclockwise) for interior vertices; null for boundary vertices. */
function flowers(t: Triangulation, removed: number): (number[] | null)[] {
  const fans: Map<number, number>[] = Array.from({ length: t.count }, () => new Map());
  for (const [a, b, c] of t.tris) {
    if (a === removed || b === removed || c === removed) continue;
    fans[a].set(b, c);
    fans[b].set(c, a);
    fans[c].set(a, b);
  }
  return fans.map((fan, v) => {
    if (v === removed || fan.size === 0) return null;
    const start = fan.keys().next().value as number;
    const cyc = [start];
    let cur = fan.get(start);
    while (cur !== undefined && cur !== start) {
      cyc.push(cur);
      cur = fan.get(cur);
      if (cyc.length > fan.size + 1) return null;
    }
    return cur === start && cyc.length === fan.size ? cyc : null;
  });
}

function angleAt(r: number, a: number, b: number): number {
  const ra = r + a;
  const rb = r + b;
  const ab = a + b;
  const c = (ra * ra + rb * rb - ab * ab) / (2 * ra * rb);
  return Math.acos(Math.max(-1, Math.min(1, c)));
}

/** Packs circles for one connected diagram with at least one crossing; returns centres of all vertices. */
function pack(t: Triangulation, iterations = 3000): Vec2[] {
  const fl = flowers(t, t.outer);
  const r = new Array(t.count).fill(1);
  for (let it = 0; it < iterations; it++) {
    let err = 0;
    for (let v = 0; v < t.count; v++) {
      const f = fl[v];
      if (!f) continue;
      const k = f.length;
      let theta = 0;
      for (let j = 0; j < k; j++) theta += angleAt(r[v], r[f[j]], r[f[(j + 1) % k]]);
      err += Math.abs(theta - 2 * Math.PI);
      const beta = Math.sin(theta / (2 * k));
      const delta = Math.sin(Math.PI / k);
      const vhat = (r[v] * beta) / (1 - beta);
      r[v] = (vhat * (1 - delta)) / delta;
    }
    if (err < 1e-9) break;
  }
  // Lay out triangle by triangle, starting from an interior vertex.
  const pos: (Vec2 | null)[] = new Array(t.count).fill(null);
  const first = fl.findIndex((f) => f !== null);
  const nb = fl[first]![0];
  pos[first] = [0, 0];
  pos[nb] = [r[first] + r[nb], 0];
  const live = t.tris.filter(([a, b, c]) => a !== t.outer && b !== t.outer && c !== t.outer);
  let progress = true;
  while (progress) {
    progress = false;
    for (const tri of live) {
      for (let s = 0; s < 3; s++) {
        const a = tri[s], b = tri[(s + 1) % 3], c = tri[(s + 2) % 3];
        const pa = pos[a], pb = pos[b];
        if (!pa || !pb || pos[c]) continue;
        // c lies to the left of a → b (counterclockwise triangle).
        const ang = angleAt(r[a], r[b], r[c]);
        const dir = Math.atan2(pb[1] - pa[1], pb[0] - pa[0]) + ang;
        const len = r[a] + r[c];
        pos[c] = [pa[0] + len * Math.cos(dir), pa[1] + len * Math.sin(dir)];
        progress = true;
      }
    }
  }
  return pos.map((p) => p ?? [0, 0]);
}

/** Catmull–Rom spline through closed control points (centripetal, so it does not overshoot). */
function spline(ctrl: readonly Vec2[], perSegment: number): Vec2[] {
  const n = ctrl.length;
  const out: Vec2[] = [];
  for (let i = 0; i < n; i++) {
    const p0 = ctrl[(i - 1 + n) % n], p1 = ctrl[i], p2 = ctrl[(i + 1) % n], p3 = ctrl[(i + 2) % n];
    const tj = (a: Vec2, b: Vec2) => Math.max(1e-6, Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])));
    const t1 = tj(p0, p1), t2 = t1 + tj(p1, p2), t3 = t2 + tj(p2, p3);
    for (let s = 0; s < perSegment; s++) {
      // Samples sit halfway between steps, so no sample lands exactly on a control point (a crossing).
      const t = t1 + ((t2 - t1) * (s + 0.5)) / perSegment;
      const lerp = (a: Vec2, b: Vec2, ta: number, tb: number): Vec2 => {
        const w = (t - ta) / (tb - ta);
        return [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w];
      };
      const A1 = lerp(p0, p1, 0, t1), A2 = lerp(p1, p2, t1, t2), A3 = lerp(p2, p3, t2, t3);
      const B1 = lerp(A1, A2, 0, t2), B2 = lerp(A2, A3, t1, t3);
      out.push(lerp(B1, B2, t1, t2));
    }
  }
  return out;
}

function circle(cx: number, cy: number, radius: number, samples: number): Vec2[] {
  return Array.from({ length: samples }, (_, i) => {
    const a = (2 * Math.PI * i) / samples;
    return [cx + radius * Math.cos(a), cy + radius * Math.sin(a)] as Vec2;
  });
}

const SEG = 8;

function drawConnected(d: Diagram): Drawing {
  const t = triangulate(d);
  const pos = pack(t);
  const { head } = edgeEnds(d);
  // Walk each component: crossing → edge point a → edge point b → next crossing.
  const next = new Map<number, number>();
  d.x.forEach((q, i) => {
    next.set(q[0], q[2]);
    const o = overInPos(d.sign[i]);
    next.set(q[o], q[(o + 2) % 4]);
  });
  const seen = new Set<number>();
  const strands: Vec2[][] = [];
  const passes = new Map<number, { over?: [number, number]; under?: [number, number] }>();
  const labels = [...next.keys()].sort((a, b) => a - b);
  for (const start of labels) {
    if (seen.has(start)) continue;
    const ctrl: Vec2[] = [];
    const crossingAt: [number, number, boolean][] = []; // control index, crossing, over?
    let e = start;
    while (!seen.has(e)) {
      seen.add(e);
      const [a, b] = t.edgePoints.get(e)!;
      ctrl.push(pos[a], pos[b]);
      const [i, p] = head.get(e)!;
      crossingAt.push([ctrl.length, i, p === overInPos(d.sign[i])]);
      ctrl.push(pos[t.crossingVertex[i]]);
      e = next.get(e)!;
    }
    const comp = strands.length;
    strands.push(spline(ctrl, SEG));
    for (const [ci, i, over] of crossingAt) {
      const rec = passes.get(i) ?? {};
      // Control point ci falls halfway between samples ci·SEG − 1 and ci·SEG.
      const at = ci * SEG - 0.5;
      if (over) rec.over = [comp, at];
      else rec.under = [comp, at];
      passes.set(i, rec);
    }
  }
  const crossings: DrawnCrossing[] = d.x.map((_, i) => ({
    p: pos[t.crossingVertex[i]],
    over: passes.get(i)!.over!,
    under: passes.get(i)!.under!,
    sign: d.sign[i],
  }));
  return { strands, crossings };
}

function bounds(dr: Drawing): [number, number, number, number] {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const s of dr.strands) for (const [x, y] of s) {
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  }
  return [x0, y0, x1, y1];
}

function transform(dr: Drawing, f: (p: Vec2) => Vec2): Drawing {
  return {
    strands: dr.strands.map((s) => s.map(f)),
    crossings: dr.crossings.map((c) => ({ ...c, p: f(c.p) })),
  };
}

/** Scales and centres a drawing to fit the square [−1, 1]² (keeping its aspect ratio). */
export function normalise(dr: Drawing): Drawing {
  const [x0, y0, x1, y1] = bounds(dr);
  if (!Number.isFinite(x0)) return dr;
  const s = 2 / Math.max(x1 - x0, y1 - y0, 1e-9);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  return transform(dr, ([x, y]) => [(x - cx) * s, (y - cy) * s]);
}

/**
 * Draws any diagram: each connected piece by circle packing, pieces and crossingless loops placed
 * side by side, the whole scaled into [−1, 1]².
 */
export function drawDiagram(d: Diagram): Drawing {
  const pieces = d.x.length === 0 ? [] : isConnected(d) ? [d] : splitPieces(d);
  const parts: Drawing[] = pieces.map((p) => normalise(drawConnected(p)));
  // Crossings are listed piece by piece; remember each one's index in d so the output follows d.
  const order = pieces.flatMap((p) => p.x.map((q) => d.x.indexOf(q)));
  for (let k = 0; k < d.loops; k++) parts.push({ strands: [circle(0, 0, 0.8, 96)], crossings: [] });
  if (parts.length === 1) return parts[0];
  const out: Drawing = { strands: [], crossings: [] };
  parts.forEach((part, k) => {
    const shifted = transform(part, ([x, y]) => [x + 2.3 * k, y]);
    const base = out.strands.length;
    out.strands.push(...shifted.strands);
    out.crossings.push(
      ...shifted.crossings.map((c) => ({ ...c, over: [c.over[0] + base, c.over[1]] as [number, number], under: [c.under[0] + base, c.under[1]] as [number, number] })),
    );
  });
  const sorted: DrawnCrossing[] = new Array(out.crossings.length);
  out.crossings.forEach((c, k) => (sorted[order[k]] = c));
  return normalise({ strands: out.strands, crossings: sorted });
}

/** A drawn piece of strand, running from one under-pass to the next. */
export interface StrandPiece {
  points: Vec2[];
  /** Component it belongs to. */
  comp: number;
  /** Index of the crossing whose under-pass it starts after (−1 for a component with no under-passes). */
  after: number;
}

/**
 * Splits each strand into the pieces that are actually drawn, leaving a gap of `gap` (in drawing
 * units) either side of every under-pass, so over and under can be told apart.
 */
export function strandPieces(dr: Drawing, gap: number): StrandPiece[] {
  const out: StrandPiece[] = [];
  dr.strands.forEach((s, comp) => {
    const n = s.length;
    if (n < 2) return;
    // Arc length at each sample.
    const cum = [0];
    for (let i = 1; i <= n; i++) cum.push(cum[i - 1] + Math.hypot(s[i % n][0] - s[i - 1][0], s[i % n][1] - s[i - 1][1]));
    const L = cum[n];
    const sAt = (idx: number) => {
      const i = Math.floor(idx);
      const f = idx - i;
      return cum[i % n] + f * (cum[(i % n) + 1] - cum[i % n]);
    };
    // Each gap shrinks where crossings crowd together, so neighbouring gaps never swallow a strand.
    const near = (c: DrawnCrossing) =>
      Math.min(Infinity, ...dr.crossings.filter((o) => o !== c).map((o) => Math.hypot(o.p[0] - c.p[0], o.p[1] - c.p[1])));
    const holes = dr.crossings
      .map((c, idx) => ({ c, idx }))
      .filter(({ c }) => c.under[0] === comp)
      .map(({ c, idx }) => ({ s: sAt(c.under[1]), g: Math.min(gap, 0.3 * near(c)), idx }))
      .sort((a, b) => a.s - b.s);
    if (holes.length === 0) {
      out.push({ points: [...s, s[0]], comp, after: -1 });
      return;
    }
    const pointAt = (len: number): Vec2 => {
      const l = ((len % L) + L) % L;
      let lo = 0, hi = n;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (cum[mid] <= l) lo = mid;
        else hi = mid;
      }
      const a = s[lo % n], b = s[(lo + 1) % n];
      const f = (l - cum[lo]) / Math.max(cum[lo + 1] - cum[lo], 1e-12);
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    };
    for (let k = 0; k < holes.length; k++) {
      const from = holes[k].s + holes[k].g;
      const nextHole = holes[(k + 1) % holes.length];
      let to = nextHole.s - nextHole.g;
      if (k === holes.length - 1) to += L;
      if (to <= from) continue;
      const piece: Vec2[] = [pointAt(from)];
      for (let i = 0; i <= 2 * n; i++) {
        const len = cum[i % n] + Math.floor(i / n) * L;
        if (len > from && len < to) piece.push(s[i % n]);
      }
      piece.push(pointAt(to));
      out.push({ points: piece, comp, after: holes[k].idx });
    }
  });
  return out;
}

/** SVG path data for a polyline. */
export function pathData(points: readonly Vec2[], scale = 1, dx = 0, dy = 0): string {
  return points.map(([x, y], i) => `${i ? 'L' : 'M'}${(x * scale + dx).toFixed(2)} ${(y * scale + dy).toFixed(2)}`).join('');
}
