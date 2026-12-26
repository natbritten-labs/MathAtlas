/** Polynomials: following roots while the coefficients move, counting them by winding, and rolling down to one. */
import { abs, add, cx, mul, polar, scale, sub, type Complex } from '@/lib/complex/arithmetic';
import { evalPoly, fromRoots, polyRoots } from '@/lib/complex/polynomial';

export { abs, cx, evalPoly, fromRoots, polar, polyRoots, type Complex };

/** Name the new roots after the old ones: the matching with the smallest total distance (all are tried up to 6 roots). */
export function follow(old: readonly Complex[], fresh: readonly Complex[]): Complex[] {
  const n = old.length;
  let best = Infinity;
  let pick: number[] = [];
  const go = (i: number, used: number, sum: number, sofar: number[]) => {
    if (sum >= best) return;
    if (i === n) { best = sum; pick = sofar; return; }
    for (let j = 0; j < n; j++) if (!((used >> j) & 1)) go(i + 1, used | (1 << j), sum + abs(sub(old[i], fresh[j])), [...sofar, j]);
  };
  go(0, 0, 0, []);
  return pick.map((j) => fresh[j]);
}
/** Carries the roots from one set of coefficients to another in steps small enough to keep them apart. */
export function carryRoots(from: readonly Complex[], to: readonly Complex[], roots: readonly Complex[], steps = 1): Complex[] {
  let now = roots.slice();
  for (let k = 1; k <= steps; k++) {
    const p = from.map((c, i) => add(scale(c, 1 - k / steps), scale(to[i], k / steps)));
    now = follow(now, polyRoots(p));
  }
  return now;
}
/** Where each root of the start has ended up: perm[i] = j when root i now stands where root j stood. */
export function permutation(start: readonly Complex[], now: readonly Complex[]): number[] | null {
  const perm = now.map((z) => { let [b, d] = [0, Infinity]; start.forEach((s, j) => { const t = abs(sub(z, s)); if (t < d) [b, d] = [j, t]; }); return b; });
  return new Set(perm).size === start.length ? perm : null;
}
/** "(1 3 2)(4 5)" with letters, or "nobody moved". */
export function cycles(perm: readonly number[], names = 'ABCDEF'): string {
  const seen = new Set<number>();
  const out: string[] = [];
  perm.forEach((_, i) => {
    if (seen.has(i) || perm[i] === i) return;
    const c: string[] = [];
    for (let k = i; !seen.has(k); k = perm[k]) { seen.add(k); c.push(names[k]); }
    out.push(`(${c.join(' ')})`);
  });
  return out.join('');
}

export interface Winding { turns: number; closest: number; path: Complex[] }
/** How often p(z) runs round 0 while z runs once round the circle of radius r about c. */
export function windingOnCircle(p: readonly Complex[], c: Complex, r: number, n = 720): Winding {
  const path = Array.from({ length: n + 1 }, (_, k) => evalPoly(p, add(c, polar(r, (2 * Math.PI * k) / n))));
  return { ...windingOf(path), path };
}
export function windingOf(path: readonly Complex[]): { turns: number; closest: number } {
  let total = 0;
  let closest = Infinity;
  for (let k = 0; k < path.length; k++) {
    closest = Math.min(closest, abs(path[k]));
    if (!k) continue;
    const [a, b] = [path[k - 1], path[k]];
    total += Math.atan2(a.re * b.im - a.im * b.re, a.re * b.re + a.im * b.im);
  }
  return { turns: Math.round(total / (2 * Math.PI)) + 0, closest };
}
export interface Box { x: number; y: number; half: number; count: number }
const DODGE = 0.0137;
/** Roots inside a square, by winding along its edge. The step shrinks where the path passes near 0. */
export function countInBox(p: readonly Complex[], x: number, y: number, half: number): number {
  const corner: Complex[] = [cx(x - half, y - half), cx(x + half, y - half), cx(x + half, y + half), cx(x - half, y + half)];
  let total = 0;
  const angle = (a: Complex, b: Complex) => Math.atan2(a.re * b.im - a.im * b.re, a.re * b.re + a.im * b.im);
  const along = (u: Complex, v: Complex, fu: Complex, fv: Complex, depth: number): number => {
    const m = scale(add(u, v), 0.5);
    const fm = evalPoly(p, m);
    const [one, two] = [angle(fu, fm), angle(fm, fv)];
    if (depth >= 24 || (depth >= 4 && Math.abs(one) < 0.35 && Math.abs(two) < 0.35)) return one + two;
    return along(u, m, fu, fm, depth + 1) + along(m, v, fm, fv, depth + 1);
  };
  corner.forEach((u, k) => { const v = corner[(k + 1) % 4]; total += along(u, v, evalPoly(p, u), evalPoly(p, v), 0); });
  return Math.round(total / (2 * Math.PI));
}
/** Cuts a square that holds all roots into quarters, keeping those that hold a root. */
export function hunt(p: readonly Complex[], half: number, levels: number): Box[][] {
  const start: Box = { x: DODGE, y: DODGE * 1.7, half, count: countInBox(p, DODGE, DODGE * 1.7, half) };
  const out: Box[][] = [[start]];
  for (let k = 0; k < levels; k++) {
    const next: Box[] = [];
    for (const b of out[k]) for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const h = b.half / 2;
      const c = { x: b.x + i * h, y: b.y + j * h, half: h, count: 0 };
      c.count = countInBox(p, c.x, c.y, h);
      if (c.count > 0) next.push(c);
    }
    out.push(next);
  }
  return out;
}
/** A disc outside which the leading term is larger than all the others together. */
export function safeRadius(p: readonly Complex[]): number {
  const lead = abs(p[p.length - 1]);
  return 1 + Math.max(0, ...p.slice(0, -1).map((c) => abs(c) / lead));
}
/** Downhill on the landscape |p(z)|, by steps of Newton's kind that are shortened until they go down. */
export function rollDown(p: readonly Complex[], z0: Complex, most = 400): Complex[] {
  const d = p.slice(1).map((c, k) => scale(c, k + 1));
  const path = [z0];
  let z = z0;
  for (let k = 0; k < most; k++) {
    const v = evalPoly(p, z);
    const h = abs(v);
    if (h < 1e-10) break;
    const s = evalPoly(d, z);
    // Where the slope vanishes, d’Alembert and Argand still find a way down: try all directions.
    const way = abs(s) > 1e-6 ? scale(mul(v, cx(s.re, -s.im)), -1 / (abs(s) ** 2)) : null;
    let moved = false;
    if (way) {
      const cap = Math.min(1, 0.06 / Math.max(1e-12, abs(way)));
      for (let t = cap; t > 1e-7; t /= 2) {
        const w = add(z, scale(way, t));
        if (abs(evalPoly(p, w)) < h) { z = w; moved = true; break; }
      }
    }
    if (!moved) {
      let [best, at] = [h, z];
      for (const r of [0.05, 0.02, 0.005, 0.001]) for (let j = 0; j < 48; j++) { const w = add(z, polar(r, (Math.PI * j) / 24)); const t = abs(evalPoly(p, w)); if (t < best) [best, at] = [t, w]; }
      if (best >= h) break;
      z = at;
    }
    path.push(z);
  }
  return path;
}
export function polyLabel(p: readonly Complex[], variable = 'z'): string {
  const num = (c: Complex) => {
    const r = (v: number) => String(Number(Math.abs(v).toFixed(1)));
    if (Math.abs(c.im) < 0.05) return `${c.re < 0 ? '−' : ''}${r(c.re)}`;
    if (Math.abs(c.re) < 0.05) return `${c.im < 0 ? '−' : ''}${r(c.im)}i`;
    return `(${c.re < 0 ? '−' : ''}${r(c.re)} ${c.im < 0 ? '−' : '+'} ${r(c.im)}i)`;
  };
  let out = '';
  for (let k = p.length - 1; k >= 0; k--) {
    if (abs(p[k]) < 0.05) continue;
    let c = num(p[k]);
    const x = k === 0 ? '' : k === 1 ? variable : `${variable}^${k}`;
    if (k && (c === '1' || c === '−1')) c = c.replace('1', '');
    const negative = c.startsWith('−');
    out += out ? (negative ? ` − ${c.slice(1)}${x}` : ` + ${c}${x}`) : `${c}${x}`;
  }
  return out || '0';
}
