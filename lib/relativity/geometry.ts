import { parseFormula, type Formula } from './formula';

/**
 * Curvature and geodesics of any metric the reader can write down, in two to four dimensions.
 * The components are formulas; every derivative comes from automatic differentiation.
 */
export interface Metric {
  coords: readonly string[];
  /** Upper triangle, row by row: g[i][j] for i ≤ j. */
  g: readonly (readonly Formula[])[];
  params: Readonly<Record<string, number>>;
}

/** Build a metric from strings. `components` is keyed 'i,j' or the names 'r,r'; missing entries are zero. */
export function makeMetric(coords: readonly string[], components: Readonly<Record<string, string>>, params: Readonly<Record<string, number>> = {}): Metric {
  const zero = parseFormula('0', coords);
  const names = Object.keys(params);
  const g = coords.map(() => coords.map(() => zero));
  for (const [key, source] of Object.entries(components)) {
    const [a, b] = key.split(',').map((s) => coords.indexOf(s));
    if (a < 0 || b < 0) throw new Error(`There is no component ${key}.`);
    const f = parseFormula(source, coords, names);
    g[a][b] = f;
    g[b][a] = f;
  }
  return { coords, g, params };
}

export type Matrix = number[][];
function invert(m: Matrix): Matrix | null {
  const n = m.length;
  const a = m.map((r, i) => [...r, ...r.map((_, j) => (i === j ? 1 : 0))]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
    if (!(Math.abs(a[p][c]) > 1e-300)) return null;
    [a[c], a[p]] = [a[p], a[c]];
    const d = a[c][c];
    for (let k = 0; k < 2 * n; k++) a[c][k] /= d;
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = a[r][c];
      if (f !== 0) for (let k = 0; k < 2 * n; k++) a[r][k] -= f * a[c][k];
    }
  }
  return a.map((r) => r.slice(n));
}

interface Local {
  g: Matrix;
  inv: Matrix;
  /** d[i][j][k] = ∂_k g_ij */
  d: number[][][];
  /** h[i][j][k][l] = ∂_k ∂_l g_ij */
  h: number[][][][];
}
function local(m: Metric, at: readonly number[]): Local | null {
  const n = m.coords.length;
  const g: Matrix = m.coords.map(() => new Array<number>(n).fill(0));
  const d = g.map((r) => r.map(() => new Array<number>(n).fill(0)));
  const h = g.map((r) => r.map(() => m.coords.map(() => new Array<number>(n).fill(0))));
  for (let i = 0; i < n; i++) {
    for (let j = i; j < n; j++) {
      const q = m.g[i][j].jet(at, m.params);
      if (!Number.isFinite(q.v)) return null;
      g[i][j] = g[j][i] = q.v;
      for (let k = 0; k < n; k++) {
        d[i][j][k] = d[j][i][k] = q.g[k];
        for (let l = 0; l < n; l++) h[i][j][k][l] = h[j][i][k][l] = q.h[k * n + l];
      }
    }
  }
  const inv = invert(g);
  return inv && inv.every((r) => r.every(Number.isFinite)) ? { g, inv, d, h } : null;
}

export const metricAt = (m: Metric, at: readonly number[]): Matrix | null => local(m, at)?.g ?? null;

function gammas({ inv, d }: Local): number[][][] {
  const n = inv.length;
  const low = (e: number, b: number, c: number) => 0.5 * (d[e][b][c] + d[e][c][b] - d[b][c][e]);
  return inv.map((row) => row.map((_, b) => row.map((__, c) => {
    let s = 0;
    for (let e = 0; e < n; e++) if (row[e] !== 0) s += row[e] * low(e, b, c);
    return s;
  })));
}
/** Γ^a_{bc} as [a][b][c], or null where the metric is singular. */
export function christoffel(m: Metric, at: readonly number[]): number[][][] | null {
  const q = local(m, at);
  return q && gammas(q);
}

export interface Curvature {
  g: Matrix;
  inverse: Matrix;
  ricci: Matrix;
  scalar: number;
  /** Einstein tensor with one index raised: G^a_b. */
  einstein: Matrix;
  /** R_abcd R^abcd */
  kretschmann: number;
}
export function curvature(m: Metric, at: readonly number[]): Curvature | null {
  const q = local(m, at);
  if (!q) return null;
  const n = m.coords.length;
  const { g, inv, h } = q;
  const G = gammas(q);
  // R_abcd, all indices down.
  const R = (a: number, b: number, c: number, d: number) => {
    let s = 0.5 * (h[a][d][b][c] + h[b][c][a][d] - h[a][c][b][d] - h[b][d][a][c]);
    for (let e = 0; e < n; e++) for (let f = 0; f < n; f++) if (g[e][f] !== 0) s += g[e][f] * (G[e][b][c] * G[f][a][d] - G[e][b][d] * G[f][a][c]);
    return s;
  };
  const low: number[] = new Array(n ** 4).fill(0);
  const ix = (a: number, b: number, c: number, d: number) => ((a * n + b) * n + c) * n + d;
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) for (let c = 0; c < n; c++) for (let d = 0; d < n; d++) low[ix(a, b, c, d)] = R(a, b, c, d);
  const ricci = g.map((r) => r.map(() => 0));
  for (let b = 0; b < n; b++) for (let d = 0; d < n; d++) for (let a = 0; a < n; a++) for (let c = 0; c < n; c++) ricci[b][d] += inv[a][c] * low[ix(a, b, c, d)];
  let scalar = 0;
  for (let b = 0; b < n; b++) for (let d = 0; d < n; d++) scalar += inv[b][d] * ricci[b][d];
  const einstein = g.map((_, a) => g.map((__, b) => ricci.reduce((s, r, c) => s + inv[a][c] * r[b], 0) - (a === b ? scalar / 2 : 0)));
  // Raise indices one at a time for the full square.
  let up = low;
  for (let slot = 0; slot < 4; slot++) {
    const next = new Array<number>(n ** 4).fill(0);
    const stride = n ** (3 - slot);
    for (let i = 0; i < n ** 4; i++) {
      const digit = Math.floor(i / stride) % n;
      for (let e = 0; e < n; e++) if (inv[digit][e] !== 0) next[i] += inv[digit][e] * up[i + (e - digit) * stride];
    }
    up = next;
  }
  const kretschmann = low.reduce((s, v, i) => s + v * up[i], 0);
  return { g, inverse: inv, ricci, scalar, einstein, kretschmann };
}

/** Gaussian curvature of a surface (two dimensions): half the Ricci scalar. */
export const gaussian = (m: Metric, at: readonly number[]) => (curvature(m, at)?.scalar ?? NaN) / 2;

export interface GeodesicPoint {
  s: number;
  x: number[];
  v: number[];
}
export interface GeodesicRun {
  points: GeodesicPoint[];
  /** 'done': reached the asked length. Otherwise why it stopped early. */
  end: 'done' | 'left' | 'singular' | 'steps';
}
/** ẍ^a = −Γ^a_bc ẋ^b ẋ^c */
function acceleration(m: Metric, x: readonly number[], v: readonly number[]): number[] | null {
  const G = christoffel(m, x);
  if (!G) return null;
  return G.map((Ga) => {
    let s = 0;
    for (let b = 0; b < v.length; b++) for (let c = 0; c < v.length; c++) s -= Ga[b][c] * v[b] * v[c];
    return s;
  });
}
/**
 * Follow a geodesic for parameter length S, with Runge–Kutta steps halved until two half-steps agree
 * with one whole step. `inside` ends the run when the path leaves the region being shown.
 */
export function geodesic(
  m: Metric,
  x0: readonly number[],
  v0: readonly number[],
  S: number,
  { tolerance = 1e-8, maxSteps = 4000, inside = () => true, hMax = S / 40 }: { tolerance?: number; maxSteps?: number; inside?: (x: readonly number[]) => boolean; hMax?: number } = {},
): GeodesicRun {
  const n = x0.length;
  const f = (y: number[]): number[] | null => {
    const a = acceleration(m, y.slice(0, n), y.slice(n));
    return a && a.every(Number.isFinite) ? [...y.slice(n), ...a] : null;
  };
  const step = (y: number[], h: number): number[] | null => {
    const k1 = f(y);
    const k2 = k1 && f(y.map((q, i) => q + (h / 2) * k1[i]));
    const k3 = k2 && f(y.map((q, i) => q + (h / 2) * k2[i]));
    const k4 = k3 && f(y.map((q, i) => q + h * k3[i]));
    return k1 && k2 && k3 && k4 && y.map((q, i) => q + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
  };
  let y = [...x0, ...v0];
  let s = 0;
  let h = hMax / 4;
  const points: GeodesicPoint[] = [{ s: 0, x: [...x0], v: [...v0] }];
  for (let i = 0; i < maxSteps; i++) {
    if (s >= S - 1e-12 * S) return { points, end: 'done' };
    h = Math.min(h, S - s, hMax);
    const whole = step(y, h);
    const mid = step(y, h / 2);
    const twice = mid && step(mid, h / 2);
    const err = whole && twice ? Math.max(...twice.map((q, j) => Math.abs(q - whole[j]) / (1 + Math.abs(q)))) : Infinity;
    if (!(err <= tolerance)) {
      h /= 2;
      if (h < 1e-10 * S) return { points, end: 'singular' };
      continue;
    }
    y = twice!.map((q, j) => q + (q - whole![j]) / 15);
    s += h;
    points.push({ s, x: y.slice(0, n), v: y.slice(n) });
    if (!inside(y)) return { points, end: 'left' };
    if (err < tolerance / 40) h *= 1.8;
  }
  return { points, end: 'steps' };
}
/** g(u, w) at a point. */
export const inner = (g: Matrix, u: readonly number[], w: readonly number[]) => g.reduce((s, r, i) => s + r.reduce((q, v, j) => q + v * u[i] * w[j], 0), 0);
/** Coordinates that no component mentions: along a geodesic the matching momentum g_kb ẋ^b never changes. */
export const cyclic = (m: Metric): number[] => m.coords.map((_, k) => k).filter((k) => m.g.every((r) => r.every((f) => !f.uses(k))));
export function momentum(m: Metric, p: GeodesicPoint, k: number): number {
  const g = metricAt(m, p.x);
  return g ? g[k].reduce((s, v, j) => s + v * p.v[j], 0) : NaN;
}

/** Points close enough together to draw, from the places and directions at the ends of the long steps a geodesic was worked out in. */
export function smooth({ points }: Pick<GeodesicRun, 'points'>, parts = 6): number[][] {
  const out = [[...points[0].x]];
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]];
    const h = b.s - a.s;
    for (let k = 1; k <= parts; k++) {
      const t = k / parts;
      const [t2, t3] = [t * t, t * t * t];
      out.push(a.x.map((x, q) => (2 * t3 - 3 * t2 + 1) * x + (t3 - 2 * t2 + t) * h * a.v[q] + (3 * t2 - 2 * t3) * b.x[q] + (t3 - t2) * h * b.v[q]));
    }
  }
  return out;
}
