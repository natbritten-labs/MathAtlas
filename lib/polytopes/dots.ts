/** Counting whole-number points in shapes, exactly. */
import { facets } from './hull';
import type { P2 } from './flat';

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
/** Twice the area of a polygon with whole-number corners, always a whole number. */
export const twiceArea = (p: readonly P2[]): number => Math.abs(p.reduce((s, [x, y], i) => s + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * y, 0));
/** Whole-number points on the border. */
export const borderDots = (p: readonly P2[]): number => p.reduce((s, [x, y], i) => s + gcd(p[(i + 1) % p.length][0] - x, p[(i + 1) % p.length][1] - y), 0);
/** Every whole-number point of a polygon, one by one: on the border or strictly inside. Works for dented shapes too. */
export function dotsOf(p: readonly P2[]): { inside: P2[]; border: P2[] } {
  const [xs, ys] = [p.map((q) => q[0]), p.map((q) => q[1])];
  const inside: P2[] = [];
  const border: P2[] = [];
  for (let y = Math.min(...ys); y <= Math.max(...ys); y++) for (let x = Math.min(...xs); x <= Math.max(...xs); x++) {
    let on = false;
    let odd = false;
    p.forEach(([ax, ay], i) => {
      const [bx, by] = p[(i + 1) % p.length];
      const z = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
      if (z === 0 && Math.min(ax, bx) <= x && x <= Math.max(ax, bx) && Math.min(ay, by) <= y && y <= Math.max(ay, by)) on = true;
      if (ay > y !== by > y && (z > 0) === by > ay) odd = !odd;
    });
    if (on) border.push([x, y]);
    else if (odd) inside.push([x, y]);
  }
  return { inside, border };
}

/** Walls of a lattice polytope in whole numbers: normal·x ≤ offset. */
export function wholeWalls(points: readonly (readonly number[])[]): { normal: number[]; offset: number }[] {
  return facets(points).map(({ corners }) => {
    // The normal through three corners, from whole numbers only, then made as short as it can be.
    const [a, ...rest] = corners.map((i) => points[i]);
    for (let i = 0; i < rest.length; i++) for (let j = i + 1; j < rest.length; j++) {
      const [u, v] = [rest[i].map((x, k) => x - a[k]), rest[j].map((x, k) => x - a[k])];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const g = n.reduce((s, x) => gcd(s, x), 0);
      if (!g) continue;
      let normal = n.map((x) => x / g);
      let offset = normal.reduce((s, x, k) => s + x * a[k], 0);
      if (points.some((p) => normal.reduce((s, x, k) => s + x * p[k], 0) > offset)) {
        normal = normal.map((x) => -x);
        offset = -offset;
      }
      return { normal, offset };
    }
    return { normal: [0, 0, 0], offset: 0 };
  });
}
/** Whole-number points in the shape blown up `times` times, all of them and those strictly inside. `list` collects up to `keep`. */
export function countDots(points: readonly (readonly number[])[], times: number, keep = 0): { all: number; inner: number; list: { at: number[]; inner: boolean }[] } {
  const list: { at: number[]; inner: boolean }[] = [];
  if (times === 0) return { all: 1, inner: 0, list: keep ? [{ at: [0, 0, 0], inner: false }] : [] };
  const walls = wholeWalls(points);
  const range = [0, 1].map((k) => [Math.min(...points.map((p) => p[k])) * times, Math.max(...points.map((p) => p[k])) * times]);
  const zs = [Math.min(...points.map((p) => p[2])) * times, Math.max(...points.map((p) => p[2])) * times];
  let [all, inner] = [0, 0];
  for (let x = range[0][0]; x <= range[0][1]; x++) for (let y = range[1][0]; y <= range[1][1]; y++) {
    // Along z the shape is one stretch: find its whole-number ends, closed and open.
    let [lo, hi, lo1, hi1] = [zs[0], zs[1], zs[0], zs[1]];
    let [ok, open] = [true, true];
    for (const { normal: [a, b, c], offset } of walls) {
      const r = offset * times - a * x - b * y;
      if (c === 0) {
        if (r < 0) ok = false;
        if (r <= 0) open = false;
      } else if (c > 0) {
        hi = Math.min(hi, Math.floor(r / c));
        hi1 = Math.min(hi1, Math.ceil(r / c) - 1);
      } else {
        lo = Math.max(lo, Math.ceil(r / c));
        lo1 = Math.max(lo1, Math.floor(r / c) + 1);
      }
    }
    if (!ok || hi < lo) continue;
    all += hi - lo + 1;
    const n = open ? Math.max(0, hi1 - lo1 + 1) : 0;
    inner += n;
    for (let z = lo; z <= hi && list.length < keep; z++) list.push({ at: [x, y, z], inner: n > 0 && z >= lo1 && z <= hi1 });
  }
  return { all, inner, list };
}
export interface Fraction {
  top: number;
  bottom: number;
}
const reduceFraction = (top: number, bottom: number): Fraction => {
  const g = gcd(top, bottom) || 1;
  const s = bottom < 0 ? -1 : 1;
  return { top: (s * top) / g + 0, bottom: (s * bottom) / g };
};
/** The polynomial of degree d through whole-number values at 0, 1, …, d, with exact fractions, lowest power first. */
export function through(values: readonly number[]): Fraction[] {
  const d = values.length - 1;
  let bottom = 1;
  for (let i = 2; i <= d; i++) bottom *= i;
  const top = new Array<number>(d + 1).fill(0);
  // Newton's differences: Σ Δᵏ · t(t − 1)…(t − k + 1)/k!
  let row = values.slice();
  let falling = [1];
  let k = 1;
  for (let j = 0; j <= d; j++) {
    falling.forEach((c, i) => (top[i] += (row[0] * c * bottom) / k));
    row = row.slice(1).map((v, i) => v - row[i]);
    falling = [0, ...falling].map((c, i) => c - j * (falling[i] ?? 0));
    k *= j + 1;
  }
  return top.map((t) => reduceFraction(t, bottom));
}
/** Value at t. Exact for whole t of modest size. */
export const valueAt = (p: readonly Fraction[], t: number): number => {
  const bottom = p.reduce((b, f) => (b * f.bottom) / gcd(b, f.bottom), 1);
  return p.reduceRight((s, f) => s * t + (f.top * bottom) / f.bottom, 0) / bottom;
};
/** Reeve's tetrahedron: four corners, no other whole-number point, and a volume of height/6. */
export const reeve = (height: number): number[][] => [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, height]];

const twice = (a: P2, b: P2, c: P2) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
/**
 * A polygon with whole-number corners cut into triangles that hold no dots but their own corners. Dents are
 * allowed. First ears are cut off; then any triangle with another dot in it is split there, until none has one.
 */
export function emptyTriangles(p: readonly P2[]): [P2, P2, P2][] {
  let left = p.filter((q, i) => q[0] !== p[(i + 1) % p.length][0] || q[1] !== p[(i + 1) % p.length][1]);
  if (left.reduce((s, q, i) => s + q[0] * left[(i + 1) % left.length][1] - left[(i + 1) % left.length][0] * q[1], 0) < 0) left = left.slice().reverse();
  const work: [P2, P2, P2][] = [];
  while (left.length > 2) {
    const n = left.length;
    const i = left.findIndex((b, k) => {
      const [a, c] = [left[(k + n - 1) % n], left[(k + 1) % n]];
      if (twice(a, b, c) <= 0) return false;
      return !left.some((q) => q !== a && q !== b && q !== c && twice(a, b, q) >= 0 && twice(b, c, q) >= 0 && twice(c, a, q) >= 0);
    });
    if (i < 0) {
      // Only corners in the middle of a side are left over.
      const flat = left.findIndex((b, k) => twice(left[(k + n - 1) % n], b, left[(k + 1) % n]) === 0);
      if (flat < 0) break;
      left = left.filter((_, k) => k !== flat);
      continue;
    }
    work.push([left[(i + n - 1) % n], left[i], left[(i + 1) % n]]);
    left = left.filter((_, k) => k !== i);
  }
  const out: [P2, P2, P2][] = [];
  while (work.length) {
    const t = work.pop()!;
    if (twice(...t) === 1) {
      out.push(t);
      continue;
    }
    const d = dotsOf(t);
    const q = [...d.inside, ...d.border.filter((v) => !t.some((c) => c[0] === v[0] && c[1] === v[1]))][0];
    if (!q) break;
    for (let k = 0; k < 3; k++) {
      const s: [P2, P2, P2] = [t[k], t[(k + 1) % 3], q];
      if (twice(...s) > 0) work.push(s);
    }
  }
  return out;
}
