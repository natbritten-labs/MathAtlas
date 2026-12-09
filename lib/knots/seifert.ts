/**
 * Seifert's algorithm (H. Seifert, "Über das Geschlecht von Knoten", Math. Ann. 110, 1935) on any
 * oriented knot diagram given by its PD code.
 *
 * 1. Smooth every crossing the way the orientation allows: the two incoming strands turn into the
 *    two outgoing ones without crossing. The diagram falls apart into disjoint oriented circles,
 *    the Seifert circles.
 * 2. Each circle bounds a disc. Nested circles are stacked, inner discs higher, so the discs are
 *    disjoint.
 * 3. At each crossing a band with a half twist joins the two circles that met there. Discs plus
 *    bands form an oriented surface whose boundary is the knot.
 *
 * With c crossings and s circles the surface has Euler characteristic s − c, so for a knot its genus
 * is g = (c − s + 1)/2. Its first homology has rank 2g, with a basis of loops given by the cycles of
 * the Seifert graph (a vertex per circle, an edge per band). The Seifert matrix records how each loop
 * links every loop pushed off the surface; det(V − tVᵀ) is the Alexander polynomial and the
 * signature of V + Vᵀ is the knot's signature. The tests check both against KnotInfo for every knot
 * up to 12 crossings.
 *
 * Conventions: the PD conventions of ./diagram. At X[a, b, c, d] the oriented smoothing joins a → b
 * and d → c at a right-handed crossing, a → d and b → c at a left-handed one. Positions of a crossing
 * are counterclockwise, and the plane is the one the diagram is drawn in by ./layout (its largest face
 * outside), so "counterclockwise", "inside" and "nested" mean what they look like on screen.
 */
import { type Diagram, edgeEnds, faces } from './diagram';

export interface SeifertCircle {
  /** Edges of the diagram met going round the circle in its orientation. */
  edges: number[];
  /** The crossing passed (as a smoothing arc) after each edge. */
  crossings: number[];
  /** Runs counterclockwise in the plane of the drawing. */
  ccw: boolean;
  /** The circle immediately enclosing this one, or −1. */
  parent: number;
  /** Nesting depth: 0 for circles not inside any other. */
  depth: number;
}

export interface SeifertBand {
  crossing: number;
  sign: 1 | -1;
  /** The circles joined: [the one through the incoming under-edge, the one through the outgoing under-edge]. */
  circles: [number, number];
  /** Quad position p at which the first circle's smoothing arc starts (it joins positions p and p + 1). */
  p: number;
  /** Which end's circle encloses the crossing (0 or 1), or −1 when the two circles sit side by side. */
  outer: -1 | 0 | 1;
}

export interface SeifertLoopStep {
  band: number;
  from: number;
  to: number;
}

export interface Seifert {
  circles: SeifertCircle[];
  circleOfEdge: Map<number, number>;
  bands: SeifertBand[];
  /** Genus of the surface, (c − s + 1)/2. */
  genus: number;
  /** A basis of loops on the surface, each as the bands it crosses in order. */
  loops: SeifertLoopStep[][];
  /** The Seifert matrix: V[i][j] = lk(loop i, loop j pushed off the surface). */
  V: number[][];
}

class UnionFind {
  parent: number[];
  constructor(n: number) {
    this.parent = Array.from({ length: n }, (_, i) => i);
  }
  find(i: number): number {
    while (this.parent[i] !== i) {
      this.parent[i] = this.parent[this.parent[i]];
      i = this.parent[i];
    }
    return i;
  }
  union(a: number, b: number) {
    this.parent[this.find(a)] = this.find(b);
  }
}

/** The outgoing edge each incoming edge turns into under the oriented smoothing. */
export function smoothingSuccessor(d: Diagram): Map<number, number> {
  const next = new Map<number, number>();
  d.x.forEach((q, i) => {
    if (d.sign[i] === 1) {
      next.set(q[0], q[1]);
      next.set(q[3], q[2]);
    } else {
      next.set(q[0], q[3]);
      next.set(q[1], q[2]);
    }
  });
  return next;
}

/** Seifert's algorithm: circles, nesting, bands, genus, a loop basis and the Seifert matrix. */
export function seifert(d: Diagram): Seifert {
  if (d.x.length === 0) return { circles: [], circleOfEdge: new Map(), bands: [], genus: 0, loops: [], V: [] };
  const next = smoothingSuccessor(d);
  const { head, tail } = edgeEnds(d);

  // 1. Circles: cycles of the smoothing successor.
  const circleOfEdge = new Map<number, number>();
  const raw: { edges: number[]; crossings: number[] }[] = [];
  for (const start of [...next.keys()].sort((a, b) => a - b)) {
    if (circleOfEdge.has(start)) continue;
    const edges: number[] = [];
    const crossings: number[] = [];
    let e = start;
    while (!circleOfEdge.has(e)) {
      circleOfEdge.set(e, raw.length);
      edges.push(e);
      crossings.push(head.get(e)![0]);
      e = next.get(e)!;
    }
    raw.push({ edges, crossings });
  }
  const s = raw.length;

  // 2. Regions between the circles: faces of the diagram, merged across the middle of each smoothing.
  const fs = faces(d);
  const faceOf = new Map<string, number>();
  fs.forEach((f, fi) => f.forEach(([i, p]) => faceOf.set(`${i},${p}`, fi)));
  const uf = new UnionFind(fs.length);
  d.x.forEach((_, i) => {
    const [c1, c2] = d.sign[i] === 1 ? [1, 3] : [0, 2];
    uf.union(faceOf.get(`${i},${c1}`)!, faceOf.get(`${i},${c2}`)!);
  });
  let outerFace = 0;
  fs.forEach((f, fi) => {
    if (f.length > fs[outerFace].length) outerFace = fi;
  });
  const regionOfFace = (fi: number) => uf.find(fi);
  const leftRegion = raw.map((c) => {
    const [i, p] = tail.get(c.edges[0])!;
    return regionOfFace(faceOf.get(`${i},${p}`)!);
  });
  const rightRegion = raw.map((c) => {
    const [i, p] = head.get(c.edges[0])!;
    return regionOfFace(faceOf.get(`${i},${p}`)!);
  });

  // 3. The tree of regions and circles, rooted at the outer region, gives nesting and orientation.
  const circlesAt = new Map<number, number[]>();
  for (let c = 0; c < s; c++) {
    for (const r of [leftRegion[c], rightRegion[c]]) {
      if (!circlesAt.has(r)) circlesAt.set(r, []);
      circlesAt.get(r)!.push(c);
    }
  }
  const inside = new Array<number>(s).fill(-1);
  const parent = new Array<number>(s).fill(-1);
  const depth = new Array<number>(s).fill(0);
  const regionParent = new Map<number, number>(); // region -> circle enclosing it (−1 for the outer region)
  const root = regionOfFace(outerFace);
  regionParent.set(root, -1);
  const queue = [root];
  while (queue.length) {
    const r = queue.shift()!;
    for (const c of circlesAt.get(r) ?? []) {
      if (inside[c] >= 0 || regionParent.get(r) === c) continue;
      const inner = leftRegion[c] === r ? rightRegion[c] : leftRegion[c];
      inside[c] = inner;
      parent[c] = regionParent.get(r)!;
      depth[c] = parent[c] < 0 ? 0 : depth[parent[c]] + 1;
      regionParent.set(inner, c);
      queue.push(inner);
    }
  }
  const circles: SeifertCircle[] = raw.map((c, k) => ({ ...c, ccw: inside[k] === leftRegion[k], parent: parent[k], depth: depth[k] }));

  // 4. Bands.
  const bands: SeifertBand[] = d.x.map((q, i) => {
    const sign = d.sign[i];
    const a = circleOfEdge.get(q[0])!;
    const b = circleOfEdge.get(q[2])!;
    const middle = regionOfFace(faceOf.get(`${i},${sign === 1 ? 1 : 0}`)!);
    const outer: -1 | 0 | 1 = middle === inside[a] ? 0 : middle === inside[b] ? 1 : -1;
    return { crossing: i, sign, circles: [a, b], p: sign === 1 ? 0 : 3, outer };
  });

  const genus = (d.x.length - s + 1) / 2;
  const loops = loopBasis(s, bands);
  const V = seifertMatrix(circles, bands, loops);
  return { circles, circleOfEdge, bands, genus, loops, V };
}

/** Fundamental cycles of the Seifert graph from a breadth-first spanning tree. */
function loopBasis(s: number, bands: readonly SeifertBand[]): SeifertLoopStep[][] {
  const adj: { band: number; to: number }[][] = Array.from({ length: s }, () => []);
  bands.forEach((b, k) => {
    adj[b.circles[0]].push({ band: k, to: b.circles[1] });
    adj[b.circles[1]].push({ band: k, to: b.circles[0] });
  });
  const up = new Array<{ circle: number; band: number } | null>(s).fill(null);
  const seen = new Array<boolean>(s).fill(false);
  const level = new Array<number>(s).fill(0);
  const tree = new Set<number>();
  seen[0] = true;
  const queue = [0];
  while (queue.length) {
    const c = queue.shift()!;
    for (const { band, to } of adj[c]) {
      if (seen[to]) continue;
      seen[to] = true;
      up[to] = { circle: c, band };
      level[to] = level[c] + 1;
      tree.add(band);
      queue.push(to);
    }
  }
  const loops: SeifertLoopStep[][] = [];
  bands.forEach((b, k) => {
    if (tree.has(k)) return;
    const [x, y] = b.circles;
    // Cross the band from x to y, then walk the tree back from y to x.
    const fromY: SeifertLoopStep[] = [];
    const fromX: SeifertLoopStep[] = [];
    let u = y, v = x;
    while (u !== v) {
      if (level[u] >= level[v]) {
        const st = up[u]!;
        fromY.push({ band: st.band, from: u, to: st.circle });
        u = st.circle;
      } else {
        const st = up[v]!;
        fromX.push({ band: st.band, from: st.circle, to: v });
        v = st.circle;
      }
    }
    loops.push([{ band: k, from: x, to: y }, ...fromY, ...fromX.reverse()]);
  });
  return loops;
}

/**
 * The Seifert form lk(a, b⁺), computed from a concrete picture of the surface. Discs are stacked by
 * nesting; a disc's positive side faces up when its circle runs counterclockwise. A loop crosses each
 * band at its own offset across the band, and on each disc it runs in a thin collar just inside the
 * circle, counterclockwise from where it arrives to where it leaves. Looking down, the linking number
 * counts the crossings where a passes over b⁺, with their signs. These happen in three places:
 *
 *  - on a disc whose positive side faces down (a clockwise circle), where a lies above b⁺: once for
 *    each pair of collar paths whose ends interleave round the circle;
 *  - where a band to an inner circle folds back over the collar of the enclosing disc, and a crosses
 *    that band above a collar path of b⁺;
 *  - inside a band both loops cross: the half twist swaps them over once.
 */
function seifertMatrix(circles: readonly SeifertCircle[], bands: readonly SeifertBand[], loops: readonly SeifertLoopStep[][]): number[][] {
  const m = loops.length;
  // Counterclockwise rank of each crossing round each circle.
  const rank = new Map<string, number>();
  circles.forEach((c, k) => {
    const order = c.ccw ? c.crossings : [...c.crossings].reverse();
    order.forEach((x, r) => rank.set(`${k},${x}`, r));
  });
  const spacing = 0.8 / Math.max(m, 1);
  const offset = (i: number) => -0.4 + spacing * (i + 0.5);
  const delta = 0.25 * spacing; // the push-off b⁺ is shifted slightly across the bands
  // Position round circle c (in units of chord slots) where a loop at offset v crosses band k. Going
  // across a band in the direction of increasing offset moves counterclockwise round a circle the
  // band leaves outwards, and clockwise round one it folds back over.
  const position = (c: number, k: number, v: number) => {
    const b = bands[k];
    const end = b.circles[0] === c ? 0 : 1;
    const folded = b.outer === end;
    return rank.get(`${c},${b.crossing}`)! + 0.5 + 0.6 * (folded ? -v : v);
  };
  interface Portion {
    circle: number;
    from: number;
    to: number;
  }
  const portions = (loop: readonly SeifertLoopStep[], v: number): Portion[] =>
    loop.map((st, k) => {
      const nx = loop[(k + 1) % loop.length];
      return { circle: st.to, from: position(st.to, st.band, v), to: position(st.to, nx.band, v) };
    });
  const point = (c: number, pos: number): [number, number] => {
    const a = (2 * Math.PI * pos) / circles[c].crossings.length;
    return [Math.cos(a), Math.sin(a)];
  };
  const cross = (u: [number, number], w: [number, number]) => u[0] * w[1] - u[1] * w[0];
  const sub = (u: [number, number], w: [number, number]): [number, number] => [u[0] - w[0], u[1] - w[1]];
  /** Signed crossing of two chords of the unit circle (0 if they miss). */
  const chordCrossing = (c: number, p: Portion, q: Portion) => {
    const a0 = point(c, p.from), a1 = point(c, p.to), b0 = point(c, q.from), b1 = point(c, q.to);
    const da = sub(a1, a0), db = sub(b1, b0);
    const s1 = Math.sign(cross(da, sub(b0, a0))), s2 = Math.sign(cross(da, sub(b1, a0)));
    const s3 = Math.sign(cross(db, sub(a0, b0))), s4 = Math.sign(cross(db, sub(a1, b0)));
    if (s1 * s2 >= 0 || s3 * s4 >= 0) return 0;
    return Math.sign(cross(da, db));
  };
  const within = (c: number, x: number, from: number, to: number) => {
    const n = circles[c].crossings.length;
    const mod = (t: number) => ((t % n) + n) % n;
    return mod(x - from) < mod(to - from);
  };

  const V = Array.from({ length: m }, () => new Array<number>(m).fill(0));
  for (let i = 0; i < m; i++) {
    const va = offset(i);
    const A = portions(loops[i], va);
    for (let j = 0; j < m; j++) {
      const vb = offset(j) + delta;
      const B = portions(loops[j], vb);
      let lk = 0;
      // Collar paths on discs whose positive side faces down.
      for (const p of A) {
        if (circles[p.circle].ccw) continue;
        for (const q of B) if (q.circle === p.circle) lk += chordCrossing(p.circle, p, q);
      }
      for (const st of loops[i]) {
        const b = bands[st.band];
        // Bands folding back over an enclosing disc's collar.
        if (b.outer !== -1) {
          const P = b.circles[b.outer];
          const phi = position(P, st.band, va);
          const inward = st.from === P;
          for (const q of B) if (q.circle === P && within(P, phi, q.from, q.to)) lk += inward ? -1 : 1;
        }
        // The half twist inside a band both loops cross.
        const other = loops[j].find((t) => t.band === st.band);
        if (other) {
          const twist = -b.sign;
          const sa = st.from === b.circles[0] ? 1 : -1;
          const sb = other.from === b.circles[0] ? 1 : -1;
          if (twist * (va - vb) > 0) lk += sa * sb * twist;
        }
      }
      V[i][j] = lk;
    }
  }
  return V;
}

// ---------------------------------------------------------------------------
// Pictures of the surface: the circles in the plane, and the surface in space
// ---------------------------------------------------------------------------

export type Vec2 = [number, number];
export type Vec3 = [number, number, number];

export interface SeifertPicture {
  /** Each edge of the diagram, trimmed back from the crossings at both ends. */
  runs: Map<number, Vec2[]>;
  /** ends[x][p]: where the edge at position p of crossing x stops short of the crossing. */
  ends: Vec2[][];
  /** Where each crossing is drawn. */
  centres: Vec2[];
  /** Each Seifert circle as a smooth closed curve, rounding off the smoothed crossings. */
  rounded: Vec2[][];
  /** Each Seifert circle as a closed polygon, cut straight across at each smoothed crossing. */
  polygons: Vec2[][];
}

interface DrawingLike {
  strands: Vec2[][];
  crossings: { p: Vec2; over: [number, number]; under: [number, number] }[];
}

/**
 * Places Seifert's construction on a drawing of the diagram (from ./layout): every edge is cut back
 * a little way from each crossing, and the gaps are closed up the way the smoothing says.
 */
export function seifertPicture(d: Diagram, S: Seifert, dr: DrawingLike): SeifertPicture {
  const n = d.x.length;
  const centres = dr.crossings.map((c) => c.p);
  const radius = centres.map((c, i) => {
    let near = Infinity;
    centres.forEach((o, j) => {
      if (j !== i) near = Math.min(near, Math.hypot(o[0] - c[0], o[1] - c[1]));
    });
    return Math.min(0.11, 0.4 * near);
  });
  const runs = new Map<number, Vec2[]>();
  const ends: Vec2[][] = d.x.map(() => [
    [0, 0],
    [0, 0],
    [0, 0],
    [0, 0],
  ]);
  const { head, tail } = edgeEnds(d);
  dr.strands.forEach((s, comp) => {
    const m = s.length;
    if (m < 2) return;
    const cum = [0];
    for (let i = 1; i <= m; i++) cum.push(cum[i - 1] + Math.hypot(s[i % m][0] - s[i - 1][0], s[i % m][1] - s[i - 1][1]));
    const L = cum[m];
    const arcAt = (idx: number) => {
      const i = Math.floor(idx);
      return cum[i % m] + (idx - i) * (cum[(i % m) + 1] - cum[i % m]);
    };
    const pointAt = (len: number): Vec2 => {
      const l = ((len % L) + L) % L;
      let lo = 0, hi = m;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (cum[mid] <= l) lo = mid;
        else hi = mid;
      }
      const a = s[lo % m], b = s[(lo + 1) % m];
      const f = (l - cum[lo]) / Math.max(cum[lo + 1] - cum[lo], 1e-12);
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    };
    const passes: { at: number; crossing: number; over: boolean }[] = [];
    dr.crossings.forEach((c, i) => {
      if (c.over[0] === comp) passes.push({ at: arcAt(c.over[1]), crossing: i, over: true });
      if (c.under[0] === comp) passes.push({ at: arcAt(c.under[1]), crossing: i, over: false });
    });
    passes.sort((a, b) => a.at - b.at);
    passes.forEach((ps, k) => {
      const nx = passes[(k + 1) % passes.length];
      const q = d.x[ps.crossing];
      const outPos = ps.over ? (d.sign[ps.crossing] === 1 ? 1 : 3) : 2;
      const e = q[outPos];
      const from = ps.at;
      let to = nx.at;
      if (to <= from) to += L;
      const len = to - from;
      const a = from + Math.min(radius[ps.crossing], 0.4 * len);
      const b = to - Math.min(radius[nx.crossing], 0.4 * len);
      const pts: Vec2[] = [pointAt(a)];
      for (let i = 0; i <= 2 * m; i++) {
        const l = cum[i % m] + Math.floor(i / m) * L;
        if (l > a && l < b) pts.push(s[i % m]);
      }
      pts.push(pointAt(b));
      runs.set(e, pts);
      const [tx, tp] = tail.get(e)!;
      const [hx, hp] = head.get(e)!;
      ends[tx][tp] = pts[0];
      ends[hx][hp] = pts[pts.length - 1];
    });
  });
  const rounded: Vec2[][] = [];
  const polygons: Vec2[][] = [];
  for (const c of S.circles) {
    const poly: Vec2[] = [];
    const round: Vec2[] = [];
    c.edges.forEach((e, k) => {
      const run = runs.get(e) ?? [];
      poly.push(...run);
      round.push(...run);
      const x = c.crossings[k];
      const a = run[run.length - 1];
      const b = (runs.get(c.edges[(k + 1) % c.edges.length]) ?? [a])[0];
      if (!a || !b || x >= n) return;
      const X = centres[x];
      const ctrl: Vec2 = [(a[0] + b[0]) / 4 + X[0] / 2, (a[1] + b[1]) / 4 + X[1] / 2];
      for (let j = 1; j < 8; j++) {
        const t = j / 8;
        round.push([(1 - t) * (1 - t) * a[0] + 2 * t * (1 - t) * ctrl[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * t * (1 - t) * ctrl[1] + t * t * b[1]]);
      }
    });
    polygons.push(poly);
    rounded.push(round);
  }
  return { runs, ends, centres, rounded, polygons };
}

export interface SurfaceDisc {
  circle: number;
  /** The boundary polygon in the plane, and the height of the disc. */
  polygon: Vec2[];
  z: number;
  /** The positive side of the surface faces up (the circle runs counterclockwise). */
  up: boolean;
}

export interface SurfaceBand {
  band: number;
  /** grid[i][j]: the point at step i along the band (from its first circle) and j across it. */
  grid: Vec3[][];
  /** The positive side is the one facing ∂u × ∂t (true) or the other (false). */
  positive: boolean;
}

export interface SeifertSurface {
  discs: SurfaceDisc[];
  bands: SurfaceBand[];
  /** The knot, as the boundary of the surface. */
  boundary: Vec3[];
}

export interface SurfaceOptions {
  /** Height between nested discs. */
  level?: number;
  /** Half the height swing of a band's half twist. */
  twist?: number;
  /** Steps along each band. */
  steps?: number;
}

/**
 * The surface in space: each circle's disc at a height set by its nesting depth, and at each crossing
 * a band whose cross-section turns through half a turn, so its two edges are the crossing's two
 * strands, the right one on top. A band to an inner circle starts by folding back over the enclosing
 * disc, climbing faster than it twists so that it never dips through that disc.
 */
export function seifertSurface(d: Diagram, S: Seifert, pic: SeifertPicture, opts: SurfaceOptions = {}): SeifertSurface {
  const level = opts.level ?? 0.32;
  const twist = Math.min(opts.twist ?? 0.06, 0.4 * level);
  const steps = opts.steps ?? 16;
  const discs: SurfaceDisc[] = S.circles.map((c, k) => ({ circle: k, polygon: pic.polygons[k], z: c.depth * level, up: c.ccw }));
  const lerp2 = (a: Vec2, b: Vec2, t: number): Vec2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  // The quadratic curve from a to c that passes through x at its midpoint.
  const bezier = (a: Vec2, x: Vec2, c: Vec2, u: number): Vec2 => {
    const k: Vec2 = [2 * x[0] - (a[0] + c[0]) / 2, 2 * x[1] - (a[1] + c[1]) / 2];
    const w0 = (1 - u) * (1 - u), w1 = 2 * u * (1 - u), w2 = u * u;
    return [w0 * a[0] + w1 * k[0] + w2 * c[0], w0 * a[1] + w1 * k[1] + w2 * c[1]];
  };
  const bandPoint = (k: number, u: number, t: number): Vec3 => {
    const b = S.bands[k];
    const E = pic.ends[b.crossing];
    const p = b.p;
    // Both edges pass through the crossing point X halfway along, so they cross at the same u and
    // the twist alone decides which is on top.
    const X = meet(E[p], E[(p + 2) % 4], E[(p + 1) % 4], E[(p + 3) % 4]) ?? pic.centres[b.crossing];
    const A = bezier(E[p], X, E[(p + 2) % 4], u);
    const B = bezier(E[(p + 1) % 4], X, E[(p + 3) % 4], u);
    const xy = lerp2(A, B, t);
    const z1 = discs[b.circles[0]].z, z2 = discs[b.circles[1]].z;
    const base = b.outer === 0 ? z1 + (z2 - z1) * Math.sin((Math.PI * u) / 2) : b.outer === 1 ? z2 + (z1 - z2) * Math.sin((Math.PI * (1 - u)) / 2) : z1 + (z2 - z1) * u;
    // Edge t = 0 is the strand through positions p and p + 2; it goes over when the twist is +1.
    const s = -b.sign;
    return [xy[0], xy[1], base + (1 - 2 * t) * s * twist * Math.sin(Math.PI * u)];
  };
  const bands: SurfaceBand[] = S.bands.map((b, k) => {
    const grid = Array.from({ length: steps + 1 }, (_, i) => Array.from({ length: 5 }, (_, j) => bandPoint(k, i / steps, j / 4)));
    // The knot runs along edge t = 0 in the direction of increasing u exactly when position p is where
    // that strand comes in; then ∂u × ∂t is the positive side.
    const pIn = b.p === 0 || (b.sign === 1 ? b.p === 3 : b.p === 1);
    return { band: k, grid, positive: pIn };
  });
  // The boundary: each edge at its circle's height, then through each crossing along a band edge.
  const boundary: Vec3[] = [];
  const { head } = edgeEnds(d);
  const succ = new Map<number, number>();
  d.x.forEach((q, i) => {
    succ.set(q[0], q[2]);
    const o = d.sign[i] === 1 ? 3 : 1;
    succ.set(q[o], q[(o + 2) % 4]);
  });
  const start = Math.min(...d.x.flat());
  let e = start;
  for (let guard = 0; guard <= 2 * d.x.length + 2; guard++) {
    const z = discs[S.circleOfEdge.get(e)!].z;
    for (const [x, y] of pic.runs.get(e) ?? []) boundary.push([x, y, z]);
    const [i, pIn] = head.get(e)!;
    const k = i; // band index = crossing index
    const b = S.bands[k];
    const t = (pIn - b.p + 4) % 2 === 0 ? 0 : 1;
    const forward = (pIn - b.p + 4) % 4 < 2;
    // Samples avoid u = 1/2, where the two edges meet over the crossing point.
    for (let j = 0; j < steps; j++) {
      const u = forward ? (j + 0.5) / steps : 1 - (j + 0.5) / steps;
      boundary.push(bandPoint(k, u, t));
    }
    e = succ.get(e)!;
    if (e === start) break;
  }
  return { discs, bands, boundary };
}

/** Where the lines a–b and c–d meet, or null if they are (nearly) parallel. */
function meet(a: Vec2, b: Vec2, c: Vec2, d: Vec2): Vec2 | null {
  const r: Vec2 = [b[0] - a[0], b[1] - a[1]];
  const s: Vec2 = [d[0] - c[0], d[1] - c[1]];
  const den = r[0] * s[1] - r[1] * s[0];
  if (Math.abs(den) < 1e-12) return null;
  const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den;
  return [a[0] + t * r[0], a[1] + t * r[1]];
}

/**
 * A loop of the basis drawn on the surface: across each band along a line at offset `v` (−0.5 to
 * 0.5 of its width), and on each disc just inside its circle, the short way round between bands.
 */
export function loopCurve(S: Seifert, pic: SeifertPicture, surf: SeifertSurface, loop: readonly SeifertLoopStep[], v = 0, lift = 0.012): Vec3[] {
  const out: Vec3[] = [];
  const steps = surf.bands[0]?.grid.length ?? 2;
  const t = 0.5 - v;
  const across = (k: number, u: number): Vec3 => {
    const g = surf.bands[k].grid;
    const fi = u * (steps - 1);
    const i = Math.min(Math.floor(fi), steps - 2);
    const f = fi - i;
    const fj = t * 4;
    const j = Math.min(Math.floor(fj), 3);
    const h = fj - j;
    const P = (a: Vec3, b: Vec3, w: number): Vec3 => [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w, a[2] + (b[2] - a[2]) * w];
    return P(P(g[i][j], g[i][j + 1], h), P(g[i + 1][j], g[i + 1][j + 1], h), f);
  };
  loop.forEach((st, k) => {
    const b = S.bands[st.band];
    const forward = st.from === b.circles[0];
    for (let j = 0; j <= steps - 1; j++) out.push(across(st.band, forward ? j / (steps - 1) : 1 - j / (steps - 1)));
    // Along the disc of st.to to the next band.
    const nx = loop[(k + 1) % loop.length];
    const disc = surf.discs[st.to];
    const poly = disc.polygon;
    const nearest = (p: Vec3) => {
      let best = 0, bd = Infinity;
      poly.forEach((q, i) => {
        const dd = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2;
        if (dd < bd) {
          bd = dd;
          best = i;
        }
      });
      return best;
    };
    const a = nearest(out[out.length - 1]);
    const nb = S.bands[nx.band];
    const entry = across(nx.band, nx.from === nb.circles[0] ? 0 : 1);
    const z = disc.z + (disc.up ? lift : -lift);
    const c = nearest(entry);
    const m = poly.length;
    const fwd = (c - a + m) % m;
    const dir = fwd <= m - fwd ? 1 : -1;
    const count = dir === 1 ? fwd : m - fwd;
    // Pull the path a little way into the disc, towards the polygon's centre of mass.
    const cx = poly.reduce((s, q) => s + q[0], 0) / m, cy = poly.reduce((s, q) => s + q[1], 0) / m;
    for (let j = 1; j < count; j++) {
      const q = poly[(a + dir * j + m) % m];
      const len = Math.hypot(cx - q[0], cy - q[1]) || 1;
      const inset = Math.min(0.03, 0.3 * len);
      out.push([q[0] + ((cx - q[0]) / len) * inset, q[1] + ((cy - q[1]) / len) * inset, z]);
    }
  });
  return out;
}
