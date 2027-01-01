/**
 * Equations on a closed curved surface. The surface is made of triangles, and the Laplacian on it is the one with cotangent weights: what flows
 * between two points depends on the shape of the two triangles they share, so lengths and areas are those of the surface itself. There is no flat
 * map of the skin and hence no seam.
 */
import type { Mix } from './patterns';

/** Negative inside, and near the surface about the distance from it */
export type Shape = (x: number, y: number, z: number) => number;
type V3 = readonly [number, number, number];

export interface Surface {
  points: Float32Array;
  triangles: Uint32Array;
}
/** How each point hangs together with its neighbours */
export interface Links {
  /** Where each point’s list begins in `near` and `weight`, and one more for the end */
  start: Int32Array;
  near: Int32Array;
  /** Cotangent weight over the area that belongs to the point */
  weight: Float32Array;
  area: Float32Array;
  /** No ripple on the surface has a larger −Δ than this */
  stiffest: number;
}

export function slopeOf(shape: Shape, x: number, y: number, z: number): [number, number, number] {
  const e = 2e-3;
  const [a, b, c, d] = [shape(x + e, y - e, z - e), shape(x - e, y - e, z + e), shape(x - e, y + e, z - e), shape(x + e, y + e, z + e)];
  const [gx, gy, gz] = [a - b - c + d, -a - b + c + d, -a + b - c + d];
  const l = Math.hypot(gx, gy, gz) || 1;
  return [gx / l, gy / l, gz / l];
}

/** The corners at the two ends of each side of a cube. Bits 1, 2 and 4 of a corner say whether it lies to the right, up and in front. */
const SIDES: [number, number][] = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
/** The faces of a cube: their corners in order, and the side from each corner to the next */
const FACES: [number[], number[]][] = [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]].map((corners) => [
  corners, corners.map((c, i) => SIDES.findIndex(([p, q]) => Math.min(c, corners[(i + 1) % 4]) === p && Math.max(c, corners[(i + 1) % 4]) === q)),
]);
const merge = (sheet: Int8Array, a: number, b: number) => { const [to, from] = [sheet[a], sheet[b]]; for (let e = 0; e < 12; e++) if (sheet[e] === from) sheet[e] = to; };

/**
 * The surface of a shape as triangles about `h` across. One point is put in every small cube that the surface passes through, drawn on to the surface,
 * and evened out. Only cubes near the surface are looked at.
 */
export function meshOf(shape: Shape, low: V3, high: V3, h: number, rounds = 6): Surface {
  const BLOCK = 6;
  const [nx, ny, nz] = [0, 1, 2].map((k) => Math.ceil((high[k] - low[k]) / h / BLOCK) * BLOCK + 1);
  const value = new Float32Array(nx * ny * nz).fill(NaN);
  const id = (i: number, j: number, k: number) => (k * ny + j) * nx + i;
  const blocks: V3[] = [];
  const reach = BLOCK * h * 1.5;
  for (let k = 0; k < nz - 1; k += BLOCK)
    for (let j = 0; j < ny - 1; j += BLOCK)
      for (let i = 0; i < nx - 1; i += BLOCK) {
        const m = BLOCK / 2;
        if (Math.abs(shape(low[0] + (i + m) * h, low[1] + (j + m) * h, low[2] + (k + m) * h)) < reach) blocks.push([i, j, k]);
      }
  const cube = new Int32Array(value.length).fill(-1);
  const at: number[] = [];
  const cells: number[] = [];
  /** For each such cube, which point each of its twelve sides belongs to */
  const owner: number[] = [];
  const signs = new Float64Array(8);
  const sheet = new Int8Array(12);
  for (const [bi, bj, bk] of blocks) {
    for (let k = bk; k <= bk + BLOCK; k++)
      for (let j = bj; j <= bj + BLOCK; j++)
        for (let i = bi; i <= bi + BLOCK; i++) {
          const c = id(i, j, k);
          if (value[c] !== value[c]) value[c] = shape(low[0] + i * h, low[1] + j * h, low[2] + k * h);
        }
    for (let k = bk; k < bk + BLOCK; k++)
      for (let j = bj; j < bj + BLOCK; j++)
        for (let i = bi; i < bi + BLOCK; i++) {
          let inside = 0;
          for (let c = 0; c < 8; c++) if ((signs[c] = value[id(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))]) < 0) inside++;
          if (!inside || inside === 8) continue;
          const c = id(i, j, k);
          cube[c] = cells.length;
          cells.push(c);
          // Two sheets of skin may pass through one cube. Each gets a point of its own, or the surface would touch itself there.
          SIDES.forEach(([p, q], e) => { sheet[e] = signs[p] < 0 !== signs[q] < 0 ? e : -1; });
          for (const [corners, sides] of FACES) {
            const cut = sides.filter((e) => sheet[e] >= 0);
            if (cut.length === 2) merge(sheet, cut[0], cut[1]);
            // With all four sides cut, the two that meet at an inner corner belong together
            else if (cut.length === 4) corners.forEach((corner, e) => { if (signs[corner] < 0) merge(sheet, sides[(e + 3) % 4], sides[e]); });
          }
          const first = at.length / 3;
          const seen: number[] = [];
          for (let e = 0; e < 12; e++) if (sheet[e] >= 0 && !seen.includes(sheet[e])) seen.push(sheet[e]);
          for (const one of seen) {
            let [sx, sy, sz, many] = [0, 0, 0, 0];
            SIDES.forEach(([p, q], e) => {
              if (sheet[e] !== one) return;
              const t = signs[p] / (signs[p] - signs[q]);
              sx += (p & 1) + t * ((q & 1) - (p & 1));
              sy += ((p >> 1) & 1) + t * (((q >> 1) & 1) - ((p >> 1) & 1));
              sz += (p >> 2) + t * ((q >> 2) - (p >> 2));
              many++;
            });
            at.push(low[0] + (i + sx / many) * h, low[1] + (j + sy / many) * h, low[2] + (k + sz / many) * h);
          }
          for (let e = 0; e < 12; e++) owner.push(sheet[e] < 0 ? -1 : first + seen.indexOf(sheet[e]));
        }
  }
  const faces: number[] = [];
  /** The four cubes about one cut side of the grid, each with the number that the side has there */
  const quad = (turned: boolean, ...about: [cell: number, side: number][]) => {
    const [a, b, c, d] = about.map(([cell, side]) => (cube[cell] < 0 ? -1 : owner[12 * cube[cell] + side]));
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (turned) faces.push(a, d, c, a, c, b);
    else faces.push(a, b, c, a, c, d);
  };
  const [dy, dz] = [nx, nx * ny];
  for (const c of cells) {
    const inside = value[c] < 0;
    if (inside !== value[c + 1] < 0) quad(!inside, [c - dy - dz, 3], [c - dz, 2], [c, 0], [c - dy, 1]);
    if (inside !== value[c + dy] < 0) quad(!inside, [c - 1 - dz, 7], [c - 1, 5], [c, 4], [c - dz, 6]);
    if (inside !== value[c + dz] < 0) quad(!inside, [c - 1 - dy, 11], [c - dy, 10], [c, 8], [c - 1, 9]);
  }
  const points = Float32Array.from(at);
  const triangles = Uint32Array.from(faces);
  const n = points.length / 3;
  const sum = new Float32Array(points.length);
  const count = new Uint8Array(n);
  for (let round = 0; round <= rounds; round++) {
    if (round) {
      if (round % 3 === 1) flip({ points, triangles });
      sum.fill(0);
      count.fill(0);
      for (let f = 0; f < triangles.length; f += 3)
        for (let e = 0; e < 3; e++) {
          const [a, b] = [triangles[f + e], triangles[f + ((e + 1) % 3)]];
          for (let k = 0; k < 3; k++) sum[3 * a + k] += points[3 * b + k];
          count[a]++;
        }
      for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) points[3 * i + k] += 0.7 * (sum[3 * i + k] / count[i] - points[3 * i + k]);
    }
    for (let i = 0; i < n; i++) {
      const [x, y, z] = [points[3 * i], points[3 * i + 1], points[3 * i + 2]];
      const d = Math.max(-h, Math.min(h, shape(x, y, z)));
      const g = slopeOf(shape, x, y, z);
      for (let k = 0; k < 3; k++) points[3 * i + k] -= d * g[k];
    }
  }
  return { points, triangles };
}

/** For each side of each triangle, the same side seen from the triangle next to it */
export function twins(triangles: Uint32Array, n: number): Int32Array {
  const head = new Int32Array(n).fill(-1);
  const next = new Int32Array(triangles.length);
  const other = (e: number) => triangles[e - (e % 3) + ((e + 1) % 3)];
  for (let e = 0; e < triangles.length; e++) {
    next[e] = head[triangles[e]];
    head[triangles[e]] = e;
  }
  return Int32Array.from(triangles, (from, e) => {
    for (let o = head[other(e)]; o >= 0; o = next[o]) if (other(o) === from) return o;
    return -1;
  });
}

/** The cotangent of the corner opposite side `e` */
function cotangent({ points: p, triangles: t }: Surface, e: number): number {
  const f = e - (e % 3);
  const [a, b, c] = [3 * t[e], 3 * t[f + ((e + 1) % 3)], 3 * t[f + ((e + 2) % 3)]];
  const [ux, uy, uz] = [p[a] - p[c], p[a + 1] - p[c + 1], p[a + 2] - p[c + 2]];
  const [vx, vy, vz] = [p[b] - p[c], p[b + 1] - p[c + 1], p[b + 2] - p[c + 2]];
  const c2 = (ux * vx + uy * vy + uz * vz) / Math.max(1e-12, Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx));
  // A handful of slivers stay, and must not outweigh everything else
  return Math.max(-8, Math.min(8, c2));
}

/** Turns sides round until nearly every one has a cotangent weight that is not negative (Delaunay’s condition) */
export function flip(s: Surface): void {
  const t = s.triangles;
  const n = s.points.length / 3;
  const twin = twins(t, n);
  const valence = new Uint8Array(n);
  for (const i of t) valence[i]++;
  const turn = (e: number) => e - (e % 3) + ((e + 1) % 3);
  const back = (e: number) => e - (e % 3) + ((e + 2) % 3);
  for (let round = 0; round < 8; round++) {
    let turned = 0;
    for (let e = 0; e < t.length; e++) {
      const o = twin[e];
      if (o < e || cotangent(s, e) + cotangent(s, o) > -1e-3) continue;
      const [a, b, c, d] = [t[e], t[o], t[back(e)], t[back(o)]];
      if (valence[a] < 5 || valence[b] < 5 || valence[c] > 8 || valence[d] > 8) continue;
      // Two points must not be joined twice
      let joined = false;
      for (let w = back(e), i = 0; i < 12 && !joined; i++) { joined = t[turn(w)] === d || t[back(w)] === d; w = turn(twin[w]); if (w === back(e)) break; }
      if (joined) continue;
      const [p, q] = [back(e), back(o)];
      const [tp, tq] = [twin[p], twin[q]];
      // abc and bad become cdb and dca
      t[e] = d;
      t[o] = c;
      twin[e] = tq; twin[tq] = e;
      twin[o] = tp; twin[tp] = o;
      twin[p] = q; twin[q] = p;
      valence[a]--; valence[b]--; valence[c]++; valence[d]++;
      turned++;
    }
    if (!turned) break;
  }
}

/** The Laplacian of a closed surface */
export function linksOf(s: Surface): Links {
  const { points, triangles: t } = s;
  const n = points.length / 3;
  const twin = twins(t, n);
  const area = new Float32Array(n);
  for (let f = 0; f < t.length; f += 3) {
    const [a, b, c] = [3 * t[f], 3 * t[f + 1], 3 * t[f + 2]];
    const [ux, uy, uz] = [points[b] - points[a], points[b + 1] - points[a + 1], points[b + 2] - points[a + 2]];
    const [vx, vy, vz] = [points[c] - points[a], points[c + 1] - points[a + 1], points[c + 2] - points[a + 2]];
    const third = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 6;
    for (let e = 0; e < 3; e++) area[t[f + e]] += third;
  }
  const start = new Int32Array(n + 1);
  for (const i of t) start[i + 1]++;
  for (let i = 0; i < n; i++) start[i + 1] += start[i];
  const fill = start.slice(0, n);
  const near = new Int32Array(t.length);
  const weight = new Float32Array(t.length);
  const pull = new Float32Array(n);
  for (let e = 0; e < t.length; e++) {
    const i = t[e];
    // The few sides that could not be turned would count slightly below nothing. They count as nothing, in both directions.
    const w = Math.max(0, (cotangent(s, e) + cotangent(s, twin[e])) / 2);
    near[fill[i]] = t[e - (e % 3) + ((e + 1) % 3)];
    weight[fill[i]++] = w;
    pull[i] += w;
  }
  // A point with very little area would need steps much shorter than all the rest. It counts as a little larger than it is.
  const usual = Float32Array.from(pull, (w, i) => w / area[i]).sort()[n >> 1];
  for (let i = 0; i < n; i++) {
    area[i] = Math.max(area[i], pull[i] / (1.4 * usual));
    for (let k = start[i]; k < start[i + 1]; k++) weight[k] /= area[i];
  }
  const links = { start, near, weight, area, stiffest: 0 };
  // The stiffest ripple comes out on top if the Laplacian is used again and again. It is found a little too low, so some is added.
  let u = Float32Array.from({ length: n }, (_, i) => ((i * 7919) % 101) / 50 - 1);
  let bend = new Float32Array(n);
  for (let round = 0; round < 60; round++) {
    laplacian(links, u, bend);
    links.stiffest = bend.reduce((top, x) => Math.max(top, Math.abs(x)), 0);
    for (let i = 0; i < n; i++) bend[i] /= links.stiffest;
    [u, bend] = [bend, u];
  }
  links.stiffest *= 1.08;
  return links;
}

/** Δu at every point */
export function laplacian(l: Links, u: ArrayLike<number>, out: Float32Array | Float64Array): void {
  for (let i = 0; i < out.length; i++) {
    let sum = 0;
    for (let k = l.start[i]; k < l.start[i + 1]; k++) sum += l.weight[k] * (u[l.near[k]] - u[i]);
    out[i] = sum;
  }
}

/** Crest to crest of the ripples that fill a picture on the surface: 2π/k, where k² is the mean of −Δ weighted by the picture’s own power */
export function spacingOn(l: Links, u: ArrayLike<number>): number {
  const n = l.area.length;
  const bend = new Float64Array(n);
  laplacian(l, u, bend);
  let [total, mean] = [0, 0];
  for (let i = 0; i < n; i++) { total += l.area[i]; mean += l.area[i] * u[i]; }
  mean /= total;
  let [up, down] = [0, 0];
  for (let i = 0; i < n; i++) { up -= l.area[i] * (u[i] - mean) * bend[i]; down += l.area[i] * (u[i] - mean) ** 2; }
  return 2 * Math.PI * Math.sqrt(down / up);
}

/** Schnakenberg’s mixture, with the partner spreading twenty times as fast: three mixtures that end in different coats */
export type Coat = 'spots' | 'both' | 'stripes' | 'labyrinth';
export const COATS: Record<Coat, Mix> = {
  spots: { a: 0.1, b: 0.9, d: 20 },
  both: { a: 0.05, b: 1.4, d: 20 },
  stripes: { a: 0.02, b: 1.58, d: 20 },
  labyrinth: { a: 0.02, b: 1.7, d: 20 },
};
