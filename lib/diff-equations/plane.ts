/** Laws in the plane: typed by the reader, their points of rest, and what kind those are. */
import { compile2, dependsOn, diff, tryParse } from '@/lib/calculus/expr';

export type Law2 = (x: number, y: number) => readonly [number, number];
export type M2 = readonly [number, number, number, number];
export interface Box {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}
export interface Planar {
  law: Law2;
  /** ∂f/∂x, ∂f/∂y, ∂g/∂x, ∂g/∂y. */
  slopes: (x: number, y: number) => M2;
}
type Read<T> = { value: T; error: null } | { value: null; error: string };

const probe = [[0.31, 0.47], [-0.62, 0.83], [1.3, -0.71], [0.9, 1.7], [-1.4, -1.1]] as const;
/** Reads one formula in two named variables. */
export function readFormula(source: string, names: readonly [string, string]): Read<(a: number, b: number) => number> {
  const r = tryParse(source, names);
  if (r.error !== null) return { value: null, error: r.error };
  const f = compile2(r.expr, ...names);
  if (!probe.some(([a, b]) => Number.isFinite(f(a, b)))) return { value: null, error: 'This formula has no value at ordinary points.' };
  return { value: f, error: null };
}
/** x′ = first formula, y′ = second. */
export function readPlanar(first: string, second: string): Read<Planar> & { which?: 0 | 1 } {
  const [a, b] = [tryParse(first, ['x', 'y']), tryParse(second, ['x', 'y'])];
  if (a.error !== null) return { value: null, error: a.error, which: 0 };
  if (b.error !== null) return { value: null, error: b.error, which: 1 };
  try {
    const [f, g] = [compile2(a.expr), compile2(b.expr)];
    const parts = [diff(a.expr, 'x'), diff(a.expr, 'y'), diff(b.expr, 'x'), diff(b.expr, 'y')].map((e) => compile2(e));
    for (const [i, h] of [f, g].entries()) if (!probe.some(([x, y]) => Number.isFinite(h(x, y)))) return { value: null, error: 'This formula has no value at ordinary points.', which: i as 0 | 1 };
    return { value: { law: (x, y) => [f(x, y), g(x, y)], slopes: (x, y) => parts.map((p) => p(x, y)) as unknown as M2 }, error: null };
  } catch {
    return { value: null, error: 'That formula could not be worked out.' };
  }
}
/** y′ = f(t, y), drawn as a flow in which time runs steadily. */
export function readSlope(source: string): Read<{ f: (t: number, y: number) => number; steady: boolean }> {
  const r = readFormula(source, ['t', 'y']);
  if (r.error !== null) return r;
  const e = tryParse(source, ['t', 'y']);
  return { value: { f: r.value, steady: !!e.expr && !dependsOn(e.expr, 't') }, error: null };
}

export type Kind = 'sink' | 'source' | 'spiral sink' | 'spiral source' | 'saddle' | 'centre' | 'degenerate';
export interface Nature {
  kind: Kind;
  trace: number;
  det: number;
  /** Real and imaginary parts of the two eigenvalues. */
  roots: readonly [readonly [number, number], readonly [number, number]];
  /** True if the linear part settles the matter for a curved law as well: no eigenvalue on the imaginary axis (Hartman and Grobman). */
  sure: boolean;
  /** Exactly on the parabola between nodes and spirals. */
  border: boolean;
}
export function natureOf([a, b, c, d]: M2): Nature {
  const trace = a + d;
  const det = a * d - b * c;
  const size = Math.max(1e-12, Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d));
  const disc = trace * trace - 4 * det;
  const [flat, still, border] = [Math.abs(det) < 1e-9 * size * size, Math.abs(trace) < 1e-9 * size, Math.abs(disc) < 1e-9 * size * size];
  const root = Math.sqrt(Math.abs(disc));
  // The larger root first, the smaller from the product, so that nothing cancels.
  const big = (trace + (trace >= 0 ? root : -root)) / 2;
  const roots: Nature['roots'] = disc >= 0 || border ? [[border ? trace / 2 : big, 0], [border ? trace / 2 : big ? det / big : 0, 0]] : [[trace / 2, root / 2], [trace / 2, -root / 2]];
  const kind: Kind = flat ? 'degenerate' : det < 0 ? 'saddle' : still ? 'centre' : disc < 0 && !border ? (trace < 0 ? 'spiral sink' : 'spiral source') : trace < 0 ? 'sink' : 'source';
  return { kind, trace, det, roots, sure: !flat && (det < 0 || !still), border };
}
export interface Rest extends Nature {
  x: number;
  y: number;
}
/** Points of rest in a box, by Newton's method from many starts. Gives up on whole curves of them, and says so. */
export function restPoints(p: Planar, box: Box, grid = 22, most = 40): { points: Rest[]; crowded: boolean } {
  const [w, h] = [box.x1 - box.x0, box.y1 - box.y0];
  const points: Rest[] = [];
  let flat = 0;
  for (let i = 0; i < grid; i++)
    for (let j = 0; j < grid; j++) {
      let x = box.x0 + ((i + 0.5) / grid) * w;
      let y = box.y0 + ((j + 0.5) / grid) * h;
      let ok = false;
      for (let k = 0; k < 40; k++) {
        const [f, g] = p.law(x, y);
        const [a, b, c, d] = p.slopes(x, y);
        const det = a * d - b * c;
        if (![f, g, det].every(Number.isFinite)) break;
        if (Math.abs(f) + Math.abs(g) === 0) {
          ok = true;
          break;
        }
        if (Math.abs(det) < 1e-14) break;
        let [dx, dy] = [(d * f - b * g) / det, (a * g - c * f) / det];
        const long = Math.max(Math.abs(dx) / w, Math.abs(dy) / h);
        if (long > 0.25) [dx, dy] = [(dx * 0.25) / long, (dy * 0.25) / long];
        x -= dx;
        y -= dy;
        if (long < 1e-11) {
          ok = true;
          break;
        }
      }
      if (!ok || x < box.x0 - 1e-6 * w || x > box.x1 + 1e-6 * w || y < box.y0 - 1e-6 * h || y > box.y1 + 1e-6 * h) continue;
      const [f, g] = p.law(x, y);
      const scale = Math.max(1, ...p.slopes(x, y).map(Math.abs));
      if (!(Math.abs(f) + Math.abs(g) < 1e-7 * scale * (w + h))) continue;
      if (points.some((q) => Math.abs(q.x - x) < 1e-5 * w && Math.abs(q.y - y) < 1e-5 * h)) continue;
      const nature = natureOf(p.slopes(x, y).map((v) => (Math.abs(v) < 1e-9 * scale ? 0 : v)) as unknown as M2);
      if (nature.kind === 'degenerate') flat++;
      points.push({ x: Math.abs(x) < 1e-9 * w ? 0 : x, y: Math.abs(y) < 1e-9 * h ? 0 : y, ...nature });
      if (points.length > most) return { points: points.slice(0, most), crowded: true };
    }
  return { points: points.sort((a, b) => a.x - b.x || a.y - b.y), crowded: flat > 6 };
}

/** One Runge–Kutta step in the plane, without making arrays. */
export function step2(law: Law2, x: number, y: number, h: number): [number, number] {
  const [a, b] = law(x, y);
  const [c, d] = law(x + (h / 2) * a, y + (h / 2) * b);
  const [e, f] = law(x + (h / 2) * c, y + (h / 2) * d);
  const [g, i] = law(x + h * e, y + h * f);
  return [x + (h / 6) * (a + 2 * c + 2 * e + g), y + (h / 6) * (b + 2 * d + 2 * f + i)];
}
/** The path through a point, until time is up or it leaves a box twice as large as the window. Steps shorten where the flow is fast. */
export function pathFrom(law: Law2, x: number, y: number, time: number, box: Box, most = 4000, fine = 0.004): [number, number][] {
  const out: [number, number][] = [[x, y]];
  const [w, h] = [box.x1 - box.x0, box.y1 - box.y0];
  const way = Math.sign(time);
  let left = Math.abs(time);
  for (let n = 0; n < most && left > 0; n++) {
    const [u, v] = law(x, y);
    const speed = Math.hypot(u / w, v / h);
    if (!Number.isFinite(speed)) break;
    const dt = Math.min(left, 0.05, fine / Math.max(1e-9, speed));
    [x, y] = step2(law, x, y, way * dt);
    left -= dt;
    if (!Number.isFinite(x + y) || x < box.x0 - w / 2 || x > box.x1 + w / 2 || y < box.y0 - h / 2 || y > box.y1 + h / 2) break;
    out.push([x, y]);
  }
  return out;
}
/** e^M for a 2 × 2 table, in closed form. */
export function expm2([a, b, c, d]: M2, t = 1): M2 {
  const m = (a + d) / 2;
  const q = ((a - d) / 2) ** 2 + b * c;
  const r = Math.sqrt(Math.abs(q)) * t;
  const [C, S] = Math.abs(r) < 1e-6 ? [1 + (q * t * t) / 2, t * (1 + (q * t * t) / 6)] : q > 0 ? [Math.cosh(r), (Math.sinh(r) / r) * t] : [Math.cos(r), (Math.sin(r) / r) * t];
  const e = Math.exp(m * t);
  return [e * (C + S * (a - m)), e * S * b, e * S * c, e * (C + S * (d - m))];
}
export const times2 = (p: M2, q: M2): M2 => [p[0] * q[0] + p[1] * q[2], p[0] * q[1] + p[1] * q[3], p[2] * q[0] + p[3] * q[2], p[2] * q[1] + p[3] * q[3]];
export const apply2 = (m: M2, x: number, y: number): [number, number] => [m[0] * x + m[1] * y, m[2] * x + m[3] * y];
/** A table with the given trace and determinant whose portrait changes smoothly over the whole map: axes that turn into a spiral across the parabola. */
export function matrixWith(trace: number, det: number): M2 {
  const m = trace / 2;
  const q = m * m - det;
  // [[m, b], [c, m]] with bc = q. Keeping b = 1 fails for strong shear, so share it between both.
  const s = Math.sqrt(1 + Math.abs(q));
  return [m, q >= 0 ? s : -s, q >= 0 ? q / s : -q / s, m];
}

/** Lines of level zero of a function on a box, as pieces of straight line, by marching over squares. Poles, where the sign flips through infinity, are left out. */
export function zeroLines(f: (x: number, y: number) => number, box: Box, nx: number, ny: number): [number, number, number, number][] {
  const v = new Float64Array((nx + 1) * (ny + 1));
  const X = (i: number) => box.x0 + ((box.x1 - box.x0) * i) / nx;
  const Y = (j: number) => box.y0 + ((box.y1 - box.y0) * j) / ny;
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) v[j * (nx + 1) + i] = f(X(i), Y(j)) || 1e-300;
  const out: [number, number, number, number][] = [];
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const q = [v[j * (nx + 1) + i], v[j * (nx + 1) + i + 1], v[(j + 1) * (nx + 1) + i + 1], v[(j + 1) * (nx + 1) + i]];
      if (!q.every(Number.isFinite)) continue;
      const p = [[X(i), Y(j)], [X(i + 1), Y(j)], [X(i + 1), Y(j + 1)], [X(i), Y(j + 1)]];
      const cuts: [number, number][] = [];
      for (let e = 0; e < 4; e++) {
        const [a, b] = [q[e], q[(e + 1) % 4]];
        if (a > 0 === b > 0) continue;
        const s = a / (a - b);
        const [A1, B1] = [p[e], p[(e + 1) % 4]];
        const [mx, my] = [A1[0] + s * (B1[0] - A1[0]), A1[1] + s * (B1[1] - A1[1])];
        // Near a true zero the value at the crossing is small beside its neighbours.
        if (!(Math.abs(f(mx, my)) <= Math.max(Math.abs(a), Math.abs(b)) * 1.01)) continue;
        cuts.push([mx, my]);
      }
      if (cuts.length === 2) out.push([...cuts[0], ...cuts[1]] as [number, number, number, number]);
      else if (cuts.length === 4) {
        // A saddle: the value in the middle says which corners belong together.
        const mid = f((p[0][0] + p[2][0]) / 2, (p[0][1] + p[2][1]) / 2) > 0;
        const o = mid === q[0] > 0 ? [[0, 1], [2, 3]] : [[3, 0], [1, 2]];
        for (const [a, b] of o) out.push([...cuts[a], ...cuts[b]] as [number, number, number, number]);
      }
    }
  return out;
}

export type Fate = 'rests' | 'loops' | 'joins a loop' | 'leaves' | 'moves on';
/** What has become of a path: at rest, back where it began, gone round and round the same way, out of the box, or none of these yet. Judged from the shape of the path alone. */
export function fateOf(path: readonly (readonly [number, number])[], box: Box): Fate {
  const n = path.length;
  if (n < 20) return 'moves on';
  const d = (a: readonly [number, number], b: readonly [number, number]) => Math.hypot((a[0] - b[0]) / (box.x1 - box.x0), (a[1] - b[1]) / (box.y1 - box.y0));
  const last = path[n - 1];
  if (last[0] < box.x0 || last[0] > box.x1 || last[1] < box.y0 || last[1] > box.y1 || !Number.isFinite(last[0] + last[1])) return 'leaves';
  const late = path.slice(Math.floor(n * 0.92));
  if (late.every((p) => d(p, last) < 2e-3)) return 'rests';
  // Distance from a point to the stretch of path that comes back past it.
  const back = (p: readonly [number, number], from: number, to: number, step: 1 | -1): number => {
    let [away, best] = [0, Infinity];
    for (let i = from; i !== to; i += step) {
      const q = d(path[i], p);
      if (q > away && best === Infinity) away = q;
      if (away > 0.01 && q < away * 0.5) best = Math.min(best, q);
      if (best < Infinity && q > away * 0.6) break;
    }
    return best === Infinity ? Infinity : best / away;
  };
  if (back(path[0], 1, n, 1) < 0.02) return 'loops';
  if (back(last, n - 2, Math.floor(n * 0.3), -1) < 0.02) return 'joins a loop';
  return 'moves on';
}
/** The degree of a polynomial law, up to 5, or null if it is no such polynomial: along every line the differences of order degree + 1 must vanish. */
export function polyDegree(law: Law2): number | null {
  const lines = [[0.31, -0.2, 0.7, 0.45], [-0.6, 0.35, 0.3, -0.8], [0.1, 0.9, -0.55, 0.65], [1.1, -1.3, 0.25, 1.05]];
  for (let d = 0; d <= 5; d++) {
    const fits = lines.every(([a, b, u, v]) => [0, 1].every((part) => {
      let row = Array.from({ length: d + 6 }, (_, i) => law(a + i * u, b + i * v)[part]);
      const size = Math.max(1e-9, ...row.map(Math.abs));
      for (let k = 0; k <= d; k++) row = row.slice(1).map((q, i) => q - row[i]);
      return row.every((q) => Math.abs(q) < 1e-9 * size);
    }));
    if (fits) return Math.max(1, d);
  }
  return null;
}
