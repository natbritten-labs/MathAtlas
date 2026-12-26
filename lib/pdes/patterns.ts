/** Patterns out of nothing: Turing's sum, the spacing it predicts, a skin that grows, and a coat on an animal. */
import { fft2dInPlace } from '@/lib/fourier/fft';

/** Schnakenberg's reaction at strength 1: u_t = Δu + a − u + u²v, v_t = dΔv + b − u²v. */
export interface Mix {
  a: number;
  b: number;
  d: number;
}
export const calmState = ({ a, b }: Mix): [number, number] => [a + b, b / (a + b) ** 2];
/** How fast a ripple with wavenumber k grows out of the calm state (the real part of the larger root). */
export function growth(m: Mix, k: number): number {
  const [u, v] = calmState(m);
  const [fu, fv, gu, gv] = [-1 + 2 * u * v, u * u, -2 * u * v, -u * u];
  const k2 = k * k;
  const trace = fu + gv - (1 + m.d) * k2;
  const det = (fu - k2) * (gv - m.d * k2) - fv * gu;
  const s = trace * trace - 4 * det;
  return s >= 0 ? (trace + Math.sqrt(s)) / 2 : trace / 2;
}
export type Fate = 'pattern' | 'calm' | 'beating';
/** Turing's conditions: calm without spreading, but not with it. */
export function fateOf(m: Mix): { fate: Fate; k: number; rate: number; band: [number, number] } {
  const [u, v] = calmState(m);
  const [fu, fv, gu, gv] = [-1 + 2 * u * v, u * u, -2 * u * v, -u * u];
  const det = fu * gv - fv * gu;
  const none = { k: 0, rate: growth(m, 0), band: [0, 0] as [number, number] };
  if (fu + gv >= 0 || det <= 0) return { fate: 'beating', ...none };
  const mid = m.d * fu + gv;
  const s = mid * mid - 4 * m.d * det;
  if (mid <= 0 || s <= 0) return { fate: 'calm', ...none };
  const band: [number, number] = [Math.sqrt((mid - Math.sqrt(s)) / (2 * m.d)), Math.sqrt((mid + Math.sqrt(s)) / (2 * m.d))];
  // The top of the growth curve, by golden section inside the band.
  let [lo, hi] = band;
  const g = (Math.sqrt(5) - 1) / 2;
  for (let i = 0; i < 60; i++) {
    const [p, q] = [hi - g * (hi - lo), lo + g * (hi - lo)];
    if (growth(m, p) > growth(m, q)) hi = q;
    else lo = p;
  }
  const k = (lo + hi) / 2;
  return { fate: 'pattern', k, rate: growth(m, k), band };
}
/** The commonest spacing in a picture with sides that are powers of two, in cells: from the centre of gravity of its spectrum, without the average. */
export function spacing(picture: ArrayLike<number>, nx: number, ny: number): { spacing: number; contrast: number } {
  const re = Float64Array.from(picture);
  const mean = re.reduce((s, v) => s + v, 0) / re.length;
  let power = 0;
  for (let i = 0; i < re.length; i++) {
    re[i] -= mean;
    power += re[i] * re[i];
  }
  const im = new Float64Array(re.length);
  fft2dInPlace(re, im, nx, ny);
  // Rings one step of the longer side wide.
  const long = Math.max(nx, ny);
  const rings = new Float64Array(long);
  for (let y = 0; y < ny; y++)
    for (let x = 0; x < nx; x++) {
      const f = Math.hypot((x > nx / 2 ? x - nx : x) / nx, (y > ny / 2 ? y - ny : y) / ny) * long;
      const i = Math.round(f);
      if (i > 0 && i < long) rings[i] += re[y * nx + x] ** 2 + im[y * nx + x] ** 2;
    }
  let top = 1;
  for (let i = 1; i < long; i++) if (rings[i] > rings[top]) top = i;
  let [s, w] = [0, 0];
  for (let i = Math.max(1, Math.floor(0.6 * top)); i <= Math.min(long - 1, Math.ceil(1.4 * top)); i++) {
    s += i * rings[i];
    w += rings[i];
  }
  return { spacing: w > 0 ? long / (s / w) : 0, contrast: Math.sqrt(power / re.length) / Math.max(1e-9, Math.abs(mean)) };
}

// ---------------------------------------------------------------- a skin that grows

/** Schnakenberg's mixture along a strip of `n` cells that is stretched as it runs: everywhere alike, or only at its far end. */
export interface Strip {
  u: Float64Array;
  v: Float64Array;
  /** Length of each cell. */
  size: Float64Array;
  time: number;
}
export function newStrip(length: number, h: number, m: Mix, random: () => number): Strip {
  const n = Math.round(length / h);
  const [u, v] = calmState(m);
  return { u: Float64Array.from({ length: n }, () => u * (1 + 0.02 * (random() - 0.5))), v: new Float64Array(n).fill(v), size: new Float64Array(n).fill(h), time: 0 };
}
export const stripLength = (s: Strip): number => s.size.reduce((a, b) => a + b, 0);
/** One explicit step. Growing dilutes what is there. Cells that have become too long are cut in two. */
export function stepStrip(s: Strip, m: Mix, dt: number, rate: number, where: 'everywhere' | 'tip', h: number): void {
  const { u, v, size } = s;
  const n = u.length;
  const [nu, nv] = [new Float64Array(n), new Float64Array(n)];
  const total = stripLength(s);
  for (let i = 0; i < n; i++) {
    const [l, r] = [i ? i - 1 : 0, i < n - 1 ? i + 1 : n - 1];
    const [gl, gr] = [2 / (size[i] + size[l]), 2 / (size[i] + size[r])];
    const grow = where === 'everywhere' ? rate : i === n - 1 ? (rate * 40) / size[i] : 0;
    const f = u[i] * u[i] * v[i];
    nu[i] = u[i] + dt * ((gl * (u[l] - u[i]) + gr * (u[r] - u[i])) / size[i] + m.a - u[i] + f - grow * u[i]);
    nv[i] = v[i] + dt * ((m.d * (gl * (v[l] - v[i]) + gr * (v[r] - v[i]))) / size[i] + m.b - f - grow * v[i]);
    size[i] *= 1 + dt * grow;
  }
  s.time += dt;
  if (Math.max(...size) < 1.6 * h || total > 400) {
    s.u = nu;
    s.v = nv;
    return;
  }
  const [a, b, c]: number[][] = [[], [], []];
  for (let i = 0; i < n; i++) {
    const cut = size[i] >= 1.6 * h ? 2 : 1;
    for (let k = 0; k < cut; k++) {
      a.push(nu[i]);
      b.push(nv[i]);
      c.push(size[i] / cut);
    }
  }
  [s.u, s.v, s.size] = [Float64Array.from(a), Float64Array.from(b), Float64Array.from(c)];
}
/** Peaks that stand clear of their surroundings. */
export function peaks(u: ArrayLike<number>): number {
  const top = Math.max(...Array.from(u));
  const low = Math.min(...Array.from(u));
  const level = (top + low) / 2;
  if (top - low < 0.15 * top) return 0;
  let c = 0;
  for (let i = 0; i < u.length; i++) if (u[i] > level && (i === 0 || u[i - 1] <= level)) c++;
  return c;
}
/** Average distance between the stripes of a strip, where a stripe cut off by an end of the strip counts as half of one. */
export function stripeGap(s: Strip): number {
  const count = peaks(s.u);
  if (!count) return NaN;
  const level = (Math.max(...s.u) + Math.min(...s.u)) / 2;
  const halves = [s.u[0], s.u[s.u.length - 1]].filter((v) => v > level).length;
  return stripLength(s) / Math.max(0.5, count - halves / 2);
}

// ---------------------------------------------------------------- a coat on an animal

export interface Skin {
  positions: Float32Array;
  triangles: Uint32Array;
  normals: Float32Array;
  /** For each point, where its list of neighbours begins, the neighbours, and how strongly each one counts. */
  start: Int32Array;
  near: Int32Array;
  weight: Float32Array;
  /** The largest sum of weights: steps must stay below 1 over it. */
  stiffest: number;
}
type V3 = [number, number, number];
/** A smooth union of round bars. Negative inside. */
function animal(x: number, y: number, z: number): number {
  const bar = (a: V3, b: V3, ra: number, rb: number) => {
    const [vx, vy, vz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const len = vx * vx + vy * vy + vz * vz;
    const t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy + (z - a[2]) * vz) / len));
    return Math.hypot(x - a[0] - t * vx, y - a[1] - t * vy, z - a[2] - t * vz) - (ra + t * (rb - ra));
  };
  const parts = PARTS.map((p) => bar(p[0], p[1], p[2], p[3]));
  const k = 0.06;
  let s = 0;
  for (const p of parts) s += Math.exp(-p / k);
  return -k * Math.log(s);
}
/** Both sides alike, but for the legs, which are in mid-stride: `step` moves the lower leg along the body. */
const legs = (y: number, front: number, hind: number): [V3, V3, number, number][] => [
  [[0.72, y, 0.02], [0.72 + 0.4 * front, 1.05 * y, -0.46], 0.2, 0.12],
  [[0.72 + 0.4 * front, 1.05 * y, -0.46], [0.7 + front, 1.05 * y, -0.94], 0.12, 0.085],
  [[0.7 + front, 1.05 * y, -0.97], [0.82 + front, 1.05 * y, -0.99], 0.09, 0.08],
  [[-0.86, y, 0.02], [-0.7 + 0.5 * hind, 1.12 * y, -0.42], 0.24, 0.12],
  [[-0.7 + 0.5 * hind, 1.12 * y, -0.42], [-0.98 + hind, 1.05 * y, -0.7], 0.12, 0.085],
  [[-0.98 + hind, 1.05 * y, -0.7], [-0.94 + hind, 1.05 * y, -0.95], 0.085, 0.085],
  [[-0.94 + hind, 1.05 * y, -0.97], [-0.82 + hind, 1.05 * y, -0.99], 0.09, 0.08],
];
/** x runs from the tail to the head, z is up. */
const PARTS: [V3, V3, number, number][] = [
  [[0.72, 0, 0.12], [-0.05, 0, 0.13], 0.37, 0.31],
  [[-0.05, 0, 0.13], [-0.86, 0, 0.14], 0.31, 0.35],
  [[0.86, 0, 0.26], [1.24, 0, 0.6], 0.25, 0.2],
  [[1.32, 0, 0.72], [1.42, 0, 0.72], 0.25, 0.23],
  [[1.5, 0, 0.64], [1.66, 0, 0.6], 0.15, 0.12],
  [[1.26, 0.17, 0.92], [1.22, 0.21, 1.02], 0.08, 0.06],
  [[1.26, -0.17, 0.92], [1.22, -0.21, 1.02], 0.08, 0.06],
  ...legs(0.21, 0.12, -0.12),
  ...legs(-0.21, -0.16, 0.14),
  [[-1.16, 0, 0.26], [-1.66, 0, 0], 0.125, 0.1],
  [[-1.66, 0, 0], [-2.16, 0, 0.02], 0.12, 0.1],
  [[-2.16, 0, 0.02], [-2.55, 0, 0.4], 0.1, 0.11],
];
/**
 * The surface of the animal as triangles about `h` across: one point in every small cube that the surface passes through, drawn onto the surface and smoothed so that
 * triangles are even; then the cotangent weights of the Laplacian on it.
 */
export function animalSkin(h: number): Skin {
  const lo: V3 = [-2.8, -0.75, -1.24];
  const size: V3 = [4.8, 1.5, 2.5].map((v) => Math.ceil(v / h) + 1) as V3;
  const [nx, ny, nz] = size;
  const value = new Float32Array(nx * ny * nz);
  const id = (i: number, j: number, k: number) => (k * ny + j) * nx + i;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) value[id(i, j, k)] = animal(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  const cube = new Int32Array(value.length).fill(-1);
  const pts: number[] = [];
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let inside = 0;
        for (let c = 0; c < 8; c++) if (value[id(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))] < 0) inside++;
        if (inside === 0 || inside === 8) continue;
        cube[id(i, j, k)] = pts.length / 3;
        pts.push(lo[0] + (i + 0.5) * h, lo[1] + (j + 0.5) * h, lo[2] + (k + 0.5) * h);
      }
  const quads: number[] = [];
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const v = value[id(i, j, k)] < 0;
        const add = (a: number, b: number, c: number, d: number, turned: boolean) => (turned ? quads.push(a, d, c, b) : quads.push(a, b, c, d));
        if (v !== value[id(i + 1, j, k)] < 0) add(cube[id(i, j - 1, k - 1)], cube[id(i, j, k - 1)], cube[id(i, j, k)], cube[id(i, j - 1, k)], !v);
        if (v !== value[id(i, j + 1, k)] < 0) add(cube[id(i - 1, j, k - 1)], cube[id(i - 1, j, k)], cube[id(i, j, k)], cube[id(i, j, k - 1)], !v);
        if (v !== value[id(i, j, k + 1)] < 0) add(cube[id(i - 1, j - 1, k)], cube[id(i, j - 1, k)], cube[id(i, j, k)], cube[id(i - 1, j, k)], !v);
      }
  const n = pts.length / 3;
  const x = Float64Array.from(pts);
  const slope = (a: number, b: number, c: number): V3 => {
    const e = 1e-3;
    const g: V3 = [animal(a + e, b, c) - animal(a - e, b, c), animal(a, b + e, c) - animal(a, b - e, c), animal(a, b, c + e) - animal(a, b, c - e)];
    const l = Math.hypot(...g) || 1;
    return [g[0] / l, g[1] / l, g[2] / l];
  };
  const land = () => {
    for (let i = 0; i < n; i++)
      for (let q = 0; q < 2; q++) {
        const [a, b, c] = [x[3 * i], x[3 * i + 1], x[3 * i + 2]];
        const d = animal(a, b, c);
        const g = slope(a, b, c);
        for (let k = 0; k < 3; k++) x[3 * i + k] -= Math.max(-h, Math.min(h, d)) * g[k];
      }
  };
  land();
  for (let round = 0; round < 8; round++) {
    const sum = new Float64Array(3 * n);
    const c = new Float64Array(n);
    for (let q = 0; q < quads.length; q += 4)
      for (let e = 0; e < 4; e++) {
        const [a, b] = [quads[q + e], quads[q + ((e + 1) % 4)]];
        for (let k = 0; k < 3; k++) sum[3 * a + k] += x[3 * b + k];
        for (let k = 0; k < 3; k++) sum[3 * b + k] += x[3 * a + k];
        c[a]++;
        c[b]++;
      }
    for (let i = 0; i < 3 * n; i++) x[i] += 0.6 * (sum[i] / c[Math.floor(i / 3)] - x[i]);
    land();
  }
  const triangles: number[] = [];
  for (let q = 0; q < quads.length; q += 4) {
    const [a, b, c, d] = quads.slice(q, q + 4);
    const far = (p: number, r: number) => Math.hypot(x[3 * p] - x[3 * r], x[3 * p + 1] - x[3 * r + 1], x[3 * p + 2] - x[3 * r + 2]);
    if (far(a, c) <= far(b, d)) triangles.push(a, b, c, a, c, d);
    else triangles.push(a, b, d, b, c, d);
  }
  const areas = new Float64Array(n);
  const link: Map<number, number>[] = Array.from({ length: n }, () => new Map());
  for (let q = 0; q < triangles.length; q += 3) {
    const t = [triangles[q], triangles[q + 1], triangles[q + 2]];
    for (let e = 0; e < 3; e++) {
      const [a, b, c] = [t[e], t[(e + 1) % 3], t[(e + 2) % 3]];
      const p: V3 = [0, 1, 2].map((k) => x[3 * a + k] - x[3 * c + k]) as V3;
      const r: V3 = [0, 1, 2].map((k) => x[3 * b + k] - x[3 * c + k]) as V3;
      const cross = Math.hypot(p[1] * r[2] - p[2] * r[1], p[2] * r[0] - p[0] * r[2], p[0] * r[1] - p[1] * r[0]);
      areas[c] += cross / 6;
      const cot = (p[0] * r[0] + p[1] * r[1] + p[2] * r[2]) / Math.max(1e-12, cross) / 2;
      link[a].set(b, (link[a].get(b) ?? 0) + cot);
      link[b].set(a, (link[b].get(a) ?? 0) + cot);
    }
  }
  const start = new Int32Array(n + 1);
  const near: number[] = [];
  const weight: number[] = [];
  const pull = link.map((m, i) => [...m.values()].reduce((s, w) => s + Math.max(0, w), 0) / areas[i]);
  // A few slivers would force steps ten thousand times shorter than the rest of the skin needs. Points beside them count as larger than they are.
  const stiffest = 2.5 * Float64Array.from(pull).sort()[n >> 1];
  link.forEach((m, i) => {
    const area = areas[i] * Math.max(1, pull[i] / stiffest);
    for (const [j, w] of m) {
      // Obtuse corners give slightly negative weights; leaving them out keeps the steps safe.
      near.push(j);
      weight.push(Math.max(0, w) / area);
    }
    start[i + 1] = near.length;
  });
  const normals = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) normals.set(slope(x[3 * i], x[3 * i + 1], x[3 * i + 2]), 3 * i);
  return { positions: Float32Array.from(x), triangles: Uint32Array.from(triangles), normals, start, near: Int32Array.from(near), weight: Float32Array.from(weight), stiffest };
}
/** One step of the mixture on the skin. `scale` is how long one unit of the mixture is, in units of the animal. */
export function stepSkin(s: Skin, u: Float32Array, v: Float32Array, nu: Float32Array, nv: Float32Array, m: Mix, scale: number, dt: number): void {
  const n = u.length;
  const f = scale * scale;
  for (let i = 0; i < n; i++) {
    const [a, b] = [u[i], v[i]];
    let [la, lb] = [0, 0];
    for (let k = s.start[i]; k < s.start[i + 1]; k++) {
      const [j, w] = [s.near[k], s.weight[k]];
      la += w * (u[j] - a);
      lb += w * (v[j] - b);
    }
    const r = a * a * b;
    nu[i] = a + dt * (f * la + m.a - a + r);
    nv[i] = b + dt * (f * m.d * lb + m.b - r);
  }
}
/** The longest step that is safe on this skin. */
export const skinStep = (s: Skin, m: Mix, scale: number): number => Math.min(0.05, 0.9 / (m.d * scale * scale * s.stiffest));
