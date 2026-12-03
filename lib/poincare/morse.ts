/**
 * Morse theory on surfaces standing on end: the height function, its critical points, and the level sets.
 *
 * Each surface is the zero set of a smooth function F(x, y, z) (inside where F < 0), and "height" is z.
 * A critical point of the height is a point of the surface where the tangent plane is horizontal:
 * F = 0 and ∂F/∂x = ∂F/∂y = 0. Near it the surface is the graph z = g(x, y) with Hessian
 * −(F_xx F_xy; F_xy F_yy) / F_z, and its index (0 minimum, 1 saddle, 2 maximum) is the number of negative
 * eigenvalues. Passing a critical point of index k as the height rises attaches a k-handle: a disc, a
 * band, a cap. The alternating count Σ(−1)^index is the Euler characteristic, 2 − 2·genus.
 *
 * Also: the level set {z = c} by marching squares, joined into closed curves, and a triangle mesh of the
 * whole surface by marching tetrahedra (its V − E + F checks the Euler characteristic a third way).
 */

export type SurfaceName = 'sphere' | 'torus' | 'genus2';

export interface ImplicitSurface {
  name: SurfaceName;
  f: (x: number, y: number, z: number) => number;
  /** A box containing the surface, [[x0, x1], [y0, y1], [z0, z1]]. */
  bounds: [[number, number], [number, number], [number, number]];
  genus: number;
}

const SPHERE_R = 1.5;
const TORUS_R = 1.1;
const TORUS_r = 0.45;
/** Genus 2: a fattened figure eight, q(Z, X)² + (y / (2s))² = ε with q = Z(Z − 1)²(Z − 2) + X², X = x/s, Z = z/s + 1. */
const G2_SCALE = 1.3;
const G2_EPS = 0.03;

function g2(x: number, y: number, z: number): number {
  // Lobes in the xz-plane (facing a camera on the y-axis), thin in y.
  const Z = z / G2_SCALE + 1;
  const X = x / G2_SCALE;
  const q = Z * (Z - 1) * (Z - 1) * (Z - 2) + X * X;
  const Y = y / (2 * G2_SCALE);
  return q * q + Y * Y - G2_EPS;
}

/** The three surfaces of the demo, each standing on end so that height is z. */
export function implicitSurface(name: SurfaceName): ImplicitSurface {
  if (name === 'sphere') {
    return { name, f: (x, y, z) => x * x + y * y + z * z - SPHERE_R * SPHERE_R, bounds: [[-1.7, 1.7], [-1.7, 1.7], [-1.7, 1.7]], genus: 0 };
  }
  if (name === 'torus') {
    // A torus whose axis is the y-axis, so it stands on its rim.
    const k = TORUS_R * TORUS_R - TORUS_r * TORUS_r;
    return {
      name,
      f: (x, y, z) => {
        const s = x * x + y * y + z * z + k;
        return s * s - 4 * TORUS_R * TORUS_R * (x * x + z * z);
      },
      bounds: [[-1.7, 1.7], [-0.6, 0.6], [-1.7, 1.7]],
      genus: 1,
    };
  }
  return { name, f: g2, bounds: [[-1.05, 1.05], [-0.65, 0.65], [-1.62, 1.62]], genus: 2 };
}

/** The exact critical heights of the torus standing on end: −(R + r), −(R − r), R − r, R + r. */
export const TORUS_CRITICAL_HEIGHTS = [-(TORUS_R + TORUS_r), -(TORUS_R - TORUS_r), TORUS_R - TORUS_r, TORUS_R + TORUS_r];
export const SPHERE_RADIUS = SPHERE_R;

export type MorseIndex = 0 | 1 | 2;

export interface CriticalPoint {
  x: number;
  y: number;
  z: number;
  index: MorseIndex;
}

const H = 1e-4;

function gradient(f: ImplicitSurface['f'], x: number, y: number, z: number): [number, number, number] {
  return [
    (f(x + H, y, z) - f(x - H, y, z)) / (2 * H),
    (f(x, y + H, z) - f(x, y - H, z)) / (2 * H),
    (f(x, y, z + H) - f(x, y, z - H)) / (2 * H),
  ];
}

/** Solve a 3 × 3 system by Cramer's rule; null if singular. */
function solve3(m: number[][], b: number[]): number[] | null {
  const det = (a: number[][]) =>
    a[0][0] * (a[1][1] * a[2][2] - a[1][2] * a[2][1]) - a[0][1] * (a[1][0] * a[2][2] - a[1][2] * a[2][0]) + a[0][2] * (a[1][0] * a[2][1] - a[1][1] * a[2][0]);
  const d = det(m);
  if (!Number.isFinite(d) || Math.abs(d) < 1e-14) return null;
  return [0, 1, 2].map((k) => det(m.map((row, i) => row.map((v, j) => (j === k ? b[i] : v)))) / d);
}

/** The index of a critical point of height at (x, y, z), or null if it is degenerate. */
export function morseIndex(surface: ImplicitSurface, x: number, y: number, z: number): MorseIndex | null {
  const { f } = surface;
  const h = 1e-3;
  const fz = gradient(f, x, y, z)[2];
  if (Math.abs(fz) < 1e-9) return null;
  const f0 = f(x, y, z);
  const fxx = (f(x + h, y, z) - 2 * f0 + f(x - h, y, z)) / (h * h);
  const fyy = (f(x, y + h, z) - 2 * f0 + f(x, y - h, z)) / (h * h);
  const fxy = (f(x + h, y + h, z) - f(x + h, y - h, z) - f(x - h, y + h, z) + f(x - h, y - h, z)) / (4 * h * h);
  // Hessian of z = g(x, y): −(F_xx, F_xy; F_xy, F_yy) / F_z.
  const a = -fxx / fz;
  const b = -fxy / fz;
  const c = -fyy / fz;
  const det = a * c - b * b;
  if (Math.abs(det) < 1e-9) return null;
  if (det < 0) return 1;
  return a + c > 0 ? 0 : 2;
}

/**
 * The critical points of the height z on the surface, lowest first: Newton's method on
 * (F, F_x, F_y) = 0 from a grid of starting points, keeping distinct, non-degenerate solutions.
 */
export function criticalPoints(surface: ImplicitSurface, seedsPerAxis = 9): CriticalPoint[] {
  const { f, bounds } = surface;
  const G = (p: number[]) => {
    const g = gradient(f, p[0], p[1], p[2]);
    return [f(p[0], p[1], p[2]), g[0], g[1]];
  };
  const found: CriticalPoint[] = [];
  const n = Math.max(2, Math.floor(seedsPerAxis));
  const at = (k: number, i: number, m: number) => bounds[k][0] + ((bounds[k][1] - bounds[k][0]) * (i + 0.5)) / m;
  const nz = Math.round(n * 1.5);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++)
      for (let k = 0; k < nz; k++) {
        let p = [at(0, i, n), at(1, j, n), at(2, k, nz)];
        let ok = false;
        for (let it = 0; it < 40; it++) {
          const g0 = G(p);
          if (Math.hypot(...g0) < 1e-10) {
            ok = true;
            break;
          }
          const J: number[][] = [[], [], []];
          const d = 1e-5;
          for (let c = 0; c < 3; c++) {
            const pp = p.slice();
            const pm = p.slice();
            pp[c] += d;
            pm[c] -= d;
            const gp = G(pp);
            const gm = G(pm);
            for (let r = 0; r < 3; r++) J[r][c] = (gp[r] - gm[r]) / (2 * d);
          }
          const step = solve3(J, g0.map((v) => -v));
          if (!step) break;
          // Damp long steps so Newton stays near its seed.
          const len = Math.hypot(...step);
          const scale = len > 0.3 ? 0.3 / len : 1;
          p = p.map((v, c) => v + scale * step[c]);
          if (!p.every(Number.isFinite)) break;
        }
        if (!ok) continue;
        const inside = p.every((v, c) => v >= bounds[c][0] && v <= bounds[c][1]);
        if (!inside) continue;
        if (found.some((q) => Math.hypot(q.x - p[0], q.y - p[1], q.z - p[2]) < 1e-4)) continue;
        const index = morseIndex(surface, p[0], p[1], p[2]);
        if (index === null) continue;
        found.push({ x: p[0], y: p[1], z: p[2], index });
      }
  return found.sort((a, b) => a.z - b.z);
}

/** Σ(−1)^index over the given critical points. */
export function alternatingSum(points: readonly CriticalPoint[]): number {
  return points.reduce((s, p) => s + (p.index === 1 ? -1 : 1), 0);
}

/** The handle attached on passing a critical point of this index. */
export function handleName(index: MorseIndex): string {
  return index === 0 ? 'a disc (0-handle)' : index === 1 ? 'a band (1-handle)' : 'a cap (2-handle)';
}

export interface LevelSet {
  /** Closed curves in the plane z = c, as (x, y) points; the first point is not repeated at the end. */
  curves: [number, number][][];
  /** Number of connected curves. */
  components: number;
}

/**
 * The level set {z = c} of the surface, by marching squares on an n × n grid over the box (saddle cells
 * resolved by the value at the cell centre), joined into closed curves.
 */
export function levelSet(surface: ImplicitSurface, c: number, n = 140): LevelSet {
  const { f, bounds } = surface;
  if (!Number.isFinite(c)) return { curves: [], components: 0 };
  const [[x0, x1], [y0, y1]] = bounds;
  const N = Math.max(4, Math.floor(n));
  const X = (i: number) => x0 + ((x1 - x0) * i) / N;
  const Y = (j: number) => y0 + ((y1 - y0) * j) / N;
  const v = new Float64Array((N + 1) * (N + 1));
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) v[j * (N + 1) + i] = f(X(i), Y(j), c);
  const val = (i: number, j: number) => v[j * (N + 1) + i];
  // Edges: horizontal edge (i, j)–(i + 1, j) has key 2·(j(N+1) + i); vertical (i, j)–(i, j + 1) key + 1.
  const point = new Map<number, [number, number]>();
  const adj = new Map<number, number[]>();
  const edgePoint = (key: number): [number, number] => {
    let p = point.get(key);
    if (p) return p;
    const base = key >> 1;
    const i = base % (N + 1);
    const j = Math.floor(base / (N + 1));
    const a = val(i, j);
    if (key & 1) {
      const b = val(i, j + 1);
      const t = a / (a - b);
      p = [X(i), Y(j) + t * (Y(j + 1) - Y(j))];
    } else {
      const b = val(i + 1, j);
      const t = a / (a - b);
      p = [X(i) + t * (X(i + 1) - X(i)), Y(j)];
    }
    point.set(key, p);
    return p;
  };
  const link = (a: number, b: number) => {
    edgePoint(a);
    edgePoint(b);
    if (!adj.has(a)) adj.set(a, []);
    if (!adj.has(b)) adj.set(b, []);
    adj.get(a)!.push(b);
    adj.get(b)!.push(a);
  };
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const a = val(i, j) < 0;
      const b = val(i + 1, j) < 0;
      const cc = val(i + 1, j + 1) < 0;
      const d = val(i, j + 1) < 0;
      const bottom = 2 * (j * (N + 1) + i);
      const right = 2 * (j * (N + 1) + i + 1) + 1;
      const top = 2 * ((j + 1) * (N + 1) + i);
      const left = 2 * (j * (N + 1) + i) + 1;
      const crossed: number[] = [];
      if (a !== b) crossed.push(bottom);
      if (b !== cc) crossed.push(right);
      if (cc !== d) crossed.push(top);
      if (d !== a) crossed.push(left);
      if (crossed.length === 2) link(crossed[0], crossed[1]);
      else if (crossed.length === 4) {
        const centre = f((X(i) + X(i + 1)) / 2, (Y(j) + Y(j + 1)) / 2, c) < 0;
        // Join so that the centre's side is connected through the cell.
        if (centre === a) {
          link(bottom, right);
          link(top, left);
        } else {
          link(bottom, left);
          link(right, top);
        }
      }
    }
  const seen = new Set<number>();
  const curves: [number, number][][] = [];
  for (const start of adj.keys()) {
    if (seen.has(start)) continue;
    const curve: [number, number][] = [];
    let prev = -1;
    let cur = start;
    while (!seen.has(cur)) {
      seen.add(cur);
      curve.push(point.get(cur)!);
      const next = adj.get(cur)!.find((k) => k !== prev && !seen.has(k));
      if (next === undefined) break;
      prev = cur;
      cur = next;
    }
    if (curve.length >= 3) curves.push(curve);
  }
  return { curves, components: curves.length };
}

export interface Mesh {
  /** x, y, z per vertex. */
  positions: number[];
  /** Three vertex indices per triangle, wound anticlockwise seen from outside. */
  indices: number[];
}

/** The six tetrahedra of the Kuhn triangulation of a cube (corners numbered by bits x + 2y + 4z). */
const KUHN: [number, number, number, number][] = [
  [0, 1, 3, 7],
  [0, 1, 5, 7],
  [0, 2, 3, 7],
  [0, 2, 6, 7],
  [0, 4, 5, 7],
  [0, 4, 6, 7],
];

/**
 * A triangle mesh of the surface by marching tetrahedra on an n-per-side grid over the box. Vertices on
 * the same grid edge are shared, so the mesh is a closed surface and V − E + F is its Euler characteristic.
 */
export function triangulate(surface: ImplicitSurface, n = 44): Mesh {
  const { f, bounds } = surface;
  const N = Math.max(4, Math.floor(n));
  // Offset the grid by an irrational fraction so no grid point lands exactly on the surface.
  const off = 0.0137;
  const coord = (k: number, i: number) => bounds[k][0] + ((bounds[k][1] - bounds[k][0]) * (i + off)) / N;
  const M = N + 1;
  const vid = (i: number, j: number, k: number) => (k * M + j) * M + i;
  const vals = new Float64Array(M * M * M);
  for (let k = 0; k <= N; k++) for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) vals[vid(i, j, k)] = f(coord(0, i), coord(1, j), coord(2, k));
  const pos = (id: number): [number, number, number] => {
    const i = id % M;
    const j = Math.floor(id / M) % M;
    const k = Math.floor(id / (M * M));
    return [coord(0, i), coord(1, j), coord(2, k)];
  };
  const positions: number[] = [];
  const indices: number[] = [];
  const vertexOf = new Map<number, number>();
  const edgeVertex = (a: number, b: number) => {
    const key = a < b ? a * M * M * M + b : b * M * M * M + a;
    let idx = vertexOf.get(key);
    if (idx !== undefined) return idx;
    const fa = vals[a];
    const fb = vals[b];
    const t = fa / (fa - fb);
    const pa = pos(a);
    const pb = pos(b);
    idx = positions.length / 3;
    positions.push(pa[0] + t * (pb[0] - pa[0]), pa[1] + t * (pb[1] - pa[1]), pa[2] + t * (pb[2] - pa[2]));
    vertexOf.set(key, idx);
    return idx;
  };
  const P = (idx: number) => [positions[3 * idx], positions[3 * idx + 1], positions[3 * idx + 2]];
  /** Add a triangle, wound so its normal points from `inside` towards `outside`. */
  const tri = (a: number, b: number, c: number, inside: number[], outside: number[]) => {
    const A = P(a);
    const B = P(b);
    const C = P(c);
    const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
    const w = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    const nrm = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const dir = [outside[0] - inside[0], outside[1] - inside[1], outside[2] - inside[2]];
    if (nrm[0] * dir[0] + nrm[1] * dir[1] + nrm[2] * dir[2] >= 0) indices.push(a, b, c);
    else indices.push(a, c, b);
  };
  const mean = (ids: number[]) => {
    const s = [0, 0, 0];
    for (const id of ids) {
      const p = pos(id);
      s[0] += p[0] / ids.length;
      s[1] += p[1] / ids.length;
      s[2] += p[2] / ids.length;
    }
    return s;
  };
  for (let k = 0; k < N; k++)
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const corner = (c: number) => vid(i + (c & 1), j + ((c >> 1) & 1), k + ((c >> 2) & 1));
        for (const t of KUHN) {
          const ids = t.map(corner);
          const ins = ids.filter((id) => vals[id] < 0);
          const outs = ids.filter((id) => vals[id] >= 0);
          if (ins.length === 0 || outs.length === 0) continue;
          if (ins.length === 1 || outs.length === 1) {
            const lone = ins.length === 1 ? ins[0] : outs[0];
            const rest = ins.length === 1 ? outs : ins;
            const [a, b, c] = rest.map((r) => edgeVertex(lone, r));
            tri(a, b, c, mean(ins), mean(outs));
          } else {
            const [p, q] = ins;
            const [r, s] = outs;
            const a = edgeVertex(p, r);
            const b = edgeVertex(p, s);
            const c = edgeVertex(q, s);
            const d = edgeVertex(q, r);
            const inside = mean(ins);
            const outside = mean(outs);
            tri(a, b, c, inside, outside);
            tri(a, c, d, inside, outside);
          }
        }
      }
  return { positions, indices };
}

/** V − E + F of a triangle mesh. */
export function meshEuler(mesh: Mesh): number {
  const V = mesh.positions.length / 3;
  const F = mesh.indices.length / 3;
  const edges = new Set<number>();
  for (let t = 0; t < F; t++) {
    const tri = [mesh.indices[3 * t], mesh.indices[3 * t + 1], mesh.indices[3 * t + 2]];
    for (let e = 0; e < 3; e++) {
      const a = tri[e];
      const b = tri[(e + 1) % 3];
      edges.add(a < b ? a * V + b : b * V + a);
    }
  }
  return V - edges.size + F;
}
