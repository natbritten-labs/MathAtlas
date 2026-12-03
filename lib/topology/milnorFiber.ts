/**
 * The Milnor fibration of a torus knot.
 *
 * On the unit 3-sphere |z|² + |w|² = 1 in C², the polynomial f(z, w) = z^p + w^q
 * vanishes exactly on the (p, q) torus knot K. Away from K, the angle
 * θ = arg f(z, w) is a map S³ − K → S¹, and Milnor showed it is a fibration:
 * each fiber F_θ = {arg f = θ} is a Seifert surface for K, of genus
 * (p − 1)(q − 1)/2.
 *
 * The circle action (z, w) ↦ (e^{iqφ} z, e^{ipφ} w) multiplies f by e^{ipqφ},
 * so it carries F_θ onto F_{θ + pqφ}. One full turn of the pages (θ: 0 → 2π)
 * is φ = 2π/(pq); it brings F_0 back to itself by the monodromy, a periodic
 * map of order pq.
 *
 * We draw S³ in R³ by stereographic projection from the point
 * N = (0, e^{iπ/q}), where f = −1, so the page F_0 stays bounded.
 */

import { edgeTable as EDGE_TABLE, triTable as TRI_TABLE } from 'three/examples/jsm/objects/MarchingCubes.js';

// The bundled type declarations describe these flat lookup tables wrongly.
const edgeTable = EDGE_TABLE as unknown as Int32Array;
const triTable = TRI_TABLE as unknown as Int32Array;

export interface TorusKnotType {
  p: number;
  q: number;
}

/** Genus of the fiber (= genus of the torus knot T(p, q)). */
export const fiberGenus = ({ p, q }: TorusKnotType) => ((p - 1) * (q - 1)) / 2;

/** Order of the monodromy. */
export const monodromyOrder = ({ p, q }: TorusKnotType) => p * q;

type C = [number, number];

function cpow([re, im]: C, n: number): C {
  let r: C = [1, 0];
  for (let k = 0; k < n; k++) r = [r[0] * re - r[1] * im, r[0] * im + r[1] * re];
  return r;
}

/** Point of R³ → (z, w) on S³ (inverse stereographic projection from N). */
export function toSphere(x: number, y: number, zc: number, q: number): [C, C] {
  const r2 = x * x + y * y + zc * zc;
  const d = r2 + 1;
  const u1 = (2 * x) / d;
  const u2 = (2 * y) / d;
  const u3 = (2 * zc) / d;
  const u4 = (r2 - 1) / d;
  const a = Math.PI / q;
  // w = e^{ia}(u4 + i u3), so the pole u4 = 1 sits at w = e^{iπ/q}.
  const w: C = [Math.cos(a) * u4 - Math.sin(a) * u3, Math.sin(a) * u4 + Math.cos(a) * u3];
  return [[u1, u2], w];
}

/** (z, w) on S³ → R³ (stereographic projection from N). */
export function fromSphere(z: C, w: C, q: number, out: number[] | Float32Array, offset = 0) {
  const a = Math.PI / q;
  // u4 + i u3 = e^{−ia} w
  const u4 = Math.cos(a) * w[0] + Math.sin(a) * w[1];
  const u3 = -Math.sin(a) * w[0] + Math.cos(a) * w[1];
  const k = 1 / Math.max(1e-6, 1 - u4);
  out[offset] = z[0] * k;
  out[offset + 1] = z[1] * k;
  out[offset + 2] = u3 * k;
}

export function milnorF(z: C, w: C, { p, q }: TorusKnotType): C {
  const a = cpow(z, p);
  const b = cpow(w, q);
  return [a[0] + b[0], a[1] + b[1]];
}

/**
 * Applies the circle action by angle φ to points of R³ (in place into `out`).
 * It turns the pages of the open book by θ = pqφ.
 */
export function rotatePages(src: Float32Array, out: Float32Array, phi: number, knot: TorusKnotType) {
  const cz = Math.cos(knot.q * phi);
  const sz = Math.sin(knot.q * phi);
  const cw = Math.cos(knot.p * phi);
  const sw = Math.sin(knot.p * phi);
  for (let i = 0; i < src.length; i += 3) {
    const [z, w] = toSphere(src[i], src[i + 1], src[i + 2], knot.q);
    fromSphere(
      [cz * z[0] - sz * z[1], sz * z[0] + cz * z[1]],
      [cw * w[0] - sw * w[1], sw * w[0] + cw * w[1]],
      knot.q,
      out,
      i,
    );
  }
}

/** The torus knot K = {f = 0} ∩ S³, projected to R³, as a closed polyline. */
export function torusKnotCurve(knot: TorusKnotType, samples = 400): Float32Array {
  const { p, q } = knot;
  // |z| = a, |w| = b with a^p = b^q and a² + b² = 1: solve by bisection.
  let lo = 0;
  let hi = 1;
  for (let k = 0; k < 60; k++) {
    const a = (lo + hi) / 2;
    const b = Math.sqrt(1 - a * a);
    if (a ** p < b ** q) lo = a;
    else hi = a;
  }
  const a = (lo + hi) / 2;
  const b = Math.sqrt(1 - a * a);
  const out = new Float32Array(samples * 3);
  for (let i = 0; i < samples; i++) {
    const s = (2 * Math.PI * i) / samples;
    // z^p = a^p e^{ipqs}, w^q = b^q e^{ipqs + iπ} = −z^p.
    const z: C = [a * Math.cos(q * s), a * Math.sin(q * s)];
    const w: C = [b * Math.cos(p * s + Math.PI / q), b * Math.sin(p * s + Math.PI / q)];
    fromSphere(z, w, q, out, 3 * i);
  }
  return out;
}

export interface FiberMesh {
  positions: Float32Array;
  indices: Uint32Array;
}

/**
 * The page F_0 = {Im f = 0, Re f > 0} as a triangle mesh, by marching cubes on
 * sin(arg f) over a cube of half-width `half` sampled `n` times per side.
 */
export function fiberMesh(knot: TorusKnotType, n = 64, half = 2.2): FiberMesh {
  const N = n + 1;
  const h = (2 * half) / n;
  const im = new Float32Array(N * N * N);
  const idx = (i: number, j: number, k: number) => (k * N + j) * N + i;
  for (let k = 0; k < N; k++) {
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const [z, w] = toSphere(-half + i * h, -half + j * h, -half + k * h, knot.q);
        // sin(arg f) rather than Im f: same zero set, but it interpolates far
        // more accurately close to the knot, where |f| is small.
        const f = milnorF(z, w, knot);
        im[idx(i, j, k)] = f[1] / (Math.hypot(f[0], f[1]) + 1e-12);
      }
    }
  }
  const corner = [
    [0, 0, 0],
    [1, 0, 0],
    [1, 1, 0],
    [0, 1, 0],
    [0, 0, 1],
    [1, 0, 1],
    [1, 1, 1],
    [0, 1, 1],
  ];
  const edgeCorners = [
    [0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7],
  ];
  const positions: number[] = [];
  const indices: number[] = [];
  const cache = new Map<number, number>();
  const vertexOn = (i: number, j: number, k: number, e: number): number => {
    const [ca, cb] = edgeCorners[e];
    const A = corner[ca];
    const B = corner[cb];
    const ia = idx(i + A[0], j + A[1], k + A[2]);
    const ib = idx(i + B[0], j + B[1], k + B[2]);
    const key = Math.min(ia, ib) * N * N * N + Math.max(ia, ib);
    const hit = cache.get(key);
    if (hit !== undefined) return hit;
    const va = im[ia];
    const vb = im[ib];
    const t = va === vb ? 0.5 : va / (va - vb);
    positions.push(
      -half + (i + A[0] + t * (B[0] - A[0])) * h,
      -half + (j + A[1] + t * (B[1] - A[1])) * h,
      -half + (k + A[2] + t * (B[2] - A[2])) * h,
    );
    const id = positions.length / 3 - 1;
    cache.set(key, id);
    return id;
  };
  for (let k = 0; k < n; k++) {
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        let cube = 0;
        for (let c = 0; c < 8; c++) {
          if (im[idx(i + corner[c][0], j + corner[c][1], k + corner[c][2])] < 0) cube |= 1 << c;
        }
        if (edgeTable[cube] === 0) continue;
        for (let t = 0; triTable[cube * 16 + t] !== -1; t += 3) {
          indices.push(
            vertexOn(i, j, k, triTable[cube * 16 + t]),
            vertexOn(i, j, k, triTable[cube * 16 + t + 1]),
            vertexOn(i, j, k, triTable[cube * 16 + t + 2]),
          );
        }
      }
    }
  }
  // Keep the half of {Im f = 0} where Re f > 0: that is the page F_0.
  const re = (v: number) => {
    const [z, w] = toSphere(positions[3 * v], positions[3 * v + 1], positions[3 * v + 2], knot.q);
    return milnorF(z, w, knot)[0];
  };
  const reCache = new Map<number, number>();
  const reAt = (v: number) => {
    let r = reCache.get(v);
    if (r === undefined) {
      r = re(v);
      reCache.set(v, r);
    }
    return r;
  };
  // Clip each triangle along Re f = 0, so the page ends cleanly at the knot.
  const kept: number[] = [];
  const cutCache = new Map<number, number>();
  const cut = (a: number, b: number): number => {
    const key = Math.min(a, b) * 1e7 + Math.max(a, b);
    const hit = cutCache.get(key);
    if (hit !== undefined) return hit;
    const ra = reAt(a);
    const rb = reAt(b);
    const t = ra / (ra - rb);
    positions.push(
      positions[3 * a] + t * (positions[3 * b] - positions[3 * a]),
      positions[3 * a + 1] + t * (positions[3 * b + 1] - positions[3 * a + 1]),
      positions[3 * a + 2] + t * (positions[3 * b + 2] - positions[3 * a + 2]),
    );
    const id = positions.length / 3 - 1;
    reCache.set(id, 0);
    cutCache.set(key, id);
    return id;
  };
  for (let t = 0; t < indices.length; t += 3) {
    const tri = [indices[t], indices[t + 1], indices[t + 2]];
    const inside = tri.map((v) => reAt(v) > 0);
    const count = inside.filter(Boolean).length;
    if (count === 3) kept.push(...tri);
    else if (count === 1 || count === 2) {
      // Rotate so the odd vertex comes first, keeping the winding.
      const odd = inside.findIndex((x) => (count === 1 ? x : !x));
      const [a, b, c] = [tri[odd], tri[(odd + 1) % 3], tri[(odd + 2) % 3]];
      const ab = cut(a, b);
      const ac = cut(a, c);
      if (count === 1) kept.push(a, ab, ac);
      else kept.push(ab, b, c, ab, c, ac);
    }
  }
  // Compact the vertex list.
  const remap = new Map<number, number>();
  const outPos: number[] = [];
  const outIdx = kept.map((v) => {
    let m = remap.get(v);
    if (m === undefined) {
      m = outPos.length / 3;
      remap.set(v, m);
      outPos.push(positions[3 * v], positions[3 * v + 1], positions[3 * v + 2]);
    }
    return m;
  });
  return { positions: new Float32Array(outPos), indices: new Uint32Array(outIdx) };
}
