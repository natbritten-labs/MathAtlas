/** Finite elements on a mesh that the reader edits: Laplace's equation in a room with a corner that sticks in, where the exact answer is known. */
import { delaunay, harmonicSolver, slopes, type Mesh, type P2 } from './mesh';
import { conjugate, dot, sparseFrom, times } from './linear';

/** An L: the square [−1, 1]² without its lower right quarter. */
export const ROOM: P2[] = [[-1, -1], [0, -1], [0, 0], [1, 0], [1, 1], [-1, 1]];
export const inRoom = (x: number, y: number): boolean => x >= -1 && y >= -1 && x <= 1 && y <= 1 && !(x > 1e-9 && y < -1e-9);
/** r^{2/3} sin(2θ/3), with θ measured from the wall that runs to the right. Zero on both walls of the corner, and endlessly steep at it. */
export function cornerAnswer(x: number, y: number): number {
  const r2 = x * x + y * y;
  let a = Math.atan2(y, x);
  if (a < -1e-12) a += 2 * Math.PI;
  return Math.cbrt(r2) * Math.sin((2 * a) / 3);
}
/** The points of the edge at spacing 1/k, and a lattice inside. */
export function startPoints(k: number): P2[] {
  const out: P2[] = [];
  for (let j = -k; j <= k; j++) for (let i = -k; i <= k; i++) if (inRoom(i / k, j / k)) out.push([i / k, j / k]);
  return out;
}
const onEdge = (x: number, y: number) => {
  const e = 1e-9;
  return Math.abs(Math.abs(x) - 1) < e || Math.abs(Math.abs(y) - 1) < e || (Math.abs(x) < e && y <= e) || (Math.abs(y) < e && x >= -e);
};
export interface Solved {
  mesh: Mesh;
  u: Float64Array;
  /** Root of the mean square error over the room. */
  error: number;
  /** An estimate of the error of each triangle that does not use the exact answer: how far its slope jumps to its neighbours. */
  doubt: Float64Array;
}
export function solveRoom(points: readonly P2[]): Solved {
  // A hair of disorder settles which way the squares of a lattice are cut.
  const triangles = delaunay(points.map(([x, y], i) => [x + 1e-7 * Math.sin(7 * i), y + 1e-7 * Math.cos(11 * i)] as P2)).filter((t) => {
    const [x, y] = [0, 1].map((c) => (points[t[0]][c] + points[t[1]][c] + points[t[2]][c]) / 3);
    const [a, b, c] = t.map((i) => points[i]);
    return inRoom(x, y) && !(x > 0 && y < 0) && (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 1e-6;
  });
  const order = points.map((_, i) => i).sort((a, b) => points[a][0] - points[b][0] || points[a][1] - points[b][1]);
  const place = new Int32Array(points.length);
  order.forEach((o, i) => (place[o] = i));
  const mesh: Mesh = {
    x: Float64Array.from(order, (o) => points[o][0]),
    y: Float64Array.from(order, (o) => points[o][1]),
    edge: Uint8Array.from(order, (o) => (onEdge(points[o][0], points[o][1]) ? 1 : 0)),
    triangles: triangles.map(([a, b, c]) => [place[a], place[b], place[c]]),
  };
  const u = harmonicSolver(mesh)(mesh.x.map((x, i) => cornerAnswer(x, mesh.y[i])));
  let [sum, total] = [0, 0];
  const grad = mesh.triangles.map((t) => {
    const { twice, gx, gy } = slopes(mesh, t);
    for (const [p, q, r] of [[0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5]]) {
      const w = [p, q, r];
      const at = (a: ArrayLike<number>) => w[0] * a[t[0]] + w[1] * a[t[1]] + w[2] * a[t[2]];
      sum += (twice / 6) * (at(u) - cornerAnswer(at(mesh.x), at(mesh.y))) ** 2;
    }
    total += twice / 2;
    return [gx[0] * u[t[0]] + gx[1] * u[t[1]] + gx[2] * u[t[2]], gy[0] * u[t[0]] + gy[1] * u[t[1]] + gy[2] * u[t[2]]];
  });
  const doubt = new Float64Array(grad.length);
  const seen = new Map<number, number>();
  mesh.triangles.forEach((t, k) => {
    for (let e = 0; e < 3; e++) {
      const [a, b] = [t[e], t[(e + 1) % 3]];
      const key = Math.min(a, b) * mesh.x.length + Math.max(a, b);
      const other = seen.get(key);
      if (other === undefined) {
        seen.set(key, k);
        continue;
      }
      const [dx, dy] = [mesh.x[b] - mesh.x[a], mesh.y[b] - mesh.y[a]];
      const jump = (grad[k][0] - grad[other][0]) * dy - (grad[k][1] - grad[other][1]) * dx;
      doubt[k] += (jump * jump) / 2;
      doubt[other] += (jump * jump) / 2;
    }
  });
  return { mesh, u, error: Math.sqrt(sum / total), doubt: doubt.map(Math.sqrt) };
}
/** New points at the middle of the longest side of the most doubtful triangles. */
export function refine(s: Solved, share: number): P2[] {
  const { mesh, doubt } = s;
  const out: P2[] = Array.from(mesh.x, (x, i) => [x, mesh.y[i]] as P2);
  const order = Array.from(doubt, (_, i) => i).sort((a, b) => doubt[b] - doubt[a]);
  const done = new Set<number>();
  for (const k of order.slice(0, Math.max(1, Math.round(share * order.length)))) {
    const t = mesh.triangles[k];
    const long = [0, 1, 2].map((e) => Math.hypot(mesh.x[t[e]] - mesh.x[t[(e + 1) % 3]], mesh.y[t[e]] - mesh.y[t[(e + 1) % 3]]));
    // All three sides, so that triangles keep their shape.
    for (let e = 0; e < 3; e++) {
      if (long[e] < 0.7 * Math.max(...long)) continue;
      const [a, b] = [t[e], t[(e + 1) % 3]];
      const key = Math.min(a, b) * mesh.x.length + Math.max(a, b);
      if (done.has(key)) continue;
      done.add(key);
      out.push([(mesh.x[a] + mesh.x[b]) / 2, (mesh.y[a] + mesh.y[b]) / 2]);
    }
  }
  return out;
}

// ---------------------------------------------------------------- a material made of small pieces

/**
 * How well a tile, repeated for ever, conducts from side to side. `k` holds the conductivity of n × n cells, row by row. The temperature is a steady slope plus a part that
 * repeats; the answer is the flux for a slope of 1, across and down. Bilinear elements, so it is never below the truth.
 */
export function tileConducts(k: ArrayLike<number>, n: number, split = 1): { across: number; down: number } {
  const N = n * split;
  const cell = (x: number, y: number) => k[Math.floor(y / split) * n + Math.floor(x / split)];
  const id = (x: number, y: number) => ((y + N) % N) * N + ((x + N) % N);
  // The stiffness of a square element, corners in the order (0,0), (1,0), (0,1), (1,1).
  const S = [[4, -1, -1, -2], [-1, 4, -2, -1], [-1, -2, 4, -1], [-2, -1, -1, 4]].map((r) => r.map((v) => v / 6));
  const e: [number, number, number][] = [];
  const rhs = [new Float64Array(N * N), new Float64Array(N * N)];
  const own = [0, 0];
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const c = cell(x, y);
      const p = [id(x, y), id(x + 1, y), id(x, y + 1), id(x + 1, y + 1)];
      const slope = [[0, 1, 0, 1], [0, 0, 1, 1]];
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          e.push([p[i], p[j], c * S[i][j]]);
          for (let d = 0; d < 2; d++) rhs[d][p[i]] -= c * S[i][j] * slope[d][j];
        }
      own[0] += c;
      own[1] += c;
    }
  const A = sparseFrom(N * N, e);
  const out = rhs.map((b, d) => {
    const x = new Float64Array(N * N);
    conjugate((v, w) => void times(A, v, w), b, x, 1e-9, 3000);
    return (own[d] - dot(b, x)) / (N * N);
  });
  return { across: out[0], down: out[1] };
}
