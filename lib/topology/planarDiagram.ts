/**
 * Knot diagrams as planar curves, and the geometry of Seifert's algorithm.
 *
 * A diagram is a closed polyline in the plane (traversed in index order, which
 * fixes the orientation) together with over/under information at each
 * self-intersection. From it we read off the oriented crossings, hand them to
 * the combinatorics in ./seifert, and then build the canonical Seifert surface
 * in 3D: one flat disk per Seifert circle, stacked by nesting depth, and one
 * half-twisted band per crossing.
 */

import { alexanderPolynomial, seifertCircles, type OrientedCrossing, type PDCrossing } from './seifert';

export interface Vec2 {
  x: number;
  y: number;
}

export type Vec3 = [number, number, number];

export interface DiagramCurve {
  /** Closed polyline; the last point joins back to the first. */
  points: Vec2[];
  /** Height of each point above the page. When present it decides over/under. */
  heights?: number[];
}

interface Passage {
  /** Arc-length position along the curve. */
  s: number;
  crossing: number;
  over: boolean;
  /** Unit tangent of the curve here. */
  dir: Vec2;
}

interface DiagramCrossing {
  point: Vec2;
  /** The two passages through this crossing, in traversal order. */
  passages: [number, number];
  sign: 1 | -1;
}

export interface PlanarDiagram {
  points: Vec2[];
  /** cum[i] is the arc length from point 0 to point i; cum[N] is the total length. */
  cum: number[];
  length: number;
  /** Passages sorted by arc length. Edge k runs from passage k to passage k+1. */
  passages: Passage[];
  crossings: DiagramCrossing[];
  /** Crossings in the edge-label form used by ./seifert (edge k has label k+1). */
  oriented: OrientedCrossing[];
}

export class DiagramError extends Error {}

// ---------------------------------------------------------------------------
// Small vector helpers
// ---------------------------------------------------------------------------

const sub = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x - b.x, y: a.y - b.y });
const cross = (a: Vec2, b: Vec2) => a.x * b.y - a.y * b.x;
const dist = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y);
const lerp2 = (a: Vec2, b: Vec2, t: number): Vec2 => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const unit = (v: Vec2): Vec2 => {
  const len = Math.hypot(v.x, v.y) || 1;
  return { x: v.x / len, y: v.y / len };
};

/** Twice the signed area: positive for a counterclockwise polygon. */
function signedArea(poly: readonly Vec2[]): number {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    a += p.x * q.y - q.x * p.y;
  }
  return a / 2;
}

function pointInPolygon(pt: Vec2, poly: readonly Vec2[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a.y > pt.y !== b.y > pt.y && pt.x < ((b.x - a.x) * (pt.y - a.y)) / (b.y - a.y) + a.x) {
      inside = !inside;
    }
  }
  return inside;
}

// ---------------------------------------------------------------------------
// Reading a diagram off a curve
// ---------------------------------------------------------------------------

function cumulativeLengths(points: readonly Vec2[]): number[] {
  const cum = [0];
  for (let i = 0; i < points.length; i++) {
    cum.push(cum[i] + dist(points[i], points[(i + 1) % points.length]));
  }
  return cum;
}

/**
 * Finds the crossings of a closed planar curve and orients them.
 *
 * Over/under comes from `heights` when given; otherwise the diagram is made
 * alternating (over, under, over, … along the curve), which is always
 * consistent for a closed curve. Crossings are numbered in the order the curve
 * first meets them, and those listed in `flips` have their over/under swapped.
 */
export function analyzeCurve(curve: DiagramCurve, flips: ReadonlySet<number> = new Set()): PlanarDiagram {
  const { points, heights } = curve;
  const N = points.length;
  if (N < 3) throw new DiagramError('The curve needs at least three points.');
  const cum = cumulativeLengths(points);
  const length = cum[N];

  interface RawHit {
    sa: number;
    sb: number;
    point: Vec2;
    za: number;
    zb: number;
    da: Vec2;
    db: Vec2;
  }
  const hits: RawHit[] = [];
  const heightAt = (i: number, t: number) =>
    heights ? heights[i] + (heights[(i + 1) % N] - heights[i]) * t : 0;

  for (let i = 0; i < N; i++) {
    const p = points[i];
    const p2 = points[(i + 1) % N];
    const r = sub(p2, p);
    const minX = Math.min(p.x, p2.x);
    const maxX = Math.max(p.x, p2.x);
    const minY = Math.min(p.y, p2.y);
    const maxY = Math.max(p.y, p2.y);
    for (let j = i + 2; j < N; j++) {
      if (i === 0 && j === N - 1) continue;
      const q = points[j];
      const q2 = points[(j + 1) % N];
      if (Math.max(q.x, q2.x) < minX || Math.min(q.x, q2.x) > maxX) continue;
      if (Math.max(q.y, q2.y) < minY || Math.min(q.y, q2.y) > maxY) continue;
      const s = sub(q2, q);
      const denom = cross(r, s);
      if (Math.abs(denom) < 1e-14) continue;
      const qp = sub(q, p);
      const t = cross(qp, s) / denom;
      const u = cross(qp, r) / denom;
      const tol = 1e-9;
      if (t < -tol || t > 1 + tol || u < -tol || u > 1 + tol) continue;
      const wrap = (x: number) => (x >= length - 1e-9 ? x - length : x);
      const sa = wrap(cum[i] + t * (cum[i + 1] - cum[i]));
      const sb = wrap(cum[j] + u * (cum[j + 1] - cum[j]));
      // A crossing exactly at a vertex shows up on both segments meeting there.
      if (
        hits.some(
          (h) =>
            (Math.abs(h.sa - sa) < 1e-7 && Math.abs(h.sb - sb) < 1e-7) ||
            (Math.abs(h.sa - sb) < 1e-7 && Math.abs(h.sb - sa) < 1e-7),
        )
      ) {
        continue;
      }
      hits.push({
        sa,
        sb,
        point: lerp2(p, p2, t),
        za: heightAt(i, t),
        zb: heightAt(j, u),
        da: unit(r),
        db: unit(s),
      });
    }
  }

  // Passages sorted along the curve; crossings numbered by first visit.
  const raw = hits.flatMap((h, hi) => [
    { s: h.sa, hit: hi, z: h.za, dir: h.da },
    { s: h.sb, hit: hi, z: h.zb, dir: h.db },
  ]);
  raw.sort((a, b) => a.s - b.s);
  const crossingOfHit = new Map<number, number>();
  for (const p of raw) if (!crossingOfHit.has(p.hit)) crossingOfHit.set(p.hit, crossingOfHit.size);

  const passages: Passage[] = raw.map((p) => ({
    s: p.s,
    crossing: crossingOfHit.get(p.hit)!,
    over: false,
    dir: p.dir,
  }));
  const crossings: DiagramCrossing[] = Array.from({ length: hits.length }, () => ({
    point: { x: 0, y: 0 },
    passages: [-1, -1] as [number, number],
    sign: 1 as 1 | -1,
  }));
  passages.forEach((p, idx) => {
    const c = crossings[p.crossing];
    if (c.passages[0] === -1) c.passages[0] = idx;
    else c.passages[1] = idx;
  });
  hits.forEach((h, hi) => {
    crossings[crossingOfHit.get(hi)!].point = h.point;
  });

  if (heights) {
    crossings.forEach((c) => {
      const [a, b] = c.passages;
      const za = raw[a].z;
      const zb = raw[b].z;
      if (Math.abs(za - zb) < 1e-9) throw new DiagramError('Two strands cross at the same height.');
      passages[a].over = za > zb;
      passages[b].over = zb > za;
    });
  } else {
    passages.forEach((p, idx) => {
      p.over = idx % 2 === 0;
    });
    for (const c of crossings) {
      if (passages[c.passages[0]].over === passages[c.passages[1]].over) {
        throw new DiagramError('This curve cannot be made alternating.');
      }
    }
  }
  for (const id of flips) {
    const c = crossings[id];
    if (!c) continue;
    passages[c.passages[0]].over = !passages[c.passages[0]].over;
    passages[c.passages[1]].over = !passages[c.passages[1]].over;
  }

  const m = passages.length;
  const label = (edge: number) => (((edge % m) + m) % m) + 1;
  const oriented: OrientedCrossing[] = crossings.map((c) => {
    const [a, b] = c.passages;
    const po = passages[a].over ? a : b;
    const pu = po === a ? b : a;
    const sign = cross(passages[po].dir, passages[pu].dir) > 0 ? 1 : -1;
    c.sign = sign;
    return {
      underIn: label(pu - 1),
      underOut: label(pu),
      overIn: label(po - 1),
      overOut: label(po),
      sign,
    };
  });

  return { points, cum, length, passages, crossings, oriented };
}

/** PD code of the diagram in the Knot Atlas convention (counterclockwise from the incoming under-edge). */
export function pdCode(diagram: PlanarDiagram): PDCrossing[] {
  return diagram.crossings.map((c, i) => {
    const o = diagram.oriented[i];
    const [a, b] = c.passages;
    const po = diagram.passages[a].over ? a : b;
    const pu = po === a ? b : a;
    // Going counterclockwise from the incoming under-edge, we meet the incoming
    // over-edge first exactly when the under-strand turns left onto the over-strand.
    const overInFirst = cross(diagram.passages[pu].dir, diagram.passages[po].dir) > 0;
    return overInFirst
      ? [o.underIn, o.overIn, o.underOut, o.overOut]
      : [o.underIn, o.overOut, o.underOut, o.overIn];
  });
}

// ---------------------------------------------------------------------------
// Seifert surface geometry
// ---------------------------------------------------------------------------

interface SeifertCircleGeometry {
  /** Edges (0-based) the circle runs along, in order. */
  edges: number[];
  /** The smoothed circle as a closed planar polygon. */
  polygon: Vec2[];
  /** +1 if it runs counterclockwise. */
  orientation: 1 | -1;
  /** Number of other Seifert circles enclosing this one. */
  depth: number;
  /** Height of its disk in the finished surface. */
  height: number;
}

export interface SeifertBuild {
  diagram: PlanarDiagram;
  /** Half-size of the neighbourhood of each crossing that gets smoothed. */
  eps: number;
  /** Vertical spacing between stacked disks. */
  layer: number;
  /** Height of each half-twist's over/under offset. */
  twist: number;
  circles: SeifertCircleGeometry[];
  circleOfEdge: number[];
  invariants: {
    crossings: number;
    circles: number;
    euler: number;
    genus: number;
    writhe: number;
  };
  alexander: number[];
}

/** Point and unit tangent at arc length s (wrapping around the closed curve). */
function sampleAt(d: PlanarDiagram, s: number): { p: Vec2; t: Vec2 } {
  const L = d.length;
  let ss = ((s % L) + L) % L;
  // Binary search for the segment containing ss.
  let lo = 0;
  let hi = d.points.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (d.cum[mid] <= ss) lo = mid;
    else hi = mid - 1;
  }
  const i = lo;
  const a = d.points[i];
  const b = d.points[(i + 1) % d.points.length];
  const seg = d.cum[i + 1] - d.cum[i] || 1;
  ss = Math.min(Math.max((ss - d.cum[i]) / seg, 0), 1);
  return { p: lerp2(a, b, ss), t: unit(sub(b, a)) };
}

/** The curve between arc lengths s0 < s1, as a polyline including both ends. */
function curveBetween(d: PlanarDiagram, s0: number, s1: number): Vec2[] {
  const out: Vec2[] = [sampleAt(d, s0).p];
  const L = d.length;
  const N = d.points.length;
  // Vertices strictly inside (s0, s1), walking forward with wrap-around.
  const startLap = Math.floor(s0 / L);
  for (let lap = startLap; lap * L < s1; lap++) {
    for (let i = 0; i < N; i++) {
      const s = lap * L + d.cum[i];
      if (s > s0 && s < s1) out.push(d.points[i]);
    }
  }
  out.push(sampleAt(d, s1).p);
  return out;
}

function edgeRange(d: PlanarDiagram, k: number): [number, number] {
  const m = d.passages.length;
  const s0 = d.passages[k].s;
  let s1 = d.passages[(k + 1) % m].s;
  if (k === m - 1) s1 += d.length;
  return [s0, s1];
}

const CONNECTOR_SAMPLES = 12;

/**
 * Smoothing connector at a crossing: leaves the curve just before passage
 * `pin` and rejoins just after the other passage `pout`. `morph` = 0 gives the
 * unsmoothed corner through the crossing point, 1 the smooth turn.
 */
function connector(b: SeifertBuild, pin: number, pout: number, morph = 1): Vec2[] {
  const d = b.diagram;
  const A = sampleAt(d, d.passages[pin].s - b.eps);
  const B = sampleAt(d, d.passages[pout].s + b.eps);
  const X = d.crossings[d.passages[pin].crossing].point;
  const k = 0.5 * b.eps;
  const c1 = { x: A.p.x + k * A.t.x, y: A.p.y + k * A.t.y };
  const c2 = { x: B.p.x - k * B.t.x, y: B.p.y - k * B.t.y };
  const out: Vec2[] = [];
  for (let i = 0; i <= CONNECTOR_SAMPLES; i++) {
    const u = i / CONNECTOR_SAMPLES;
    const v = 1 - u;
    const bez = {
      x: v * v * v * A.p.x + 3 * v * v * u * c1.x + 3 * v * u * u * c2.x + u * u * u * B.p.x,
      y: v * v * v * A.p.y + 3 * v * v * u * c1.y + 3 * v * u * u * c2.y + u * u * u * B.p.y,
    };
    const corner = u < 0.5 ? lerp2(A.p, X, 2 * u) : lerp2(X, B.p, 2 * u - 1);
    out.push(lerp2(corner, bez, morph));
  }
  return out;
}

function otherPassage(d: PlanarDiagram, p: number): number {
  const c = d.crossings[d.passages[p].crossing];
  return c.passages[0] === p ? c.passages[1] : c.passages[0];
}

/** Trimmed polyline of edge k (passage k + eps to passage k+1 − eps). */
function edgePolyline(b: SeifertBuild, k: number): Vec2[] {
  const [s0, s1] = edgeRange(b.diagram, k);
  return curveBetween(b.diagram, s0 + b.eps, s1 - b.eps);
}

/**
 * Runs Seifert's algorithm on a diagram: smooth, find the circles and their
 * nesting, and choose the scales used to draw the surface.
 */
export function buildSeifert(diagram: PlanarDiagram, size = 4): SeifertBuild {
  const n = diagram.crossings.length;
  const m = diagram.passages.length;
  const alexander = alexanderPolynomial(diagram.oriented);

  // Smoothing radius: well inside the shortest edge and the closest pair of crossings.
  let eps = 0.09 * size;
  for (let k = 0; k < m; k++) {
    const [s0, s1] = edgeRange(diagram, k);
    eps = Math.min(eps, 0.36 * (s1 - s0));
  }
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      eps = Math.min(eps, 0.3 * dist(diagram.crossings[i].point, diagram.crossings[j].point));
    }
  }
  const layer = 0.16 * size;
  const twist = 0.28 * layer; // < layer / π keeps every band clear of the disks.

  const build: SeifertBuild = {
    diagram,
    eps,
    layer,
    twist,
    circles: [],
    circleOfEdge: new Array(m).fill(0),
    invariants: { crossings: n, circles: 1, euler: 1, genus: 0, writhe: 0 },
    alexander,
  };

  if (n === 0) {
    const polygon = diagram.points.slice();
    build.circles = [
      { edges: [], polygon, orientation: signedArea(polygon) >= 0 ? 1 : -1, depth: 0, height: 0 },
    ];
    return build;
  }

  const cycles = seifertCircles(diagram.oriented).map((cyc) => cyc.map((label) => label - 1));
  build.circles = cycles.map((edges, ci) => {
    edges.forEach((e) => (build.circleOfEdge[e] = ci));
    const polygon: Vec2[] = [];
    for (const e of edges) {
      polygon.push(...edgePolyline(build, e));
      const pin = (e + 1) % m;
      const conn = connector(build, pin, otherPassage(diagram, pin));
      polygon.push(...conn.slice(1, -1));
    }
    return { edges, polygon, orientation: signedArea(polygon) >= 0 ? 1 : -1, depth: 0, height: 0 };
  });
  for (const c of build.circles) {
    c.depth = build.circles.filter((o) => o !== c && pointInPolygon(c.polygon[0], o.polygon)).length;
  }
  const maxDepth = Math.max(...build.circles.map((c) => c.depth));
  for (const c of build.circles) c.height = (c.depth - maxDepth / 2) * layer;

  const s = build.circles.length;
  build.invariants = {
    crossings: n,
    circles: s,
    euler: s - n,
    genus: (n - s + 1) / 2,
    writhe: diagram.oriented.reduce((acc, c) => acc + c.sign, 0),
  };
  return build;
}

// ---------------------------------------------------------------------------
// Curves for each stage of the animation
// ---------------------------------------------------------------------------

export interface StageCurve {
  points: Vec3[];
  /** The Seifert circle this curve has become, once every crossing on it is smoothed. */
  circle: number | null;
}

export interface CurveState {
  /** Per crossing: 0 = untouched, 0.5 = flattened, 1 = fully smoothed. */
  smoothing: (crossing: number) => number;
  /** 0 = flat on the page, 1 = every circle at its disk height. */
  lift: number;
}

/** Height offset of a strand passing through a crossing, at fraction v of the way. */
function bumpAt(over: boolean, scale: number, v: number, twist: number): number {
  return (over ? 1 : -1) * twist * scale * Math.sin(Math.PI * v);
}

/**
 * The closed curves at an intermediate stage: crossings with smoothing < 0.5
 * are still crossings (their over/under bump flattening as smoothing → 0.5);
 * the rest are smoothed, morphing into their final turns as smoothing → 1.
 */
export function stageCurves(b: SeifertBuild, state: CurveState): StageCurve[] {
  const d = b.diagram;
  const m = d.passages.length;
  const heightOf = (edge: number) => state.lift * b.circles[b.circleOfEdge[edge]].height;

  if (m === 0) {
    const z = state.lift * b.circles[0].height;
    return [{ points: d.points.map((p) => [p.x, p.y, z] as Vec3), circle: 0 }];
  }

  const visited = new Array(m).fill(false);
  const curves: StageCurve[] = [];
  const PIECE = 8;
  for (let start = 0; start < m; start++) {
    if (visited[start]) continue;
    const pts: Vec3[] = [];
    let allSmoothed = true;
    let e = start;
    while (!visited[e]) {
      visited[e] = true;
      const z = heightOf(e);
      for (const p of edgePolyline(b, e)) pts.push([p.x, p.y, z]);
      const pin = (e + 1) % m;
      const crossing = d.passages[pin].crossing;
      const sm = state.smoothing(crossing);
      if (sm >= 0.5) {
        const pout = otherPassage(d, pin);
        const conn = connector(b, pin, pout, Math.min(1, 2 * sm - 1));
        for (const p of conn.slice(1, -1)) pts.push([p.x, p.y, z]);
        e = pout;
      } else {
        allSmoothed = false;
        const A = sampleAt(d, d.passages[pin].s - b.eps).p;
        const B = sampleAt(d, d.passages[pin].s + b.eps).p;
        const z1 = heightOf(pin);
        const scale = 1 - 2 * sm;
        for (let i = 1; i < PIECE; i++) {
          const v = i / PIECE;
          const p = lerp2(A, B, v);
          pts.push([p.x, p.y, z + (z1 - z) * v + bumpAt(d.passages[pin].over, scale, v, b.twist)]);
        }
        e = pin;
      }
    }
    curves.push({ points: pts, circle: allSmoothed ? b.circleOfEdge[start] : null });
  }
  return curves;
}

/**
 * The boundary of the finished surface: each edge at its circle's height, and
 * at each crossing the edge of the twisted band, which rises over (or dips
 * under) the other strand. It projects back onto the original diagram.
 */
export function boundaryCurve(b: SeifertBuild): Vec3[] {
  return stageCurves(b, { smoothing: () => 0, lift: 1 })[0].points;
}

/** The straight piece of strand through a crossing, for passage p (used to draw the over-strand). */
export function passageSegment(b: SeifertBuild, p: number): [Vec2, Vec2] {
  const s = b.diagram.passages[p].s;
  return [sampleAt(b.diagram, s - b.eps).p, sampleAt(b.diagram, s + b.eps).p];
}

/** Outline of a crossing's band seen from above: a bow tie between the two smoothing turns. */
export function bandOutline(b: SeifertBuild, crossing: number): Vec2[] {
  const [A, B] = b.diagram.crossings[crossing].passages;
  return [...connector(b, A, B), ...connector(b, B, A)];
}

export interface BandGrid {
  /** Row-major grid of (sRes + 1) × (uRes + 1) points; index = iu * (sRes + 1) + is. */
  points: Vec3[];
  sRes: number;
  uRes: number;
}

/**
 * The half-twisted band at a crossing, over u ∈ [u0, u1]. With passages A
 * (first) and B, the band joins the circle α through A's incoming edge
 * (u = 0) to the circle β through B's incoming edge (u = 1). Its side edges
 * s = 0 and s = 1 are the two strands of the crossing; halfway across, the
 * band is vertical, and the strand on top is the over-strand.
 */
export function bandGrid(b: SeifertBuild, crossing: number, u0 = 0, u1 = 1, sRes = 10, uRes = 10): BandGrid {
  const d = b.diagram;
  const m = d.passages.length;
  const [A, B] = d.crossings[crossing].passages;
  const alpha = connector(b, A, B);
  const beta = connector(b, B, A);
  const za = b.circles[b.circleOfEdge[(A - 1 + m) % m]].height;
  const zb = b.circles[b.circleOfEdge[(B - 1 + m) % m]].height;
  const tau = d.passages[A].over ? 1 : -1;
  const points: Vec3[] = [];
  const at = (curve: Vec2[], s: number) => {
    const x = s * (curve.length - 1);
    const i = Math.min(Math.floor(x), curve.length - 2);
    return lerp2(curve[i], curve[i + 1], x - i);
  };
  for (let iu = 0; iu <= uRes; iu++) {
    const u = u0 + ((u1 - u0) * iu) / uRes;
    for (let is = 0; is <= sRes; is++) {
      const s = is / sRes;
      const p = lerp2(at(alpha, s), at(beta, 1 - s), u);
      const z = za + (zb - za) * u + tau * (1 - 2 * s) * Math.sin(Math.PI * u) * b.twist;
      points.push([p.x, p.y, z]);
    }
  }
  return { points, sRes, uRes };
}

// ---------------------------------------------------------------------------
// Diagram generators
// ---------------------------------------------------------------------------

/** Centres the curve and scales it to fit a box of the given half-width. */
function normalize(curve: DiagramCurve, half = 2): DiagramCurve {
  const xs = curve.points.map((p) => p.x);
  const ys = curve.points.map((p) => p.y);
  const cx = (Math.max(...xs) + Math.min(...xs)) / 2;
  const cy = (Math.max(...ys) + Math.min(...ys)) / 2;
  const ext = Math.max(Math.max(...xs) - cx, Math.max(...ys) - cy);
  const k = half / ext;
  return {
    points: curve.points.map((p) => ({ x: (p.x - cx) * k, y: (p.y - cy) * k })),
    heights: curve.heights?.map((z) => z * k),
  };
}

function parametric(f: (t: number) => Vec3, samples: number): DiagramCurve {
  const points: Vec2[] = [];
  const heights: number[] = [];
  for (let i = 0; i < samples; i++) {
    const [x, y, z] = f((2 * Math.PI * i) / samples);
    points.push({ x, y });
    heights.push(z);
  }
  return normalize({ points, heights });
}

export function roundUnknot(samples = 160): DiagramCurve {
  return parametric((t) => [Math.cos(t), Math.sin(t), 0], samples);
}

/** The (2, q) torus knot drawn as a closed two-strand braid. */
export function torusKnot2q(q: number, samples = 720): DiagramCurve {
  return parametric((t) => {
    const r = 1 + 0.5 * Math.cos(q * t);
    return [r * Math.cos(2 * t), r * Math.sin(2 * t), Math.sin(q * t)];
  }, samples);
}

/** The figure-eight knot (2 + cos 2t)·e^(3it), height sin 4t. */
function figureEightCurve(samples = 720): DiagramCurve {
  return parametric((t) => {
    const r = 2 + Math.cos(2 * t);
    return [r * Math.cos(3 * t), r * Math.sin(3 * t), Math.sin(4 * t)];
  }, samples);
}

/**
 * A two-bridge knot as the plat closure of a 4-strand braid, laid out
 * horizontally: twist regions of a₁, a₂, a₃, … crossings alternate between
 * the middle pair and the top pair of strands, with caps at both ends. The
 * curve has no heights, so it is drawn alternating: that gives the knot with
 * continued fraction [a₁, a₂, …] (odd length).
 */
function platClosure(twists: readonly number[], samplesPerColumn = 22): DiagramCurve {
  const columns: number[] = [];
  twists.forEach((a, i) => {
    for (let k = 0; k < a; k++) columns.push(i % 2 === 0 ? 1 : 0);
  });
  const w = 0.8; // column width
  const lead = 0.35;
  const laneY = (lane: number) => 1.5 - lane;
  const ncol = columns.length;
  const x0 = 0;
  const x1 = lead * 2 + ncol * w;
  const points: Vec2[] = [];

  const columnPath = (col: number, leftLane: number, rightLane: number, forward: boolean) => {
    const xa = lead + col * w;
    for (let i = 0; i < samplesPerColumn; i++) {
      const f = i / samplesPerColumn;
      const t = forward ? f : 1 - f;
      const ease = t * t * (3 - 2 * t);
      points.push({ x: xa + t * w, y: laneY(leftLane) + (laneY(rightLane) - laneY(leftLane)) * ease });
    }
  };
  const cap = (atRight: boolean, fromLane: number, toLane: number) => {
    const xc = atRight ? x1 : x0;
    const ya = laneY(fromLane);
    const yb = laneY(toLane);
    const r = Math.abs(ya - yb) / 2;
    const steps = 18;
    for (let i = 1; i < steps; i++) {
      const th = (Math.PI * i) / steps;
      points.push({ x: xc + (atRight ? 1 : -1) * r * Math.sin(th), y: ya + ((yb - ya) * (1 - Math.cos(th))) / 2 });
    }
  };

  let lane = 0;
  let forward = true;
  let guard = 0;
  do {
    if (forward) {
      points.push({ x: x0, y: laneY(lane) });
      for (let c = 0; c < ncol; c++) {
        const p = columns[c];
        const to = lane === p ? p + 1 : lane === p + 1 ? p : lane;
        columnPath(c, lane, to, true);
        lane = to;
      }
      points.push({ x: x1, y: laneY(lane) });
      const partner = lane ^ 1;
      cap(true, lane, partner);
      lane = partner;
      forward = false;
    } else {
      points.push({ x: x1, y: laneY(lane) });
      for (let c = ncol - 1; c >= 0; c--) {
        const p = columns[c];
        const to = lane === p ? p + 1 : lane === p + 1 ? p : lane;
        columnPath(c, to, lane, false);
        lane = to;
      }
      points.push({ x: x0, y: laneY(lane) });
      const partner = lane ^ 1;
      cap(false, lane, partner);
      lane = partner;
      forward = true;
    }
    if (++guard > 8) throw new DiagramError('Plat closure is not a knot.');
  } while (!(lane === 0 && forward));
  return normalize({ points: dedupe(points) });
}

/**
 * The closure of a braid on `strands` strands, drawn as concentric circles.
 * Generator ±i crosses strands i and i+1 (counting from the inside); for +i
 * the strand moving outward passes over.
 */
function braidClosure(word: readonly number[], strands: number, samplesPerColumn = 26): DiagramCurve {
  const m = word.length;
  const radius = (lane: number) => 1 + 0.55 * lane;
  const points: Vec2[] = [];
  const heights: number[] = [];
  let lane = 0;
  let guard = 0;
  do {
    for (let c = 0; c < m; c++) {
      const g = word[c];
      const p = Math.abs(g) - 1;
      const to = lane === p ? p + 1 : lane === p + 1 ? p : lane;
      const crossing = to !== lane;
      const outward = to > lane;
      for (let i = 0; i < samplesPerColumn; i++) {
        const f = i / samplesPerColumn;
        const ease = f * f * (3 - 2 * f);
        const r = radius(lane) + (radius(to) - radius(lane)) * ease;
        const a = (2 * Math.PI * (c + f)) / m;
        points.push({ x: r * Math.cos(a), y: r * Math.sin(a) });
        const over = crossing && (g > 0 ? outward : !outward);
        heights.push(crossing ? (over ? 1 : -1) * Math.sin(Math.PI * f) * 0.3 : 0);
      }
      lane = to;
    }
    if (++guard > strands + 1) throw new DiagramError('Braid closure is not a knot.');
  } while (lane !== 0);
  if (points.length !== m * samplesPerColumn * strands) {
    throw new DiagramError('Braid closure is not a knot.');
  }
  return normalize({ points, heights });
}

function dedupe(points: Vec2[]): Vec2[] {
  const out: Vec2[] = [];
  for (const p of points) {
    const last = out[out.length - 1];
    if (!last || dist(last, p) > 1e-6) out.push(p);
  }
  while (out.length > 1 && dist(out[0], out[out.length - 1]) < 1e-6) out.pop();
  return out;
}

/**
 * Turns a freehand stroke into a clean closed curve: joins the ends, resamples
 * at even spacing and smooths away jitter (Taubin smoothing, which does not
 * shrink the curve).
 */
export function cleanStroke(stroke: readonly Vec2[], samples = 320): Vec2[] {
  const pts = dedupe(stroke.slice());
  if (pts.length < 8) throw new DiagramError('Draw a longer loop.');
  const cum = cumulativeLengths(pts);
  const L = cum[pts.length];
  const out: Vec2[] = [];
  let j = 0;
  for (let i = 0; i < samples; i++) {
    const s = (L * i) / samples;
    while (cum[j + 1] < s) j++;
    const seg = cum[j + 1] - cum[j] || 1;
    out.push(lerp2(pts[j], pts[(j + 1) % pts.length], (s - cum[j]) / seg));
  }
  let cur = out;
  for (let iter = 0; iter < 12; iter++) {
    for (const k of [0.5, -0.53]) {
      cur = cur.map((p, i) => {
        const a = cur[(i - 1 + cur.length) % cur.length];
        const b = cur[(i + 1) % cur.length];
        return { x: p.x + k * ((a.x + b.x) / 2 - p.x), y: p.y + k * ((a.y + b.y) / 2 - p.y) };
      });
    }
  }
  return cur;
}

/**
 * Checks that a diagram is clean enough to draw Seifert's algorithm on:
 * not too many crossings, crossings not too close, strands not too tangent.
 * Returns a human-readable problem, or null.
 */
export function diagramProblem(d: PlanarDiagram, size = 4): string | null {
  const n = d.crossings.length;
  if (n > 12) return `That loop has ${n} crossings; keep it to 12 or fewer.`;
  for (const c of d.crossings) {
    const [a, b] = c.passages;
    if (Math.abs(cross(d.passages[a].dir, d.passages[b].dir)) < Math.sin((18 * Math.PI) / 180)) {
      return 'Two strands cross at too shallow an angle. Make the crossings more like an X.';
    }
  }
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (dist(d.crossings[i].point, d.crossings[j].point) < 0.06 * size) {
        return 'Two crossings are too close together. Spread the loop out a little.';
      }
    }
  }
  const m = d.passages.length;
  for (let k = 0; k < m; k++) {
    const [s0, s1] = edgeRange(d, k);
    if (s1 - s0 < 0.05 * size) return 'Two crossings are too close together. Spread the loop out a little.';
  }
  return null;
}

// ---------------------------------------------------------------------------
// Preset diagrams
// ---------------------------------------------------------------------------

export interface DiagramPreset {
  id: string;
  /** Short label, e.g. "5₂". */
  label: string;
  /** What the diagram shows. */
  name: string;
  /** Rolfsen id of the knot it represents (see KNOT_TABLE). */
  knot: string;
  make: () => DiagramCurve;
}

/**
 * Minimal diagrams of table knots (all alternating, so Seifert's algorithm
 * gives a minimal-genus surface), plus closed-braid diagrams for comparison.
 */
export const DIAGRAM_PRESETS: readonly DiagramPreset[] = [
  { id: 'unknot', label: '0₁', name: 'Unknot', knot: '0_1', make: () => roundUnknot() },
  { id: 'trefoil', label: '3₁', name: 'Trefoil', knot: '3_1', make: () => torusKnot2q(3) },
  { id: 'figure-eight', label: '4₁', name: 'Figure-eight', knot: '4_1', make: () => platClosure([2, 1, 1]) },
  { id: 'cinquefoil', label: '5₁', name: 'Cinquefoil', knot: '5_1', make: () => torusKnot2q(5) },
  { id: '5_2', label: '5₂', name: 'Three-twist knot', knot: '5_2', make: () => platClosure([3, 1, 1]) },
  { id: '6_1', label: '6₁', name: 'Stevedore knot', knot: '6_1', make: () => platClosure([4, 1, 1]) },
  { id: '6_2', label: '6₂', name: 'The knot 6₂', knot: '6_2', make: () => platClosure([3, 1, 2]) },
  { id: '6_3', label: '6₃', name: 'The knot 6₃', knot: '6_3', make: () => platClosure([2, 1, 1, 1, 1]) },
  { id: '7_1', label: '7₁', name: 'Septafoil', knot: '7_1', make: () => torusKnot2q(7) },
  { id: '7_4', label: '7₄', name: 'The knot 7₄', knot: '7_4', make: () => platClosure([3, 1, 3]) },
  {
    id: 'braid-4_1',
    label: '4₁ as braid',
    name: 'Figure-eight as a closed 3-braid',
    knot: '4_1',
    make: () => figureEightCurve(),
  },
  {
    id: 'braid-5_2',
    label: '5₂ as braid',
    name: '5₂ as a closed 3-braid',
    knot: '5_2',
    make: () => braidClosure([1, 1, 1, 2, -1, 2], 3),
  },
];
