/** Numbers that can be drawn: with ruler and compasses, and with one fold more. */
import { q, addQ, mulQ, cmpQ, textQ, type Q } from '@/lib/real-analysis/rational';

/* ----------------------------------------------------------------------- a fold that makes cube roots */

export type Pt = readonly [number, number];
/**
 * Beloch's fold: P = (−1, 0) is to land on the line x = 1 and Q = (0, −k) on the line y = k. The crease then
 * crosses the upright axis at a height of ∛k. A crease y = mx + c takes P to the point below.
 */
export function mirror([x, y]: Pt, slope: number, height: number): Pt {
  const t = (2 * (slope * x - y + height)) / (slope * slope + 1);
  return [x - slope * t, y + t];
}
/**
 * The crease of a given slope that carries P to the line x = 1. The image is (1, t), so the crease goes through the
 * midpoint (0, t/2) at right angles to a line of slope t/2: its height c and its slope m satisfy m = −1/c.
 */
export const creaseFor = (slope: number): number => -1 / slope;
/** How far Q then lands from its own line, with sign. */
export function miss(slope: number, k: number): number {
  return mirror([0, -k], slope, creaseFor(slope))[1] - k;
}

/* --------------------------------------------------------------------------- ruler and compasses, exactly */

/** Numbers of the form a + b√r stacked on each other: each new root is adjoined to all that came before. */
export interface Tower { roots: Num[] }
export type Num = Q | { a: Num; b: Num; level: number };
const isQ = (x: Num): x is Q => !('level' in x);
const level = (x: Num): number => (isQ(x) ? 0 : x.level);
const zero = q(0);
const isZeroNum = (x: Num): boolean => (isQ(x) ? x.n === BigInt(0) : isZeroNum(x.a) && isZeroNum(x.b));
const make = (a: Num, b: Num, l: number): Num => (isZeroNum(b) ? a : { a, b, level: l });
const split = (x: Num, l: number): [Num, Num] => (level(x) === l && !isQ(x) ? [x.a, x.b] : [x, zero]);
export function addN(x: Num, y: Num): Num {
  if (isQ(x) && isQ(y)) return addQ(x, y);
  const l = Math.max(level(x), level(y));
  const [[a, b], [c, d]] = [split(x, l), split(y, l)];
  return make(addN(a, c), addN(b, d), l);
}
export const negN = (x: Num): Num => (isQ(x) ? { n: -x.n, d: x.d } : { a: negN(x.a), b: negN(x.b), level: x.level });
export const subN = (x: Num, y: Num): Num => addN(x, negN(y));
export function mulN(t: Tower, x: Num, y: Num): Num {
  if (isQ(x) && isQ(y)) return mulQ(x, y);
  const l = Math.max(level(x), level(y));
  const [[a, b], [c, d]] = [split(x, l), split(y, l)];
  return make(addN(mulN(t, a, c), mulN(t, mulN(t, b, d), t.roots[l - 1])), addN(mulN(t, a, d), mulN(t, b, c)), l);
}
export function invN(t: Tower, x: Num): Num {
  if (isQ(x)) return q(x.d, x.n);
  const n = invN(t, subN(mulN(t, x.a, x.a), mulN(t, mulN(t, x.b, x.b), t.roots[x.level - 1])));
  return make(mulN(t, x.a, n), negN(mulN(t, x.b, n)), x.level);
}
const sizeQ = (x: Q): number => Number(x.n) / Number(x.d);
export function valueN(t: Tower, x: Num): number {
  return isQ(x) ? sizeQ(x) : valueN(t, x.a) + valueN(t, x.b) * Math.sqrt(Math.max(0, valueN(t, t.roots[x.level - 1])));
}
/** Is x a square of something already in the tower? Then no new root is needed. */
export function rootInside(t: Tower, x: Num, l = t.roots.length): Num | null {
  if (isZeroNum(x)) return zero;
  if (l === 0) {
    if (!isQ(x) || x.n < BigInt(0)) return null;
    const r = (n: bigint): bigint | null => { let s = BigInt(Math.round(Math.sqrt(Number(n)))); while (s * s > n) s -= BigInt(1); while ((s + BigInt(1)) * (s + BigInt(1)) <= n) s += BigInt(1); return s * s === n ? s : null; };
    const [n, d] = [r(x.n), r(x.d)];
    return n !== null && d !== null ? q(n, d) : null;
  }
  const [a, b] = split(x, l);
  const r = t.roots[l - 1];
  if (isZeroNum(b)) {
    const plain = rootInside(t, a, l - 1);
    if (plain) return plain;
    const over = rootInside(t, mulN(t, a, invN(t, r)), l - 1);
    return over ? make(zero, over, l) : null;
  }
  // (u + v√r)² = a + b√r needs a² − b²r to be a square, and then u² = (a ± that)/2.
  const s = rootInside(t, subN(mulN(t, a, a), mulN(t, mulN(t, b, b), r)), l - 1);
  if (!s) return null;
  const half = q(1, 2);
  for (const u2 of [mulN(t, half, addN(a, s)), mulN(t, half, subN(a, s))]) {
    const u = rootInside(t, u2, l - 1);
    if (u && !isZeroNum(u)) return make(u, mulN(t, b, invN(t, mulN(t, q(2), u))), l);
  }
  return null;
}
/** The positive root, adjoining it when it is new. Nothing in here is ever rounded. */
export function sqrtN(t: Tower, x: Num): { t: Tower; root: Num } {
  const inside = rootInside(t, x);
  if (inside) return { t, root: valueN(t, inside) < 0 ? negN(inside) : inside };
  const roots = [...t.roots, x];
  return { t: { roots }, root: { a: zero, b: q(1), level: roots.length } };
}
export function textN(t: Tower, x: Num): string {
  if (isQ(x)) return textQ(x);
  const inner = textN(t, t.roots[x.level - 1]);
  const root = /^\d+$/.test(inner) ? `√${inner}` : `√(${inner})`;
  const b = textN(t, x.b);
  const tail = b === '1' ? root : b === '−1' ? `−${root}` : /^−?\d+$/.test(b) ? `${b}${root}` : /^−?[\d/]+$/.test(b) ? `(${b})${root}` : `(${b})·${root}`;
  if (isZeroNum(x.a)) return tail;
  return `${textN(t, x.a)} ${tail.startsWith('−') ? `− ${tail.slice(1)}` : `+ ${tail}`}`;
}
export { cmpQ };

/* -------------------------------------------------------------------- all roots of all small equations */

export interface Crowd { /** Roots in [lo, hi], and the degree of each. */ x: Float64Array; degree: Uint8Array; equations: number }
/** Real roots of every polynomial of a degree up to `degree` with whole coefficients no larger than `size`. */
export function crowd(degree: number, size: number, lo: number, hi: number): Crowd {
  const x: number[] = [];
  const deg: number[] = [];
  let equations = 0;
  const seen = new Set<string>();
  const add = (r: number, d: number) => {
    if (!(r >= lo && r <= hi)) return;
    const key = r.toFixed(9);
    if (seen.has(key)) return;
    seen.add(key);
    x.push(r);
    deg.push(d);
  };
  for (let d = 1; d <= degree; d++) {
    const c = new Array<number>(d + 1).fill(-size);
    c[d] = 1;
    for (;;) {
      equations++;
      // A factor x, or a root that counts twice, belongs to an equation of lower degree, and would come out blurred here.
      if (d === 1 || c[0] !== 0) for (const r of realRoots(c, lo, hi)) if (d < 3 || Math.abs(slopeAt(c, r)) > 1e-4) add(r, d);
      let k = 0;
      while (k <= d) { c[k]++; if (c[k] <= size) break; c[k] = k === d ? 1 : -size; k++; }
      if (k > d) break;
    }
  }
  return { x: Float64Array.from(x), degree: Uint8Array.from(deg), equations };
}
const slopeAt = (c: readonly number[], x: number): number => { let v = 0; for (let k = c.length - 1; k >= 1; k--) v = v * x + k * c[k]; return v; };
/** Real roots between two bounds, from the turning points of the polynomial, found the same way. */
export function realRoots(c: readonly number[], lo: number, hi: number): number[] {
  let n = c.length - 1;
  while (n > 0 && c[n] === 0) n--;
  if (n === 0) return [];
  if (n === 1) { const r = -c[0] / c[1]; return r >= lo && r <= hi ? [r + 0] : []; }
  const at = (t: number) => { let v = 0; for (let k = n; k >= 0; k--) v = v * t + c[k]; return v; };
  if (n === 2) {
    const D = c[1] * c[1] - 4 * c[2] * c[0];
    if (D < 0) return [];
    const s = Math.sqrt(D);
    return (D === 0 ? [-c[1] / (2 * c[2])] : [(-c[1] - s) / (2 * c[2]), (-c[1] + s) / (2 * c[2])]).filter((r) => r >= lo && r <= hi).map((r) => r + 0);
  }
  const turns = realRoots(c.slice(1, n + 1).map((v, k) => v * (k + 1)), lo, hi).sort((a, b) => a - b);
  const stops = [lo, ...turns, hi];
  const out: number[] = [];
  for (let i = 0; i + 1 < stops.length; i++) {
    let [a, b] = [stops[i], stops[i + 1]];
    let [fa, fb] = [at(a), at(b)];
    if (Math.abs(fa) < 1e-12) { if (!out.length || a - out[out.length - 1] > 1e-9) out.push(a); continue; }
    if (Math.abs(fb) < 1e-12) { out.push(b); continue; }
    if (fa * fb > 0) continue;
    for (let k = 0; k < 60 && b - a > 1e-13; k++) {
      const s = (a * fb - b * fa) / (fb - fa);
      const m = k % 3 === 2 || !(s > a && s < b) ? (a + b) / 2 : s;
      const fm = at(m);
      if (fm === 0) { a = b = m; break; }
      if (fa * fm < 0) { b = m; fb = fm; } else { a = m; fa = fm; }
    }
    out.push((a + b) / 2);
  }
  return out.filter((r, i) => !i || r - out[i - 1] > 1e-9);
}
