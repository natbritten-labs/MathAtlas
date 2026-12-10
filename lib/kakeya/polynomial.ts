/**
 * The polynomial method over the reals, on small examples that can be computed exactly.
 *
 * 1. A curve through any finite set of points: with integer points, the lowest-degree nonzero
 *    polynomial vanishing on them is found by exact elimination over ℚ (BigInt arithmetic). A
 *    polynomial of degree d in two variables has C(d + 2, 2) coefficients, so with fewer points than
 *    that a nonzero solution must exist. Its zero set is traced by marching squares.
 * 2. The vanishing lemma: restricted to a line, a polynomial of degree d becomes a polynomial of
 *    degree ≤ d in the line's parameter, so it either vanishes on the whole line or has at most d
 *    zeros there. This is the step at the heart of Dvir's proof.
 * 3. Joints: points where three lines with non-coplanar directions meet, counted exactly for
 *    families of lines in ℝ³ with integer data. Guth and Katz showed N lines have O(N^{3/2}) joints.
 */

// ---------------------------------------------------------------------------------------------
// Exact integer linear algebra.

const ZERO = BigInt(0);
const ONE = BigInt(1);

const babs = (x: bigint): bigint => (x < ZERO ? -x : x);

function bgcd(a: bigint, b: bigint): bigint {
  let x = babs(a);
  let y = babs(b);
  while (y) [x, y] = [y, x % y];
  return x;
}

/**
 * A nonzero integer vector in the null space of an integer matrix, or null if the matrix has full
 * column rank. Fraction-free elimination to reduced echelon form; every row is divided by the gcd
 * of its entries so the numbers stay small. The result is primitive (gcd 1) with its first nonzero
 * entry positive.
 */
export function integerNullVector(matrix: readonly (readonly bigint[])[], cols: number): bigint[] | null {
  const A = matrix.map((r) => r.slice());
  const pivots: number[] = [];
  let row = 0;
  const normalise = (r: bigint[]) => {
    let g = ZERO;
    for (const v of r) g = bgcd(g, v);
    if (g > ONE) for (let k = 0; k < r.length; k++) r[k] /= g;
  };
  for (let c = 0; c < cols && row < A.length; c++) {
    let p = row;
    while (p < A.length && A[p][c] === ZERO) p++;
    if (p === A.length) continue;
    [A[row], A[p]] = [A[p], A[row]];
    for (let r = 0; r < A.length; r++) {
      if (r === row || A[r][c] === ZERO) continue;
      const a = A[row][c];
      const b = A[r][c];
      for (let k = 0; k < cols; k++) A[r][k] = A[r][k] * a - A[row][k] * b;
      normalise(A[r]);
    }
    normalise(A[row]);
    pivots.push(c);
    row++;
  }
  if (pivots.length === cols) return null;
  const free = [...Array(cols).keys()].filter((c) => !pivots.includes(c));
  // Take the last free column, so the solution uses as few high-degree monomials as possible.
  const f = free[free.length - 1];
  // Pivot row r: A[r][c_r]·x_{c_r} + A[r][f]·x_f = 0 (other free variables set to 0).
  let L = ONE;
  pivots.forEach((c, r) => {
    const p = babs(A[r][c]);
    L = (L / bgcd(L, p)) * p;
  });
  const v = new Array<bigint>(cols).fill(ZERO);
  v[f] = L;
  pivots.forEach((c, r) => (v[c] = (-A[r][f] * L) / A[r][c]));
  let g = ZERO;
  for (const x of v) g = bgcd(g, x);
  if (g > ONE) for (let k = 0; k < cols; k++) v[k] /= g;
  const first = v.find((x) => x !== ZERO) ?? ONE;
  if (first < ZERO) for (let k = 0; k < cols; k++) v[k] = -v[k];
  return v;
}

// ---------------------------------------------------------------------------------------------
// Curves through points.

export type Pt = readonly [number, number];

/** A polynomial in x, y with integer coefficients: terms c·xⁱyʲ. */
export interface IntPoly {
  degree: number;
  terms: { i: number; j: number; c: bigint }[];
}

/** Monomials of total degree ≤ d, highest degree first within the list order used throughout. */
function monomialsUpTo(d: number): [number, number][] {
  const out: [number, number][] = [];
  for (let t = 0; t <= d; t++) for (let i = t; i >= 0; i--) out.push([i, t - i]);
  return out;
}

/** C(d + 2, 2), the number of coefficients of a polynomial of degree ≤ d in two variables. */
export const coefficientCount = (d: number): number => ((d + 1) * (d + 2)) / 2;

/** The smallest d with C(d + 2, 2) > k: the degree the counting argument guarantees for k points. */
export function guaranteedDegree(k: number): number {
  let d = 0;
  while (coefficientCount(d) <= k) d++;
  return d;
}

const bpow = (b: bigint, e: number): bigint => {
  let r = ONE;
  for (let i = 0; i < e; i++) r *= b;
  return r;
};

/**
 * The lowest-degree nonzero polynomial with integer coefficients vanishing at every point (points
 * must have integer coordinates). Degrees are tried in turn up to `maxDegree`; returns null only if
 * none works (impossible once C(maxDegree + 2, 2) exceeds the number of distinct points).
 */
export function curveThrough(points: readonly Pt[], maxDegree = 8): IntPoly | null {
  const pts = dedupe(points);
  for (let d = 0; d <= maxDegree; d++) {
    const mons = monomialsUpTo(d);
    const rows = pts.map(([x, y]) => mons.map(([i, j]) => bpow(BigInt(x), i) * bpow(BigInt(y), j)));
    const v = integerNullVector(rows, mons.length);
    if (!v) continue;
    const terms = mons.map(([i, j], k) => ({ i, j, c: v[k] })).filter((t) => t.c !== ZERO);
    const degree = Math.max(...terms.map((t) => t.i + t.j));
    return { degree, terms };
  }
  return null;
}

function dedupe(points: readonly Pt[]): Pt[] {
  const seen = new Set<string>();
  const out: Pt[] = [];
  for (const p of points) {
    const k = `${p[0]},${p[1]}`;
    if (!seen.has(k)) {
      seen.add(k);
      out.push(p);
    }
  }
  return out;
}

/** Exact value at an integer point. */
export function evalExact(P: IntPoly, x: number, y: number): bigint {
  let s = ZERO;
  for (const { i, j, c } of P.terms) s += c * bpow(BigInt(x), i) * bpow(BigInt(y), j);
  return s;
}

/** Floating-point value, for drawing. Coefficients are scaled by the largest so nothing overflows. */
export function evaluator(P: IntPoly): (x: number, y: number) => number {
  let big = ZERO;
  for (const t of P.terms) if (babs(t.c) > big) big = babs(t.c);
  const scale = big > ZERO ? Number(big) : 1;
  const terms = P.terms.map((t) => ({ i: t.i, j: t.j, c: Number(t.c) / scale }));
  return (x, y) => {
    let s = 0;
    for (const { i, j, c } of terms) s += c * x ** i * y ** j;
    return s;
  };
}

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (k: number) =>
  String(k)
    .split('')
    .map((c) => SUP[Number(c)])
    .join('');

/** "3x² − 2xy + 5", highest degree first. Long coefficients are kept exact. */
export function formatIntPoly(P: IntPoly | null): string {
  if (!P || !P.terms.length) return '0';
  const sorted = P.terms.slice().sort((a, b) => b.i + b.j - (a.i + a.j) || b.i - a.i);
  return sorted
    .map(({ i, j, c }, k) => {
      const mono = `${i ? `x${i > 1 ? sup(i) : ''}` : ''}${j ? `y${j > 1 ? sup(j) : ''}` : ''}`;
      const a = babs(c);
      const body = mono ? `${a === ONE ? '' : a.toString()}${mono}` : a.toString();
      if (k === 0) return c < ZERO ? `−${body}` : body;
      return c < ZERO ? ` − ${body}` : ` + ${body}`;
    })
    .join('');
}

/**
 * Marching squares: line segments approximating {f = 0} over the box, sampled on an n × n grid of
 * cells. Exact zeros at grid corners are nudged so that a curve through a corner is still drawn.
 */
export function zeroSet(
  f: (x: number, y: number) => number,
  [x0, x1]: [number, number],
  [y0, y1]: [number, number],
  n = 120
): [Pt, Pt][] {
  const N = Math.max(4, Math.min(400, Math.floor(n)));
  const hx = (x1 - x0) / N;
  const hy = (y1 - y0) / N;
  const v: number[] = [];
  for (let j = 0; j <= N; j++)
    for (let i = 0; i <= N; i++) {
      const val = f(x0 + i * hx, y0 + j * hy);
      v.push(val === 0 ? 1e-300 : Number.isFinite(val) ? val : 0);
    }
  const at = (i: number, j: number) => v[j * (N + 1) + i];
  const segs: [Pt, Pt][] = [];
  const lerp = (xa: number, ya: number, fa: number, xb: number, yb: number, fb: number): Pt => {
    const t = fa / (fa - fb);
    return [xa + t * (xb - xa), ya + t * (yb - ya)];
  };
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const xa = x0 + i * hx;
      const ya = y0 + j * hy;
      const c = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      const p: Pt[] = [
        [xa, ya],
        [xa + hx, ya],
        [xa + hx, ya + hy],
        [xa, ya + hy],
      ];
      const cross: Pt[] = [];
      for (let e = 0; e < 4; e++) {
        const a = c[e];
        const b = c[(e + 1) % 4];
        if ((a < 0) !== (b < 0)) cross.push(lerp(p[e][0], p[e][1], a, p[(e + 1) % 4][0], p[(e + 1) % 4][1], b));
      }
      if (cross.length === 2) segs.push([cross[0], cross[1]]);
      else if (cross.length === 4) {
        // Saddle: decide by the centre value.
        const centre = f(xa + hx / 2, ya + hy / 2);
        if ((centre < 0) === (c[0] < 0)) {
          segs.push([cross[0], cross[3]]);
          segs.push([cross[1], cross[2]]);
        } else {
          segs.push([cross[0], cross[1]]);
          segs.push([cross[2], cross[3]]);
        }
      }
    }
  return segs;
}

/**
 * P restricted to the line A + t(B − A), as exact coefficients of 1, t, t², … (A, B integer
 * points). The degree of the result is at most deg P.
 */
export function restrictToLine(P: IntPoly, A: Pt, B: Pt): bigint[] {
  const ax = BigInt(A[0]);
  const ay = BigInt(A[1]);
  const vx = BigInt(B[0] - A[0]);
  const vy = BigInt(B[1] - A[1]);
  const out = new Array<bigint>(P.degree + 1).fill(ZERO);
  const binom = (n: number, k: number): bigint => {
    let r = ONE;
    for (let m = 1; m <= k; m++) r = (r * BigInt(n - k + m)) / BigInt(m);
    return r;
  };
  for (const { i, j, c } of P.terms) {
    // (ax + t·vx)^i (ay + t·vy)^j
    for (let a = 0; a <= i; a++)
      for (let b = 0; b <= j; b++) {
        const coef = c * binom(i, a) * bpow(vx, a) * bpow(ax, i - a) * binom(j, b) * bpow(vy, b) * bpow(ay, j - b);
        out[a + b] += coef;
      }
  }
  return out;
}

/** Degree of a coefficient list (−1 for the zero polynomial). */
export function polyDegree(coeffs: readonly bigint[]): number {
  for (let k = coeffs.length - 1; k >= 0; k--) if (coeffs[k] !== ZERO) return k;
  return -1;
}

/**
 * Real zeros of a univariate integer polynomial in [t0, t1]: exact zeros at the given rational
 * candidates `known` (checked exactly), plus sign changes found by dense sampling and bisection.
 * Zeros where the polynomial touches 0 without changing sign are found only if they are among the
 * known candidates, so the count is a lower bound for the number of zeros in the interval, and the
 * degree is always an upper bound.
 */
export function realZeros(coeffs: readonly bigint[], t0: number, t1: number, known: readonly number[] = [], samples = 2000): number[] {
  const deg = polyDegree(coeffs);
  if (deg <= 0) return [];
  let big = ZERO;
  for (const c of coeffs) if (babs(c) > big) big = babs(c);
  const fc = coeffs.map((c) => Number(c) / Number(big));
  const f = (t: number) => {
    let s = 0;
    for (let k = fc.length - 1; k >= 0; k--) s = s * t + fc[k];
    return s;
  };
  const zeros: number[] = [];
  const near = (t: number) => zeros.some((z) => Math.abs(z - t) < 1e-6 * Math.max(1, Math.abs(t1 - t0)));
  for (const t of known) if (t >= t0 - 1e-12 && t <= t1 + 1e-12 && Math.abs(f(t)) < 1e-9 && !near(t)) zeros.push(t);
  let ta = t0;
  let fa = f(ta);
  if (fa === 0 && !near(ta)) zeros.push(ta);
  for (let s = 1; s <= samples; s++) {
    const tb = t0 + ((t1 - t0) * s) / samples;
    const fb = f(tb);
    if (fb === 0 && !near(tb)) zeros.push(tb);
    if (fa !== 0 && fb !== 0 && fa < 0 !== fb < 0) {
      let lo = ta;
      let hi = tb;
      let flo = fa;
      for (let it = 0; it < 60; it++) {
        const mid = (lo + hi) / 2;
        const fm = f(mid);
        if (fm === 0) {
          lo = hi = mid;
          break;
        }
        if (fm < 0 === flo < 0) {
          lo = mid;
          flo = fm;
        } else hi = mid;
      }
      const z = (lo + hi) / 2;
      if (!near(z)) zeros.push(z);
    }
    ta = tb;
    fa = fb;
  }
  return zeros.sort((a, b) => a - b);
}

/** Points of the list that lie on the line through A and B (exact integer test). */
export function pointsOnLine(points: readonly Pt[], A: Pt, B: Pt): Pt[] {
  const vx = B[0] - A[0];
  const vy = B[1] - A[1];
  return points.filter(([x, y]) => (x - A[0]) * vy - (y - A[1]) * vx === 0);
}

// ---------------------------------------------------------------------------------------------
// Joints in ℝ³.

export type V3 = readonly [number, number, number];

/** A line p + s·u with integer p and integer direction u ≠ 0. */
export interface Line3 {
  p: V3;
  u: V3;
}

const cross3 = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot3 = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub3 = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

const gcdN = (a: number, b: number): number => {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) [x, y] = [y, x % y];
  return x;
};

/** The primitive direction of u with a fixed sign, so parallel lines share it. */
function primitive(u: V3): V3 {
  const g = gcdN(gcdN(u[0], u[1]), u[2]) || 1;
  let v: V3 = [u[0] / g, u[1] / g, u[2] / g];
  const first = v.find((c) => c !== 0) ?? 1;
  if (first < 0) v = [-v[0], -v[1], -v[2]];
  return v;
}

/** A key identifying the line itself (not its parametrisation). */
function lineKey({ p, u }: Line3): string {
  const v = primitive(u);
  // p × v is the same for every point p on the line.
  const m = cross3(p, v);
  return `${v.join(',')}|${m.join(',')}`;
}

/** Remove repeated lines. */
export function distinctLines(lines: readonly Line3[]): Line3[] {
  const seen = new Set<string>();
  return lines.filter((l) => {
    const k = lineKey(l);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** A rational point (x, y, z)/den as a canonical key. */
function pointKey(num: V3, den: number): string {
  let d = den;
  let n = num;
  if (d < 0) {
    d = -d;
    n = [-n[0], -n[1], -n[2]];
  }
  const g = gcdN(gcdN(gcdN(n[0], n[1]), n[2]), d) || 1;
  return `${n[0] / g},${n[1] / g},${n[2] / g}/${d / g}`;
}

export interface JointsResult {
  lines: number;
  /** Points where at least two of the lines meet. */
  intersections: number;
  /** Points where three lines with non-coplanar directions meet. */
  joints: number;
  /** The joints as floating-point positions, for drawing. */
  jointPoints: V3[];
  /** The other intersection points (two or more lines, but coplanar directions). */
  flatPoints: V3[];
}

/**
 * Count the joints of a family of lines exactly. Two lines p + su and q + tv meet when u × v ≠ 0
 * and (q − p)·(u × v) = 0, at s = ((q − p) × v)·(u × v) / |u × v|², a rational number, so the
 * meeting point is computed exactly as an integer vector over a common denominator. A point is a
 * joint when the directions of the lines through it span ℝ³. Integer inputs must be small enough
 * that products stay below 2⁵³ (coordinates up to a few hundred are fine).
 */
export function countJoints(input: readonly Line3[]): JointsResult {
  const lines = distinctLines(input);
  const through = new Map<string, { pos: V3; ids: Set<number> }>();
  for (let a = 0; a < lines.length; a++) {
    const { p, u } = lines[a];
    for (let b = a + 1; b < lines.length; b++) {
      const { p: q, u: v } = lines[b];
      const w = cross3(u, v);
      const ww = dot3(w, w);
      if (ww === 0) continue;
      const qp = sub3(q, p);
      if (dot3(qp, w) !== 0) continue;
      const sNum = dot3(cross3(qp, v), w);
      // Point = p + (sNum/ww)·u = (p·ww + sNum·u)/ww
      const num: V3 = [p[0] * ww + sNum * u[0], p[1] * ww + sNum * u[1], p[2] * ww + sNum * u[2]];
      const key = pointKey(num, ww);
      let e = through.get(key);
      if (!e) {
        e = { pos: [num[0] / ww, num[1] / ww, num[2] / ww], ids: new Set() };
        through.set(key, e);
      }
      e.ids.add(a);
      e.ids.add(b);
    }
  }
  const jointPoints: V3[] = [];
  const flatPoints: V3[] = [];
  for (const { pos, ids } of through.values()) {
    const dirs = [...ids].map((i) => lines[i].u);
    if (spans3(dirs)) jointPoints.push(pos);
    else flatPoints.push(pos);
  }
  return { lines: lines.length, intersections: through.size, joints: jointPoints.length, jointPoints, flatPoints };
}

/** True when some three of the vectors are linearly independent. */
export function spans3(dirs: readonly V3[]): boolean {
  if (dirs.length < 3) return false;
  const a = dirs[0];
  // Find a second vector not parallel to a, then any third off their plane.
  const bIdx = dirs.findIndex((d) => dot3(cross3(a, d), cross3(a, d)) !== 0);
  if (bIdx < 0) return false;
  const n = cross3(a, dirs[bIdx]);
  return dirs.some((d) => dot3(n, d) !== 0);
}

/** The axis-parallel grid: all lines parallel to an axis through the points of {0, …, k−1}³. 3k² lines, k³ joints. */
export function gridLines(k: number): Line3[] {
  const out: Line3[] = [];
  for (let a = 0; a < k; a++)
    for (let b = 0; b < k; b++) {
      out.push({ p: [0, a, b], u: [1, 0, 0] });
      out.push({ p: [a, 0, b], u: [0, 1, 0] });
      out.push({ p: [a, b, 0], u: [0, 0, 1] });
    }
  return out;
}

/**
 * The two rulings of the saddle z = xy: lines (a, t, at) and (t, b, bt) for integers a, b in
 * [−m, m]. Every line of one ruling meets every line of the other, but only two lines pass through
 * each meeting point, and they span the tangent plane there, so there are no joints. With
 * `verticals`, a vertical line through each meeting point turns every one of them into a joint.
 */
export function reguliLines(m: number, verticals = false): Line3[] {
  const out: Line3[] = [];
  for (let a = -m; a <= m; a++) out.push({ p: [a, 0, 0], u: [0, 1, a] });
  for (let b = -m; b <= m; b++) out.push({ p: [0, b, 0], u: [1, 0, b] });
  if (verticals) for (let a = -m; a <= m; a++) for (let b = -m; b <= m; b++) out.push({ p: [a, b, a * b], u: [0, 0, 1] });
  return out;
}

/**
 * Lines through random pairs of points of the lattice {0, …, s−1}³, without repeats. Many of them
 * meet at lattice points, so this family has plenty of joints for its size.
 */
export function latticeLines(count: number, s = 3, seed = 1): Line3[] {
  let x = seed >>> 0 || 1;
  const rand = () => {
    x ^= x << 13;
    x >>>= 0;
    x ^= x >>> 17;
    x ^= x << 5;
    x >>>= 0;
    return x / 4294967296;
  };
  const pts: V3[] = [];
  for (let i = 0; i < s; i++) for (let j = 0; j < s; j++) for (let k = 0; k < s; k++) pts.push([i, j, k]);
  const out: Line3[] = [];
  const seen = new Set<string>();
  const maxLines = (pts.length * (pts.length - 1)) / 2;
  let guard = 0;
  while (out.length < Math.min(count, maxLines) && guard++ < 50 * count + 1000) {
    const a = pts[Math.floor(rand() * pts.length)];
    const b = pts[Math.floor(rand() * pts.length)];
    if (a === b) continue;
    const l = { p: a, u: sub3(b, a) };
    const k = lineKey(l);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(l);
  }
  return out;
}

/**
 * The part of the line p + su inside the box [lo, hi]³, by slab clipping; null if it misses.
 */
export function clipLine({ p, u }: Line3, lo: V3, hi: V3): [V3, V3] | null {
  let s0 = -Infinity;
  let s1 = Infinity;
  for (let k = 0; k < 3; k++) {
    if (u[k] === 0) {
      if (p[k] < lo[k] || p[k] > hi[k]) return null;
      continue;
    }
    let a = (lo[k] - p[k]) / u[k];
    let b = (hi[k] - p[k]) / u[k];
    if (a > b) [a, b] = [b, a];
    s0 = Math.max(s0, a);
    s1 = Math.min(s1, b);
  }
  if (!(s1 >= s0) || !Number.isFinite(s0) || !Number.isFinite(s1)) return null;
  const at = (s: number): V3 => [p[0] + s * u[0], p[1] + s * u[1], p[2] + s * u[2]];
  return [at(s0), at(s1)];
}
