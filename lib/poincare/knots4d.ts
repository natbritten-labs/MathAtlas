/**
 * Knots in four dimensions, knot diagrams, and the Whitney trick in the plane.
 *
 *  1. Knots as closed polygons in ℝ⁴: each vertex is (x, y, z, w). The classical knots (trefoil,
 *     figure eight, unknot) start with w = 0 everywhere, so they sit in ordinary space ℝ³.
 *  2. Diagrams: project to the xy-plane, find where the shadow crosses itself, and record which strand
 *     is over (larger z) and the sign of the crossing. From the diagram come Fox 3-colourings and the
 *     determinant, two invariants that can tell a trefoil from an unknot.
 *  3. A crossing change done in ℝ⁴: a short arc of the under strand is lifted into w > 0, moved up in z
 *     straight through the shadow of the over strand, and lowered back to w = 0. In ℝ³ the strands pass
 *     through each other; in ℝ⁴ they never touch (`minStrandDistance` stays positive).
 *  4. The Whitney trick in a cross-section: a sheet A (the line y = 0) and a sheet B (a curve with a
 *     dip) meet in two points of opposite sign; pushing B across the disc between them removes both.
 *     If another part of A pierces the disc, B snags on it and two new intersections appear.
 */

export type P4 = [number, number, number, number];
export type KnotName = 'trefoil' | 'figureEight' | 'unknot';

const TAU = 2 * Math.PI;

/** A closed polygon of n vertices (the last joins back to the first), with w = 0. */
export function knotPolygon(name: KnotName, n = 200): P4[] {
  const pts: P4[] = [];
  const count = Math.max(8, Math.floor(n));
  for (let i = 0; i < count; i++) {
    const t = (TAU * i) / count;
    if (name === 'trefoil') {
      pts.push([Math.sin(t) + 2 * Math.sin(2 * t), Math.cos(t) - 2 * Math.cos(2 * t), -Math.sin(3 * t), 0]);
    } else if (name === 'figureEight') {
      const r = 2 + Math.cos(2 * t);
      pts.push([r * Math.cos(3 * t), r * Math.sin(3 * t), Math.sin(4 * t), 0]);
    } else {
      pts.push([2.4 * Math.cos(t), 2.4 * Math.sin(t), 0, 0]);
    }
  }
  return pts;
}

// ---------------------------------------------------------------------------------------------------
// Diagrams

export interface Crossing {
  /** Where along the knot the over strand passes: segment index plus fraction, in [0, n). */
  over: number;
  /** Where along the knot the under strand passes. */
  under: number;
  /** The crossing point of the shadow. */
  x: number;
  y: number;
  zOver: number;
  zUnder: number;
  /** +1 or −1 (right-handed crossings are +1). */
  sign: 1 | -1;
}

/**
 * The crossings of the knot's shadow on the xy-plane. Adjacent segments are skipped; a crossing where
 * the two heights agree to within 1e-9 (the knot itself passes through) is reported with sign from the
 * directions and over taken as the first strand, but the polygons used here never do that.
 */
export function crossings(points: readonly P4[]): Crossing[] {
  const n = points.length;
  const out: Crossing[] = [];
  for (let i = 0; i < n; i++) {
    const a = points[i];
    const b = points[(i + 1) % n];
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const c = points[j];
      const d = points[(j + 1) % n];
      const rx = b[0] - a[0];
      const ry = b[1] - a[1];
      const sx = d[0] - c[0];
      const sy = d[1] - c[1];
      const denom = rx * sy - ry * sx;
      if (Math.abs(denom) < 1e-14) continue;
      const qx = c[0] - a[0];
      const qy = c[1] - a[1];
      const s = (qx * sy - qy * sx) / denom;
      const t = (qx * ry - qy * rx) / denom;
      if (s < 0 || s >= 1 || t < 0 || t >= 1) continue;
      const zi = a[2] + s * (b[2] - a[2]);
      const zj = c[2] + t * (d[2] - c[2]);
      const iOver = zi >= zj;
      const [ox, oy, ux, uy] = iOver ? [rx, ry, sx, sy] : [sx, sy, rx, ry];
      out.push({
        over: iOver ? i + s : j + t,
        under: iOver ? j + t : i + s,
        x: a[0] + s * rx,
        y: a[1] + s * ry,
        zOver: Math.max(zi, zj),
        zUnder: Math.min(zi, zj),
        sign: ox * uy - oy * ux > 0 ? 1 : -1,
      });
    }
  }
  return out.sort((p, q) => p.under - q.under);
}

/** The writhe of a diagram: the sum of the crossing signs. */
export function writhe(cs: readonly Crossing[]): number {
  return cs.reduce((s, c) => s + c.sign, 0);
}

/**
 * The colouring matrix: one row per crossing, one column per arc (the pieces of the diagram between
 * consecutive under-passes); row k says 2·(over arc) − (arc in) − (arc out) = 0.
 */
export function colouringMatrix(cs: readonly Crossing[]): number[][] {
  const n = cs.length;
  if (n === 0) return [];
  const unders = cs.map((c) => c.under).sort((p, q) => p - q);
  // Arc j runs from under-pass j to under-pass j + 1 (cyclically).
  const arcOf = (s: number) => {
    let j = n - 1;
    for (let k = 0; k < n; k++) if (unders[k] < s) j = k;
    return j;
  };
  return cs.map((c) => {
    const row = new Array<number>(n).fill(0);
    const k = unders.indexOf(c.under);
    const into = (k - 1 + n) % n;
    const outOf = k;
    row[arcOf(c.over)] += 2;
    row[into] -= 1;
    row[outOf] -= 1;
    return row;
  });
}

/** The rank of an integer matrix modulo a prime p. */
export function rankModP(matrix: readonly number[][], p: number): number {
  const m = matrix.map((row) => row.map((v) => ((v % p) + p) % p));
  const rows = m.length;
  const cols = rows ? m[0].length : 0;
  const inv = (a: number) => {
    for (let x = 1; x < p; x++) if ((a * x) % p === 1) return x;
    return 0;
  };
  let rank = 0;
  for (let col = 0; col < cols && rank < rows; col++) {
    let pivot = -1;
    for (let r = rank; r < rows; r++) if (m[r][col] !== 0) pivot = r;
    if (pivot < 0) continue;
    [m[rank], m[pivot]] = [m[pivot], m[rank]];
    const f = inv(m[rank][col]);
    m[rank] = m[rank].map((v) => (v * f) % p);
    for (let r = 0; r < rows; r++) {
      if (r === rank || m[r][col] === 0) continue;
      const g = m[r][col];
      m[r] = m[r].map((v, c) => (((v - g * m[rank][c]) % p) + p) % p);
    }
    rank++;
  }
  return rank;
}

/**
 * The number of Fox 3-colourings of the diagram: ways to colour every arc with one of three colours so
 * that at each crossing the three arcs are all the same or all different. Always a power of 3; 3 for any
 * diagram of the unknot (the colourings using one colour), 9 for the trefoil.
 */
export function foxColourings(cs: readonly Crossing[], p = 3): number {
  const n = cs.length;
  if (n === 0) return p;
  return Math.pow(p, n - rankModP(colouringMatrix(cs), p));
}

/** The determinant of an integer square matrix (Bareiss, exact for the small entries used here). */
export function integerDeterminant(matrix: readonly number[][]): number {
  const n = matrix.length;
  if (n === 0) return 1;
  const m = matrix.map((r) => r.slice());
  let sign = 1;
  let prev = 1;
  for (let k = 0; k < n - 1; k++) {
    if (m[k][k] === 0) {
      let swap = -1;
      for (let r = k + 1; r < n; r++) if (m[r][k] !== 0) swap = r;
      if (swap < 0) return 0;
      [m[k], m[swap]] = [m[swap], m[k]];
      sign = -sign;
    }
    for (let i = k + 1; i < n; i++)
      for (let j = k + 1; j < n; j++) m[i][j] = Math.round((m[i][j] * m[k][k] - m[i][k] * m[k][j]) / prev);
    prev = m[k][k];
  }
  return sign * m[n - 1][n - 1];
}

/**
 * The determinant of the knot: |det| of the colouring matrix with one row and one column deleted.
 * 1 for the unknot, 3 for the trefoil, 5 for the figure eight. A knot has non-trivial 3-colourings
 * exactly when 3 divides its determinant.
 */
export function knotDeterminant(cs: readonly Crossing[]): number {
  const m = colouringMatrix(cs);
  if (m.length <= 1) return 1;
  const minor = m.slice(1).map((row) => row.slice(1));
  return Math.abs(integerDeterminant(minor));
}

// ---------------------------------------------------------------------------------------------------
// Distances

/** Closest distance between segments [p0, p1] and [q0, q1] in any dimension. */
export function segmentDistance(p0: readonly number[], p1: readonly number[], q0: readonly number[], q1: readonly number[]): number {
  const k = p0.length;
  const u: number[] = [];
  const v: number[] = [];
  const r: number[] = [];
  for (let i = 0; i < k; i++) {
    u.push(p1[i] - p0[i]);
    v.push(q1[i] - q0[i]);
    r.push(p0[i] - q0[i]);
  }
  const dot = (x: number[], y: number[]) => x.reduce((s, xi, i) => s + xi * y[i], 0);
  const a = dot(u, u);
  const e = dot(v, v);
  const f = dot(v, r);
  let s: number;
  let t: number;
  if (a < 1e-18 && e < 1e-18) {
    s = 0;
    t = 0;
  } else if (a < 1e-18) {
    s = 0;
    t = Math.max(0, Math.min(1, f / e));
  } else {
    const c = dot(u, r);
    if (e < 1e-18) {
      t = 0;
      s = Math.max(0, Math.min(1, -c / a));
    } else {
      const b = dot(u, v);
      const denom = a * e - b * b;
      s = denom > 1e-18 ? Math.max(0, Math.min(1, (b * f - c * e) / denom)) : 0;
      t = (b * s + f) / e;
      if (t < 0) {
        t = 0;
        s = Math.max(0, Math.min(1, -c / a));
      } else if (t > 1) {
        t = 1;
        s = Math.max(0, Math.min(1, (b - c) / a));
      }
    }
  }
  let d2 = 0;
  for (let i = 0; i < k; i++) {
    const x = r[i] + s * u[i] - t * v[i];
    d2 += x * x;
  }
  return Math.sqrt(d2);
}

/**
 * The closest approach of two separate strands of the knot: the least distance between segments that
 * are at least `gap` segments apart along the knot (default a tenth of the way round), measured in ℝ⁴
 * (`dims` 4) or in the ℝ³ shadow that forgets w (`dims` 3). If `only` is given, only pairs with at least
 * one segment in it are checked.
 */
export function minStrandDistance(points: readonly P4[], dims: 3 | 4 = 4, gap?: number, only?: readonly number[]): number {
  const n = points.length;
  const g = gap ?? Math.max(2, Math.round(n / 10));
  const P = points.map((p) => (dims === 4 ? p : p.slice(0, 3)));
  let best = Infinity;
  const check = (i: number, j: number) => {
    const sep = Math.min(Math.abs(i - j), n - Math.abs(i - j));
    if (sep < g) return;
    const d = segmentDistance(P[i], P[(i + 1) % n], P[j], P[(j + 1) % n]);
    if (d < best) best = d;
  };
  if (only) {
    const set = new Set(only);
    for (const i of only) for (let j = 0; j < n; j++) if (!set.has(j) || j > i) check(i, j);
  } else {
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) check(i, j);
  }
  return best;
}

// ---------------------------------------------------------------------------------------------------
// A crossing change through the fourth dimension

export interface CrossingChangeOptions {
  /** How far into w > 0 the arc is lifted. */
  lift?: number;
  /** Half-width of the moving arc, in vertices. */
  halfWidth?: number;
}

/** The moving arc of a crossing change: the vertex indices and a bump profile in [0, 1] for each. */
export function movingArc(n: number, crossing: Crossing, halfWidth?: number): { indices: number[]; bump: number[] } {
  const hw = Math.max(3, Math.round(halfWidth ?? n / 16));
  const centre = crossing.under;
  const plateau = 0.5 * hw;
  const indices: number[] = [];
  const bump: number[] = [];
  const base = Math.floor(centre);
  for (let k = -hw - 1; k <= hw + 1; k++) {
    const i = (((base + k) % n) + n) % n;
    let d = Math.abs(base + k - centre);
    if (d > n / 2) d = n - d;
    let b: number;
    if (d <= plateau) b = 1;
    else if (d >= hw) b = 0;
    else b = 0.5 * (1 + Math.cos((Math.PI * (d - plateau)) / (hw - plateau)));
    if (b > 0) {
      indices.push(i);
      bump.push(b);
    }
  }
  return { indices, bump };
}

const smooth = (x: number) => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
};

/** The phase of a crossing change at time τ ∈ [0, 1]: lifting, passing through, lowering. */
export function crossingChangePhase(tau: number): 'lift' | 'pass' | 'lower' | 'done' {
  if (tau >= 1) return 'done';
  if (tau < 1 / 3) return 'lift';
  if (tau < 2 / 3) return 'pass';
  return 'lower';
}

/**
 * The knot at time τ ∈ [0, 1] of a crossing change at `crossing`: for τ in [0, ⅓] the under strand's
 * arc rises to w = lift, for [⅓, ⅔] it moves up in z until it lies as far above the over strand as it was
 * below, for [⅔, 1] it comes back down to w = 0. Outside the arc nothing moves.
 */
export function crossingChange(points: readonly P4[], crossing: Crossing, tau: number, options: CrossingChangeOptions = {}): P4[] {
  const lift = options.lift ?? 1.5;
  const { indices, bump } = movingArc(points.length, crossing, options.halfWidth);
  const out = points.map((p) => p.slice() as P4);
  const t = Math.max(0, Math.min(1, Number.isFinite(tau) ? tau : 0));
  const up = smooth(3 * t) - smooth(3 * t - 2);
  const across = smooth(3 * t - 1);
  const shift = 2 * (crossing.zOver - crossing.zUnder);
  indices.forEach((i, k) => {
    out[i][2] += across * shift * bump[k];
    out[i][3] += up * lift * bump[k];
  });
  return out;
}

export interface HomotopyTrace {
  tau: number[];
  /** Closest approach of separate strands in ℝ⁴ at each τ. */
  d4: number[];
  /** The same in the ℝ³ shadow. */
  d3: number[];
}

/**
 * Closest approaches of separate strands, in ℝ⁴ and in the ℝ³ shadow, sampled at `samples` + 1 times
 * through a crossing change. Only pairs involving the moving arc can change, so the rest is measured once.
 */
export function crossingChangeTrace(points: readonly P4[], crossing: Crossing, samples = 90, options: CrossingChangeOptions = {}): HomotopyTrace {
  const n = points.length;
  const { indices } = movingArc(n, crossing, options.halfWidth);
  const segs = new Set<number>();
  for (const i of indices) {
    segs.add(i);
    segs.add((i - 1 + n) % n);
  }
  const moving = Array.from(segs);
  const fixed: P4[] = points.slice();
  // Pairs not touching the moving arc never change.
  const still4 = staticMin(fixed, 4, segs);
  const still3 = staticMin(fixed, 3, segs);
  const tau: number[] = [];
  const d4: number[] = [];
  const d3: number[] = [];
  const count = Math.max(1, Math.floor(samples));
  for (let s = 0; s <= count; s++) {
    const t = s / count;
    const knot = crossingChange(points, crossing, t, options);
    tau.push(t);
    d4.push(Math.min(still4, minStrandDistance(knot, 4, undefined, moving)));
    d3.push(Math.min(still3, minStrandDistance(knot, 3, undefined, moving)));
  }
  return { tau, d4, d3 };
}

function staticMin(points: readonly P4[], dims: 3 | 4, exclude: Set<number>): number {
  const n = points.length;
  const g = Math.max(2, Math.round(n / 10));
  const P = points.map((p) => (dims === 4 ? p : p.slice(0, 3)));
  let best = Infinity;
  for (let i = 0; i < n; i++) {
    if (exclude.has(i)) continue;
    for (let j = i + g; j < n; j++) {
      if (exclude.has(j) || n - (j - i) < g) continue;
      const d = segmentDistance(P[i], P[(i + 1) % n], P[j], P[(j + 1) % n]);
      if (d < best) best = d;
    }
  }
  return best;
}

/**
 * Straightening: the knot at σ ∈ [0, 1] of the straight-line path from `points` (a knot with w = 0) to a
 * round circle of radius `radius` in the plane z = 0, vertex i going to angle −2πi/n. In ℝ³ that path
 * makes strands pass through each other; here every vertex also rises in w by
 * lift · sin(πσ) · cos(2πi/n + 2), so strands that meet in the shadow are apart in w, and at σ = 1 the
 * circle is back in ℝ³ (w = 0). `straighteningTrace` checks the strands never touch.
 */
export function straighten(points: readonly P4[], sigma: number, lift = 1.5, radius = 2.4): P4[] {
  const n = points.length;
  const raw = Math.max(0, Math.min(1, Number.isFinite(sigma) ? sigma : 0));
  const s = smooth(raw);
  const rise = lift * Math.sin(Math.PI * raw);
  return points.map((p, i) => {
    const a = (-TAU * i) / n;
    return [
      p[0] + s * (radius * Math.cos(a) - p[0]),
      p[1] + s * (radius * Math.sin(a) - p[1]),
      p[2] * (1 - s),
      p[3] * (1 - s) + rise * Math.cos((TAU * i) / n + 2),
    ];
  });
}

/** Closest approaches of separate strands in ℝ⁴ and in the ℝ³ shadow, through a straightening. */
export function straighteningTrace(points: readonly P4[], samples = 48, lift = 1.5): HomotopyTrace {
  const tau: number[] = [];
  const d4: number[] = [];
  const d3: number[] = [];
  const count = Math.max(1, Math.floor(samples));
  for (let s = 0; s <= count; s++) {
    const knot = straighten(points, s / count, lift);
    tau.push(s / count);
    d4.push(minStrandDistance(knot, 4));
    d3.push(minStrandDistance(knot, 3));
  }
  return { tau, d4, d3 };
}

// ---------------------------------------------------------------------------------------------------
// The Whitney trick, in a cross-section

export interface WhitneySetup {
  /** Centre and depth of B's dip below A (y = 0). B is at height `level` far from the dip. */
  x0: number;
  depth: number;
  width: number;
  level: number;
  /** Where another part of A pierces the disc, or null. */
  peg: { x: number; y: number } | null;
}

/** How much clearance B keeps from the peg when it snags (world units). */
export const PEG_CLEARANCE = 0.18;

const dip = (x: number, x0: number, width: number) => {
  const u = (x - x0) / Math.max(1e-6, width);
  return Math.exp(-u * u);
};

/** B's height at x when the push has gone a fraction τ ∈ [0, 1] of the way across the disc. */
export function whitneyHeight(setup: WhitneySetup, x: number, tau: number): number {
  const t = smooth(Number.isFinite(tau) ? tau : 0);
  const { x0, depth, width, level } = setup;
  // Before: level − depth·dip. After: the dip only comes down to half the level, clear of A.
  const finalDepth = level / 2;
  const d = depth + t * (finalDepth - depth);
  const y = level - d * dip(x, x0, width);
  const peg = setup.peg;
  if (!peg) return y;
  // B starts below the peg; if the push would carry it past, it snags and hangs round below it.
  const yBefore = level - depth * dip(peg.x, x0, width);
  if (yBefore >= peg.y - PEG_CLEARANCE) return y;
  const finger = peg.y - PEG_CLEARANCE + 6 * (x - peg.x) * (x - peg.x);
  return Math.min(y, finger);
}

/** B as a polyline over [xMin, xMax]. */
export function whitneyCurve(setup: WhitneySetup, tau: number, xMin: number, xMax: number, samples = 600): [number, number][] {
  const n = Math.max(2, Math.floor(samples));
  const out: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const x = xMin + ((xMax - xMin) * i) / n;
    out.push([x, whitneyHeight(setup, x, tau)]);
  }
  return out;
}

export interface PlanarIntersection {
  x: number;
  /** +1 where B crosses A going up (both oriented left to right), −1 going down. */
  sign: 1 | -1;
}

/** Where the polyline crosses the line y = 0, with signs. A point exactly on the line counts once. */
export function intersectionsWithAxis(curve: readonly [number, number][]): PlanarIntersection[] {
  const out: PlanarIntersection[] = [];
  for (let i = 0; i + 1 < curve.length; i++) {
    const [x1, y1] = curve[i];
    const [x2, y2] = curve[i + 1];
    if (y1 > 0 === y2 > 0) continue;
    if (y1 === y2) continue;
    const s = y1 / (y1 - y2);
    out.push({ x: x1 + s * (x2 - x1), sign: y2 > y1 ? 1 : -1 });
  }
  return out;
}

/** The algebraic (sum of signs) and geometric (number of points) intersection numbers. */
export function intersectionNumbers(points: readonly PlanarIntersection[]): { algebraic: number; geometric: number } {
  return { algebraic: points.reduce((s, p) => s + p.sign, 0), geometric: points.length };
}
