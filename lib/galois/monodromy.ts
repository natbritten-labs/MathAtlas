/** Roots that follow their equation: loops in the space of coefficients and the permutations they cause. */
import { abs, add, cx, div, mul, polar, scale, sub, type Complex } from '@/lib/complex/arithmetic';
import { polyRoots } from '@/lib/complex/polynomial';
import { commutator, compose, identity, inverse, isIdentity, type Perm } from '@/lib/group-theory/perm';

export type Coefs = readonly Complex[];
const mixC = (a: Coefs, b: Coefs, s: number): Complex[] => a.map((c, i) => add(scale(c, 1 - s), scale(b[i], s)));
function valueAt(p: Coefs, z: Complex): { v: Complex; d: Complex } {
  let [v, d] = [cx(0), cx(0)];
  for (let k = p.length - 1; k >= 0; k--) { d = add(mul(d, z), v); v = add(mul(v, z), p[k]); }
  return { v, d };
}
function gapOf(roots: readonly Complex[]): number {
  let g = Infinity;
  for (let i = 0; i < roots.length; i++) for (let j = 0; j < i; j++) g = Math.min(g, abs(sub(roots[i], roots[j])));
  return g;
}
/** One small step with Newton’s method. Null when a root moves so far that it might be taken for a neighbour. */
function step(p: Coefs, roots: readonly Complex[]): Complex[] | null {
  const room = 0.2 * gapOf(roots);
  const out: Complex[] = [];
  for (const r of roots) {
    let z = r;
    for (let k = 0; ; k++) {
      const { v, d } = valueAt(p, z);
      if (abs(v) < 1e-13) break;
      const s = div(v, d);
      z = sub(z, s);
      if (!(abs(sub(z, r)) < room)) return null;
      if (abs(s) < 1e-13) break;
      if (k > 12) return null;
    }
    out.push(z);
  }
  return out;
}
/** Carries every root along from one polynomial to the next, halving the step where roots come close. Null if two of them meet. */
export function carry(from: Coefs, to: Coefs, roots: readonly Complex[]): Complex[] | null {
  let now = roots.slice();
  let [s, h] = [0, 1];
  while (s < 1) {
    const next = Math.min(1, s + h);
    const r = step(mixC(from, to, next), now);
    if (r) { now = r; s = next; h *= 1.6; }
    else { h /= 2; if (h < 1e-7) return null; }
  }
  return now;
}
/** perm[i] = j: root i has ended up where root j began. Null if they are not back on their places. */
export function arrival(start: readonly Complex[], now: readonly Complex[]): number[] | null {
  const near = 0.3 * gapOf(start);
  const perm = now.map((z) => start.findIndex((s) => abs(sub(z, s)) < near));
  return perm.includes(-1) || new Set(perm).size < perm.length ? null : perm;
}
/** The roots all along a path of polynomials. */
export function follow(path: readonly Coefs[], start: readonly Complex[]): Complex[][] | null {
  const out = [start.slice()];
  for (let i = 1; i < path.length; i++) { const r = carry(path[i - 1], path[i], out[i - 1]); if (!r) return null; out.push(r); }
  return out;
}
/** From the base straight towards a point, once round it against the clock, and back. */
function lasso(base: Complex, target: Complex, radius: number, spacing = 0.02): Complex[] {
  const way = sub(base, target);
  const far = abs(way);
  const r = Math.min(radius, far * 0.6);
  const a0 = Math.atan2(way.im, way.re);
  const door = add(target, polar(r, a0));
  const line = Math.max(2, Math.ceil((far - r) / spacing));
  const out = Array.from({ length: line }, (_, i) => add(scale(base, 1 - i / line), scale(door, i / line)));
  const round = Math.max(24, Math.ceil((2 * Math.PI * r) / spacing));
  const ring = Array.from({ length: round + 1 }, (_, i) => add(target, polar(r, a0 + (2 * Math.PI * i) / round)));
  return [...out, ...ring, ...out.slice().reverse()];
}
/** Loops one after another; every loop starts and ends at the same point. */
const chain = (loops: readonly (readonly Complex[])[]): Complex[] => loops.flatMap((l, i) => (i ? l.slice(1) : l.slice()));
const backwards = (l: readonly Complex[]) => l.slice().reverse();

/** A loop built from basic ones: number k, number k backwards, or a commutator (a, b, a back, b back). */
export type Nest = { k: number; back?: boolean } | { a: Nest; b: Nest };
export function spell(n: Nest): { k: number; back: boolean }[] {
  if ('k' in n) return [{ k: n.k, back: !!n.back }];
  const [a, b] = [spell(n.a), spell(n.b)];
  const rev = (w: typeof a) => w.slice().reverse().map((l) => ({ k: l.k, back: !l.back }));
  return [...a, ...b, ...rev(a), ...rev(b)];
}
export const depthOf = (n: Nest): number => ('k' in n ? 0 : 1 + Math.min(depthOf(n.a), depthOf(n.b)));
export function nestPerm(n: Nest, basic: readonly Perm[]): number[] {
  if ('k' in n) return n.back ? inverse(basic[n.k]) : basic[n.k].slice();
  return commutator(nestPerm(n.a, basic), nestPerm(n.b, basic));
}
export function nestName(n: Nest, names = 'abcdefgh'): string {
  return 'k' in n ? names[n.k] + (n.back ? '⁻¹' : '') : `[${nestName(n.a, names)}, ${nestName(n.b, names)}]`;
}
export const wordPath = (word: readonly { k: number; back: boolean }[], loops: readonly (readonly Complex[])[]): Complex[] => chain(word.map((l) => (l.back ? backwards(loops[l.k]) : loops[l.k])));

/**
 * A commutator nested `depth` deep that still moves roots, or null if there is none. For each depth it keeps one
 * recipe for every permutation that can be reached, so nothing is missed. With `moved` that root has to move.
 */
export function stubborn(depth: number, basic: readonly Perm[], moved?: number): Nest | null {
  let level = new Map<string, { p: number[]; nest: Nest }>();
  // Depth 0: all products of basic loops would do, but single loops and their inverses are enough to start.
  basic.forEach((p, k) => { level.set(p.join(), { p: p.slice(), nest: { k } }); });
  for (let d = 0; d < depth; d++) {
    const next: typeof level = new Map();
    const all = [...level.values()];
    for (const x of all) for (const y of all) {
      const p = commutator(x.p, y.p);
      if (!isIdentity(p) && !next.has(p.join())) next.set(p.join(), { p, nest: { a: x.nest, b: y.nest } });
      if (next.size > 200) break;
    }
    level = next;
    if (!level.size) return null;
  }
  return [...level.values()].find((x) => moved === undefined || x.p[moved] !== moved)?.nest ?? null;
}
/** The permutations that some product of commutators nested `depth` deep can cause: the derived series of the group. */
export function reachable(depth: number, basic: readonly Perm[]): number[][] {
  let gens = basic.map((p) => p.slice());
  let all = closure(gens);
  for (let d = 0; d < depth && all.length > 1; d++) {
    const found = new Map<string, number[]>();
    for (const x of all) for (const y of all) { const c = commutator(x, y); found.set(c.join(), c); }
    gens = [...found.values()];
    all = closure(gens);
  }
  return all;
}
export function closure(gens: readonly Perm[], cap = 5040): number[][] {
  const e = identity(gens[0].length);
  const out = [e];
  const seen = new Set([e.join()]);
  for (let i = 0; i < out.length; i++) for (const g of gens) {
    const p = compose(out[i], g);
    const k = p.join();
    if (!seen.has(k)) { if (out.length >= cap) return out; seen.add(k); out.push(p); }
  }
  return out;
}
/** x^n − x + t. For small t one root sits near t and the others near the (n − 1)-th roots of 1. */
export interface Family { n: number; base: Complex; at: (t: Complex) => Complex[]; meetings: Complex[]; loops: Complex[][]; start: Complex[]; basic: number[][] }
const families = new Map<number, Family>();
export function family(n: number): Family {
  const old = families.get(n);
  if (old) return old;
  const at = (t: Complex) => Array.from({ length: n + 1 }, (_, i) => (i === 0 ? t : i === 1 ? cx(-1) : i === n ? cx(1) : cx(0)));
  const base = cx(0.09, 0.05);
  const r = (1 / n) ** (1 / (n - 1));
  const meetings = Array.from({ length: n - 1 }, (_, k) => polar(r * (1 - 1 / n), (2 * Math.PI * k) / (n - 1)));
  const loops = meetings.map((m) => lasso(base, m, n === 2 ? 0.1 : 0.16));
  // The small root first, then the others in the order of their directions.
  const all = polyRoots(at(base));
  const ideal = [base, ...Array.from({ length: n - 1 }, (_, k) => polar(1, (2 * Math.PI * k) / (n - 1)))];
  const start = ideal.map((z) => all.reduce((b, w) => (abs(sub(w, z)) < abs(sub(b, z)) ? w : b)));
  const basic = loops.map((l) => arrival(start, follow(l.map(at), start)!.at(-1)!)!);
  const f = { n, base, at, meetings, loops, start, basic };
  families.set(n, f);
  return f;
}
export interface Cover { base: Complex; critical: Complex[]; loops: Complex[][]; start: Complex[]; perms: number[][]; group: number[][] }
/** The equation P(x) = t: where in the t-plane roots meet, and what loops round those places do. */
export function cover(P: Coefs): Cover | null {
  const n = P.length - 1;
  const at = (t: Complex) => P.map((c, i) => (i ? c : sub(c, t)));
  const slope = P.slice(1).map((c, i) => scale(c, i + 1));
  const values = n > 1 ? polyRoots(slope).map((z) => valueAt(P, z).v) : [];
  const critical: Complex[] = [];
  // Equal values come from several places where the graph is level, and count once. Values that are close without
  // being equal would need loops too small to follow; to treat them as one would give a wrong group.
  const spread = Math.max(1e-9, ...values.flatMap((v) => values.map((w) => abs(sub(v, w)))), ...values.map((v) => 1e-6 * abs(v)));
  for (const v of values) {
    const d = Math.min(Infinity, ...critical.map((c) => abs(sub(c, v))));
    if (d < 1e-6 * spread) continue;
    if (d < 2e-3 * spread) return null;
    critical.push(v);
  }
  const mid = scale(critical.reduce(add, cx(0)), 1 / Math.max(1, critical.length));
  const reach = Math.max(0.6, ...critical.map((c) => abs(sub(c, mid))));
  // A base point from which no two of the places lie in nearly the same direction.
  let [base, best] = [cx(0), -1];
  for (let k = 0; k < 72; k++) for (const far of [1.7, 2.1]) {
    const b = add(mid, polar(far * reach, (2 * Math.PI * k) / 72 - 1.1));
    let room = Infinity;
    critical.forEach((c, i) => critical.forEach((d, j) => {
      if (i === j) return;
      const [u, v] = [sub(c, b), sub(d, b)];
      const s = Math.max(0, Math.min(1, (v.re * u.re + v.im * u.im) / (abs(u) ** 2)));
      room = Math.min(room, abs(sub(v, scale(u, s))));
    }));
    if (room > best + 1e-9) [base, best] = [b, room];
  }
  const apart = Math.min(gapOf(critical), best, reach);
  const angle = (c: Complex) => { const d = div(sub(c, base), sub(mid, base)); return Math.atan2(d.im, d.re); };
  critical.sort((a, b) => angle(a) - angle(b));
  const loops = critical.map((c) => lasso(base, c, 0.4 * apart, 0.03 * reach));
  const start = polyRoots(at(base)).sort((a, b) => Math.atan2(a.im, a.re) - Math.atan2(b.im, b.re));
  const perms: number[][] = [];
  for (const l of loops) {
    const f = follow(l.map(at), start);
    const p = f && arrival(start, f.at(-1)!);
    if (!p) return null;
    perms.push(p);
  }
  return { base, critical, loops, start, perms, group: perms.length ? closure(perms) : [identity(n)] };
}
