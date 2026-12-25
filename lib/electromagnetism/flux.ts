/** Flux through closed surfaces made of triangles, by the exact solid angle each triangle fills. */
import { EPS0, K_E } from './constants';
import { cross, dot, sub, type V3 } from './vec';

/** Signed solid angle of a triangle seen from p (Van Oosterom and Strackee, 1983). */
export function solidAngle(a0: V3, b0: V3, c0: V3, p: V3): number {
  const a = sub(a0, p);
  const b = sub(b0, p);
  const c = sub(c0, p);
  const la = Math.hypot(...a);
  const lb = Math.hypot(...b);
  const lc = Math.hypot(...c);
  return 2 * Math.atan2(dot(a, cross(b, c)), la * lb * lc + dot(a, b) * lc + dot(b, c) * la + dot(c, a) * lb);
}

export interface Mesh {
  /** xyz of each vertex. */
  vertices: Float32Array;
  triangles: Uint32Array;
}

/** A sphere of `detail` subdivisions of an icosahedron, every vertex at radius 1. */
export function icosphere(detail: number): Mesh {
  const t = (1 + Math.sqrt(5)) / 2;
  let v: V3[] = ([[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]] as V3[]).map((p) => {
    const l = Math.hypot(...p);
    return [p[0] / l, p[1] / l, p[2] / l];
  });
  let f: V3[] = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let d = 0; d < detail; d++) {
    const cache = new Map<string, number>();
    v = [...v];
    const mid = (a: number, b: number) => {
      const key = a < b ? `${a},${b}` : `${b},${a}`;
      const have = cache.get(key);
      if (have !== undefined) return have;
      const m: V3 = [v[a][0] + v[b][0], v[a][1] + v[b][1], v[a][2] + v[b][2]];
      const l = Math.hypot(...m);
      v.push([m[0] / l, m[1] / l, m[2] / l]);
      cache.set(key, v.length - 1);
      return v.length - 1;
    };
    f = f.flatMap(([a, b, c]) => {
      const x = mid(a, b);
      const y = mid(b, c);
      const z = mid(c, a);
      return [[a, x, z], [b, y, x], [c, z, y], [x, y, z]] as V3[];
    });
  }
  return { vertices: Float32Array.from(v.flat()), triangles: Uint32Array.from(f.flat()) };
}

/** Each triangle's share of the flux Σ q Ω / 4πε₀ (V·m, for charges in C). `out` gets E·n averaged over the triangle. */
export function meshFlux(mesh: Mesh, charges: readonly { p: V3; q: number }[], out?: Float32Array): { total: number; outward: number; inward: number } {
  const { vertices: v, triangles: t } = mesh;
  const at = (i: number): V3 => [v[3 * i], v[3 * i + 1], v[3 * i + 2]];
  let outward = 0;
  let inward = 0;
  for (let k = 0; k < t.length; k += 3) {
    const a = at(t[k]);
    const b = at(t[k + 1]);
    const c = at(t[k + 2]);
    let flux = 0;
    for (const ch of charges) flux += K_E * ch.q * solidAngle(a, b, c, ch.p);
    if (flux > 0) outward += flux;
    else inward += flux;
    if (out) {
      const area = Math.hypot(...cross(sub(b, a), sub(c, a))) / 2;
      out[k / 3] = area > 0 ? flux / area : 0;
    }
  }
  return { total: outward + inward, outward, inward };
}

/** Charge inside the surface according to Gauss: ε₀ times the flux. */
export const enclosed = (flux: number) => EPS0 * flux;
