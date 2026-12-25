/**
 * Three mirrors that meet at angles π/p, π/q and π/r. Their reflections generate a group whose
 * pattern covers the sphere, the flat plane or the hyperbolic plane, according to whether
 * 1/p + 1/q + 1/r is more than, equal to or less than 1. A mirror is a unit normal in a space with
 * the form x² + y² + kz², k = 1 for the sphere and −1 for the hyperbolic plane.
 */
import type { Vec } from './solids';

export type Geometry = 'sphere' | 'plane' | 'hyperbolic';
export function geometryOf(p: number, q: number, r: number): Geometry {
  // Compare qr + pr + pq with pqr, in whole numbers.
  const d = q * r + p * r + p * q - p * q * r;
  return d > 0 ? 'sphere' : d === 0 ? 'plane' : 'hyperbolic';
}
/** The number of reflected triangles, or null when they go on for ever. */
export const triangles = (p: number, q: number, r: number): number | null => (geometryOf(p, q, r) === 'sphere' ? (4 * p * q * r) / (q * r + p * r + p * q - p * q * r) : null);

export interface Mirrors {
  geometry: Geometry;
  /** Inward normals of the three mirrors. In the plane, the third number is the distance offset. */
  normals: [Vec, Vec, Vec];
  k: 1 | 0 | -1;
}
/** Mirrors 0 and 1 meet at angle π/p, 1 and 2 at π/q, and 2 and 0 at π/r. */
export function mirrors(p: number, q: number, r: number): Mirrors {
  const geometry = geometryOf(p, q, r);
  const [a, b, c] = [p, q, r].map((n) => -Math.cos(Math.PI / n));
  // Mirrors 0 and 1 stand upright through the middle.
  const n0: Vec = [0, 1, 0];
  const s = Math.sin(Math.PI / p);
  const n1: Vec = [s, a, 0];
  // n2 = (x, y, z) with n2·n0 = c and n2·n1 = b.
  const y = c;
  const x = (b - a * c) / s;
  const rest = 1 - x * x - y * y;
  if (geometry === 'plane') return { geometry, k: 0, normals: [n0, n1, [x, y, 1]] };
  const k = geometry === 'sphere' ? 1 : -1;
  return { geometry, k, normals: [n0, n1, [x, y, k > 0 ? Math.sqrt(Math.max(0, rest)) : -Math.sqrt(Math.max(0, -rest))]] };
}
const form = (k: number, u: Vec, v: Vec) => u[0] * v[0] + u[1] * v[1] + k * u[2] * v[2];
/** How far a point is in front of a mirror. In the plane, points are written (x, y, 1). */
export const side = (m: Mirrors, i: number, v: Vec) => (m.k ? form(m.k, m.normals[i], v) : m.normals[i][0] * v[0] + m.normals[i][1] * v[1] + m.normals[i][2] * v[2]);
export function reflect(m: Mirrors, i: number, v: Vec): Vec {
  const d = 2 * side(m, i, v);
  const n = m.normals[i];
  return m.k ? [v[0] - d * n[0], v[1] - d * n[1], v[2] - d * n[2]] : [v[0] - d * n[0], v[1] - d * n[1], v[2]];
}
/** Bring a point into the triangle between the mirrors by reflecting it whenever it is behind one. */
export function fold(m: Mirrors, v: Vec, most = 200): { point: Vec; flips: number; word: number[]; done: boolean } {
  let point = v;
  const word: number[] = [];
  let clean = 0;
  for (let i = 0; clean < 3; i = (i + 1) % 3) {
    if (side(m, i, point) < -1e-9) {
      if (word.length >= most) return { point, flips: word.length, word, done: false };
      point = reflect(m, i, point);
      word.push(i);
      clean = 0;
    } else clean++;
  }
  return { point, flips: word.length, word, done: true };
}
/** A point inside the triangle, the same distance from all three mirrors. */
export function insideTriangle(m: Mirrors): Vec {
  // Solve side(i, v) = 1 for each i, then scale.
  const rows = m.normals.map((n) => [n[0], n[1], m.k ? m.k * n[2] : n[2]]);
  const det = (a: number[][]) => a[0][0] * (a[1][1] * a[2][2] - a[1][2] * a[2][1]) - a[0][1] * (a[1][0] * a[2][2] - a[1][2] * a[2][0]) + a[0][2] * (a[1][0] * a[2][1] - a[1][1] * a[2][0]);
  const D = det(rows);
  const v = [0, 1, 2].map((c) => det(rows.map((r) => r.map((x, j) => (j === c ? 1 : x)))) / D) as unknown as Vec;
  const size = m.k ? Math.sqrt(Math.abs(form(m.k, v, v))) : v[2];
  const sign = m.k < 0 && v[2] < 0 ? -1 : 1;
  return [(sign * v[0]) / size, (sign * v[1]) / size, (sign * v[2]) / size];
}

const cross3 = (u: readonly number[], v: readonly number[]) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
/** What multiplies a point's coordinates to give its height over mirror i. */
const heights = (m: Mirrors) => m.normals.map((n) => [n[0], n[1], m.k ? m.k * n[2] : n[2]]);
/** Bring a multiple of a point back to a point of the surface. */
export function settle(m: Mirrors, v: readonly number[]): Vec {
  const size = m.k ? Math.sqrt(Math.abs(form(m.k, v as Vec, v as Vec))) || 1 : v[2] || 1;
  const s = m.k < 0 && v[2] < 0 ? -size : size;
  return [v[0] / s, v[1] / s, v[2] / s];
}
/** Corner i of the triangle, across from mirror i. */
export function corners(m: Mirrors): Vec[] {
  const h = heights(m);
  const inside = insideTriangle(m);
  return [0, 1, 2].map((i) => {
    const c = settle(m, cross3(h[(i + 1) % 3], h[(i + 2) % 3]));
    return m.k > 0 && dot3(c, inside) < 0 ? [-c[0], -c[1], -c[2]] : c;
  });
}
const dot3 = (u: readonly number[], v: readonly number[]) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];

export interface Pattern {
  mirrors: Mirrors;
  /** Lines from here straight to each mirror cut the triangle into three parts, one for each corner. */
  seed: Vec;
  /** Colours of the three parts, of the mirrors, and of what lies outside. */
  colours: readonly (readonly [number, number, number])[];
  lines: readonly (readonly [number, number, number])[];
  outside: readonly [number, number, number];
}
/** Which of the three parts a point of the triangle is in. */
function cuts(m: Mirrors, seed: Vec): number[][] {
  const at = corners(m);
  return m.normals.map((n, i) => {
    const plane = cross3(seed, m.k ? n : [n[0], n[1], 0]);
    // Positive on the side of corner i + 1.
    return dot3(plane, at[(i + 1) % 3]) >= 0 ? plane : plane.map((v) => -v);
  });
}
export function partOf(m: Mirrors, seed: Vec, v: Vec): number {
  const c = cuts(m, seed);
  // Corner i lies on mirrors i + 1 and i + 2, and is on the far side of the cut to i + 2 and the near side of the cut to i + 1.
  for (let i = 0; i < 3; i++) if (dot3(c[(i + 2) % 3], v) >= 0 && dot3(c[(i + 1) % 3], v) <= 0) return i;
  return 0;
}

/**
 * Paint rows y0 to y1 of a picture w by h into rgba. `place` takes a pixel, in units with the shorter
 * side running from −1 to 1, to a row of three coordinates, multiplied by the matrix `move`.
 */
export function paintMirrors(rgba: Uint8ClampedArray, w: number, h: number, y0: number, y1: number, P: Pattern, move: readonly number[], zoom: number): void {
  const m = P.mirrors;
  const H = heights(m);
  const N = m.normals;
  const C = cuts(m, P.seed);
  const k = m.k;
  const s = P.seed;
  const half = Math.min(w, h) / 2;
  const pixel = 1 / half;
  // Lines and dots in proportion to the triangle: by the distance from its middle to a mirror.
  const middle = insideTriangle(m);
  const inner = Math.min(...[0, 1, 2].map((i) => side(m, i, middle)));
  const width = Math.min(0.02, 0.055 * inner);
  const dot = Math.min(0.06, 0.24 * inner);
  for (let py = y0; py < y1; py++) for (let px = 0; px < w; px++) {
    const o = 4 * (py * w + px);
    const u = ((px + 0.5 - w / 2) / half) * zoom;
    const v = ((h / 2 - py - 0.5) / half) * zoom;
    const r2 = u * u + v * v;
    let edge = 1;
    let [a, b, c] = [u, v, 1];
    if (k) {
      if (r2 >= 1) {
        rgba[o] = P.outside[0];
        rgba[o + 1] = P.outside[1];
        rgba[o + 2] = P.outside[2];
        rgba[o + 3] = 255;
        continue;
      }
      edge = Math.min(1, (1 - Math.sqrt(r2)) / (1.6 * pixel * zoom));
      if (k > 0) c = Math.sqrt(1 - r2);
      else {
        const d = 1 / (1 - r2);
        a = 2 * u * d;
        b = 2 * v * d;
        c = (1 + r2) * d;
      }
    }
    let x = move[0] * a + move[1] * b + move[2] * c;
    let y = move[3] * a + move[4] * b + move[5] * c;
    let z = move[6] * a + move[7] * b + move[8] * c;
    let flips = 0;
    let clean = 0;
    for (let i = 0; clean < 3 && flips < 160; i = i === 2 ? 0 : i + 1) {
      const d = H[i][0] * x + H[i][1] * y + H[i][2] * z;
      if (d < -1e-9) {
        x -= 2 * d * N[i][0];
        y -= 2 * d * N[i][1];
        if (k) z -= 2 * d * N[i][2];
        flips++;
        clean = 0;
      } else clean++;
    }
    let part = 0;
    for (let i = 0; i < 3; i++) {
      const p = C[(i + 2) % 3];
      const q = C[(i + 1) % 3];
      if (p[0] * x + p[1] * y + p[2] * z >= 0 && q[0] * x + q[1] * y + q[2] * z <= 0) {
        part = i;
        break;
      }
    }
    // How much the surface is shrunk in the picture here, to keep lines sharp towards the rim.
    const shrink = k < 0 ? 2 / (1 - r2) : k > 0 ? 1 / Math.max(0.12, c) : 1;
    const fine = pixel * zoom * shrink;
    let light = flips === 0 ? 1.12 : flips & 1 ? 0.62 : 0.86;
    if (k > 0) light *= 0.45 + 0.6 * Math.max(0, -0.4 * u + 0.55 * v + 0.75 * c);
    let [R, G, B] = [P.colours[part][0] * light, P.colours[part][1] * light, P.colours[part][2] * light];
    const mix = (q: readonly number[], t: number) => {
      const e = t < 0 ? 0 : t > 1 ? 1 : t;
      R += (q[0] - R) * e;
      G += (q[1] - G) * e;
      B += (q[2] - B) * e;
    };
    for (let i = 0; i < 3; i++) {
      const d = H[i][0] * x + H[i][1] * y + H[i][2] * z;
      if (d < width + fine) mix(P.lines[i], Math.min(1, (width + fine - d) / fine) * Math.min(1, (2.2 * width) / fine));
    }
    const [e, f, g] = [x - s[0], y - s[1], k ? z - s[2] : 0];
    const away = Math.sqrt(Math.max(0, e * e + f * f + (k || 0) * g * g));
    if (away < dot + fine) mix([255, 255, 255], Math.min(1, (dot + fine - away) / fine) * Math.min(1, (1.5 * dot) / fine));
    // Too fine to see: settle on the average.
    if (fine > 0.8 * inner) mix([P.colours[0], P.colours[1], P.colours[2]].reduce((t, q) => [t[0] + q[0] * 0.24, t[1] + q[1] * 0.24, t[2] + q[2] * 0.24], [0, 0, 0]), (fine / inner - 0.8) * 1.2);
    rgba[o] = P.outside[0] + (R - P.outside[0]) * edge;
    rgba[o + 1] = P.outside[1] + (G - P.outside[1]) * edge;
    rgba[o + 2] = P.outside[2] + (B - P.outside[2]) * edge;
    rgba[o + 3] = 255;
  }
}
/** The point under a place of the picture, or null outside it. */
export function under(m: Mirrors, u: number, v: number, move: readonly number[]): Vec | null {
  const r2 = u * u + v * v;
  if (m.k && r2 >= 0.995) return null;
  const p = m.k > 0 ? [u, v, Math.sqrt(1 - r2)] : m.k < 0 ? [(2 * u) / (1 - r2), (2 * v) / (1 - r2), (1 + r2) / (1 - r2)] : [u, v, 1];
  return [0, 3, 6].map((i) => move[i] * p[0] + move[i + 1] * p[1] + move[i + 2] * p[2]) as unknown as Vec;
}
/** The motion of the hyperboloid that slides its lowest point by (x, y), measured in the disc. */
export function slide(x: number, y: number): number[] {
  const r = Math.min(0.96, Math.hypot(x, y));
  if (r < 1e-9) return [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const [ux, uy] = [x / Math.hypot(x, y), y / Math.hypot(x, y)];
  const ch = (1 + r * r) / (1 - r * r);
  const sh = (2 * r) / (1 - r * r);
  return [1 + (ch - 1) * ux * ux, (ch - 1) * ux * uy, sh * ux, (ch - 1) * ux * uy, 1 + (ch - 1) * uy * uy, sh * uy, sh * ux, sh * uy, ch];
}
