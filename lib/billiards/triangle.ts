/**
 * Periodic billiard paths in triangles.
 *
 * Unfolding: instead of reflecting the ball, reflect the table. A billiard
 * path becomes a straight line through a chain of mirror-image triangles, and
 * the sequence of sides it crosses (its word) decides the chain.
 *
 * A word w = (e₁, …, e_L) of even length gives a periodic path when
 * (1) the last triangle of the chain is a translate of the first — the
 *     composite of the L reflections has no rotation part — and
 * (2) some line in the direction of that translation crosses every shared
 *     side of the chain. Those lines form an open band, so periodic paths
 *     come in families of parallel neighbours.
 * Both conditions are checked exactly (up to rounding), so anything
 * `periodicFromWord` returns is a genuine periodic path, not a near miss.
 * Odd words, like Fagnano's triangle, close after being run twice.
 */

import { type Vec, cross, dot, sub } from './table';

export type Tri = [Vec, Vec, Vec];

/** Side i joins vertex i to vertex i + 1. */
export function side(tri: Tri, i: number): [Vec, Vec] {
  return [tri[i], tri[(i + 1) % 3]];
}

function reflectPoint(p: Vec, a: Vec, b: Vec): Vec {
  const e = sub(b, a);
  const t = dot(sub(p, a), e) / dot(e, e);
  const foot = { x: a.x + t * e.x, y: a.y + t * e.y };
  return { x: 2 * foot.x - p.x, y: 2 * foot.y - p.y };
}

/** Reflect a triangle across its own side i, keeping vertex labels. */
function reflectTri(tri: Tri, i: number): Tri {
  const [a, b] = side(tri, i);
  return tri.map((p) => reflectPoint(p, a, b)) as Tri;
}

/** Triangle with angles α at vertex 0 and β at vertex 1, base of length 1 along the x-axis. */
export function triangleFromAngles(alpha: number, beta: number): Tri {
  const gamma = Math.PI - alpha - beta;
  // law of sines: side opposite β is |v0 v2|
  const b = Math.sin(beta) / Math.sin(gamma);
  return [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: b * Math.cos(alpha), y: b * Math.sin(alpha) },
  ];
}

export function angles(tri: Tri): [number, number, number] {
  const ang = (i: number) => {
    const p = tri[i];
    const u = sub(tri[(i + 1) % 3], p);
    const v = sub(tri[(i + 2) % 3], p);
    return Math.acos(Math.max(-1, Math.min(1, dot(u, v) / Math.hypot(u.x, u.y) / Math.hypot(v.x, v.y))));
  };
  return [ang(0), ang(1), ang(2)];
}

/** Make a triangle anticlockwise (swap two vertices if needed). */
export function orient(tri: Tri): Tri {
  return cross(sub(tri[1], tri[0]), sub(tri[2], tri[0])) >= 0 ? tri : [tri[0], tri[2], tri[1]];
}

/**
 * Fagnano's orbit: the triangle joining the feet of the altitudes. In an acute
 * triangle it is a billiard path of period 3, and the shortest closed path
 * touching all three sides. Returns the feet on sides 0, 1, 2.
 */
export function fagnano(tri: Tri): [Vec, Vec, Vec] {
  const foot = (i: number) => {
    const [a, b] = side(tri, i);
    const p = tri[(i + 2) % 3];
    const e = sub(b, a);
    const t = dot(sub(p, a), e) / dot(e, e);
    return { x: a.x + t * e.x, y: a.y + t * e.y };
  };
  return [foot(0), foot(1), foot(2)];
}

export function isAcute(tri: Tri): boolean {
  return angles(tri).every((a) => a < Math.PI / 2 - 1e-12);
}

/** The chain of triangles a word unfolds to: chain[k + 1] is chain[k] reflected in side word[k]. */
export function unfold(tri: Tri, word: number[]): Tri[] {
  const chain: Tri[] = [tri];
  for (const e of word) chain.push(reflectTri(chain[chain.length - 1], e));
  return chain;
}

export interface PeriodicPath {
  /** The sides hit, in order; the path closes after this many bounces. */
  word: number[];
  /** Bounce points in the original triangle, one per letter (twice round for odd words). */
  bounces: Vec[];
  /** Translation carrying the first triangle of the chain to the last. */
  translation: Vec;
  /** Width of the band of parallel periodic paths, perpendicular to their direction. */
  width: number;
}

const TOL = 1e-9;

/**
 * Test a word exactly; returns a path of its band, or null. `at` picks the
 * path across the band, from 0 (one edge) to 1 (the other); 0.5 is the middle.
 */
export function periodicFromWord(tri: Tri, word: number[], at = 0.5): PeriodicPath | null {
  if (word.length < 2) return null;
  for (let i = 0; i < word.length; i++) if (word[i] === word[(i + 1) % word.length]) return null;
  const w = word.length % 2 ? [...word, ...word] : word;
  const chain = unfold(tri, w);
  const last = chain[chain.length - 1];
  const v = sub(last[0], tri[0]);
  const size = Math.hypot(tri[1].x - tri[0].x, tri[1].y - tri[0].y);
  for (let i = 1; i < 3; i++) {
    const vi = sub(last[i], tri[i]);
    if (Math.abs(vi.x - v.x) > TOL * size || Math.abs(vi.y - v.y) > TOL * size) return null;
  }
  const len = Math.hypot(v.x, v.y);
  if (len < TOL * size) return null;
  const dirn = { x: v.x / len, y: v.y / len };
  const n = { x: -dirn.y, y: dirn.x };
  let lo = -Infinity;
  let hi = Infinity;
  for (let k = 0; k < w.length; k++) {
    const [a, b] = side(chain[k], w[k]);
    const ca = dot(n, a);
    const cb = dot(n, b);
    lo = Math.max(lo, Math.min(ca, cb));
    hi = Math.min(hi, Math.max(ca, cb));
  }
  if (hi - lo <= TOL * size) return null;
  const c = lo + at * (hi - lo);
  // Crossing points, in the chain and folded back to the original triangle.
  const bounces: Vec[] = [];
  let prevAlong = -Infinity;
  for (let k = 0; k < w.length; k++) {
    const [a, b] = side(chain[k], w[k]);
    const ca = dot(n, a);
    const cb = dot(n, b);
    const u = (c - ca) / (cb - ca);
    const point = { x: a.x + u * (b.x - a.x), y: a.y + u * (b.y - a.y) };
    const along = dot(dirn, point);
    if (along <= prevAlong) return null;
    prevAlong = along;
    const [oa, ob] = side(tri, w[k]);
    bounces.push({ x: oa.x + u * (ob.x - oa.x), y: oa.y + u * (ob.y - oa.y) });
  }
  return { word: [...word], bounces, translation: v, width: hi - lo };
}

/** Shoot a ball in a triangle, recording the sides it hits. */
export function triangleWord(tri: Tri, start: Vec, dir: Vec, bounces: number): { word: number[]; points: Vec[] } {
  const word: number[] = [];
  const points: Vec[] = [start];
  let p = start;
  let d = dir;
  let last = -1;
  for (let k = 0; k < bounces; k++) {
    let best = -1;
    let bestT = Infinity;
    for (let i = 0; i < 3; i++) {
      if (i === last) continue;
      const [a, b] = side(tri, i);
      const e = sub(b, a);
      const den = cross(d, e);
      if (Math.abs(den) < 1e-15) continue;
      const wv = sub(a, p);
      const t = cross(wv, e) / den;
      const u = cross(wv, d) / den;
      if (t > 1e-12 && u >= 0 && u <= 1 && t < bestT) {
        bestT = t;
        best = i;
      }
    }
    if (best < 0) break;
    p = { x: p.x + bestT * d.x, y: p.y + bestT * d.y };
    const [a, b] = side(tri, best);
    const e = sub(b, a);
    const k2 = (2 * dot(d, e)) / dot(e, e);
    d = { x: k2 * e.x - d.x, y: k2 * e.y - d.y };
    word.push(best);
    points.push(p);
    last = best;
  }
  return { word, points };
}

/** Smallest cyclic rotation, so equal orbits found from different starts compare equal. */
export function canonicalWord(word: number[]): string {
  let best = '';
  for (const w of [word, [...word].reverse()])
    for (let i = 0; i < w.length; i++) {
      const s = [...w.slice(i), ...w.slice(0, i)].join('');
      if (!best || s < best) best = s;
    }
  return best;
}

/**
 * Look for periodic paths by shooting balls at random and testing every
 * prefix of each trajectory's word. Periodic paths come in bands, so a random
 * shot lands in one with positive probability; finding none proves nothing.
 */
export function searchPeriodic(
  tri: Tri,
  rand: () => number,
  shots = 60,
  bounces = 40,
  maxPeriod = 40
): PeriodicPath[] {
  const found = new Map<string, PeriodicPath>();
  const [A, B, C] = tri;
  for (let s = 0; s < shots; s++) {
    // a random interior point and direction
    let r1 = rand();
    let r2 = rand();
    if (r1 + r2 > 1) {
      r1 = 1 - r1;
      r2 = 1 - r2;
    }
    const start = { x: A.x + r1 * (B.x - A.x) + r2 * (C.x - A.x), y: A.y + r1 * (B.y - A.y) + r2 * (C.y - A.y) };
    const th = rand() * 2 * Math.PI;
    const { word } = triangleWord(tri, start, { x: Math.cos(th), y: Math.sin(th) }, bounces);
    for (let L = 2; L <= Math.min(maxPeriod, word.length); L++) {
      for (let off = 0; off + L <= word.length && off < 2; off++) {
        const w = word.slice(off, off + L);
        if (!isPrimitive(w)) continue;
        const key = canonicalWord(w);
        if (found.has(key)) continue;
        const path = periodicFromWord(tri, w);
        if (path) found.set(key, path);
      }
    }
  }
  return [...found.values()].sort((p, q) => p.word.length - q.word.length);
}

/** Is a word "primitive", not just a shorter periodic word repeated? */
function isPrimitive(word: number[]): boolean {
  const L = word.length;
  for (let d = 1; d < L; d++) {
    if (L % d) continue;
    let rep = true;
    for (let i = 0; i < L && rep; i++) if (word[i] !== word[i % d]) rep = false;
    if (rep) return false;
  }
  return true;
}
