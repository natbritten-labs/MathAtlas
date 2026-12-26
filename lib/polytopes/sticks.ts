/** Solids made by adding sticks: zonotopes, and the boxes that fill them. */
import { orderLoop } from './hull';
import { add, cross, dot, norm, scale, type Vec } from './vec';

const SMALL = 1e-9;
/** The faces of the sum of some sticks, each stick a segment from the origin. Parallel sticks are not allowed. */
export function sumOfSticks(sticks: readonly Vec[]): number[][][] {
  const n = sticks.length;
  const total = (keep: (m: number) => boolean) => sticks.reduce<number[]>((s, v, m) => (keep(m) ? add(s, v) : s), [0, 0, 0]);
  if (n === 0) return [];
  const out: number[][][] = [];
  const done: Vec[] = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const z = cross(sticks[i], sticks[j]);
    const l = norm(z);
    if (l < SMALL) continue;
    const up = scale(z, 1 / l);
    if (done.some((d) => Math.abs(Math.abs(dot(d, up)) - 1) < SMALL)) continue;
    done.push(up);
    const flat = sticks.map((_, m) => m).filter((m) => Math.abs(dot(up, sticks[m])) < SMALL * norm(sticks[m]) + 1e-12);
    for (const s of flat.length === n ? [1] : [1, -1]) {
      const base = total((m) => !flat.includes(m) && s * dot(up, sticks[m]) > 0);
      // The face is a sum of sticks in one plane: walk round it, one direction at a time.
      const pts: number[][] = [];
      for (const e of flat) for (const side of [1, -1]) {
        const out2 = scale(cross(up, sticks[e]), side);
        const from = flat.reduce<number[]>((p, m) => (m !== e && dot(out2, sticks[m]) > 0 ? add(p, sticks[m]) : p), base);
        pts.push(from, add(from, sticks[e]));
      }
      const corners = pts.filter((p, a) => !pts.slice(0, a).some((q) => norm(add(p, scale(q, -1))) < 1e-7));
      out.push(orderLoop(corners, corners.map((_, a) => a), scale(up, s)).map((a) => corners[a]));
    }
  }
  return out;
}
export interface Box {
  base: number[];
  /** The three sticks it is made of, in order; the last one is the one whose adding made the box. */
  sticks: [number, number, number];
  volume: number;
}
/**
 * The same solid as a pile of boxes, one for every three sticks that do not lie in one plane. Adding a stick
 * pushes the faces that look its way outwards, and each of them sweeps out a box.
 */
export function boxesOf(sticks: readonly Vec[]): Box[] {
  const out: Box[] = [];
  for (let k = 2; k < sticks.length; k++) for (let j = 1; j < k; j++) for (let i = 0; i < j; i++) {
    const z = cross(sticks[i], sticks[j]);
    const d = dot(z, sticks[k]);
    if (Math.abs(d) < SMALL) continue;
    const up = scale(z, Math.sign(d));
    let base: number[] = [0, 0, 0];
    // The side of stick i, in the plane of i and j, on which stick j lies.
    const across = cross(z, sticks[i]);
    for (let m = 0; m < k; m++) {
      if (m === i || m === j) continue;
      const h = dot(up, sticks[m]);
      if (Math.abs(h) < SMALL ? m < j && dot(across, sticks[m]) > 0 : h > 0) base = add(base, sticks[m]);
    }
    out.push({ base, sticks: [i, j, k], volume: Math.abs(d) });
  }
  return out;
}
/** The six faces of a box. */
export function boxFaces(b: Box, sticks: readonly Vec[]): number[][][] {
  const e = b.sticks.map((i) => sticks[i]);
  return [0, 1, 2].flatMap((k) => [0, 1].map((top) => {
    const [p, q] = [e[(k + 1) % 3], e[(k + 2) % 3]];
    const o = top ? add(b.base, e[k]) : b.base;
    return [o, add(o, p), add(add(o, p), q), add(o, q)].map((v) => v.slice());
  }));
}
/** Sticks along axes of symmetry. */
const G = (1 + Math.sqrt(5)) / 2;
export const BUNDLES: { id: string; name: string; sticks: number[][]; made: string }[] = [
  { id: 'cube', name: 'Three, square to each other', sticks: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], made: 'a cube' },
  { id: 'rhombic', name: 'Four, to a cube’s corners', sticks: [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]], made: 'the rhombic dodecahedron' },
  { id: 'swap', name: 'Six, along a tetrahedron’s edges', sticks: [[1, 1, 0], [1, -1, 0], [0, 1, 1], [0, 1, -1], [1, 0, 1], [1, 0, -1]], made: 'the truncated octahedron' },
  { id: 'thirty', name: 'Six, to an icosahedron’s corners', sticks: [[0, 1, G], [0, 1, -G], [1, G, 0], [1, -G, 0], [G, 0, 1], [G, 0, -1]], made: 'the rhombic triacontahedron' },
];
