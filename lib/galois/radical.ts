/**
 * Formulas in one letter t made with +, −, ×, ÷ and roots, followed along a path of t. Each root sign keeps the value
 * that continues its last one, so a trip round a loop shows which of them come home.
 */
import { abs, add, cx, div, mul, polar, scale, sub, type Complex } from '@/lib/complex/arithmetic';

export type Expr =
  | { op: 't' }
  | { op: 'n'; v: number; i?: boolean }
  | { op: '+' | '-' | '*' | '/'; a: Expr; b: Expr }
  | { op: 'root'; n: number; a: Expr; id: number };
/** How many root signs lie inside one another. */
export function nesting(e: Expr): number {
  if (e.op === 't' || e.op === 'n') return 0;
  if (e.op === 'root') return 1 + nesting(e.a);
  return Math.max(nesting(e.a), nesting(e.b));
}
/** The root signs, innermost first. */
export function rootsIn(e: Expr): Extract<Expr, { op: 'root' }>[] {
  if (e.op === 't' || e.op === 'n') return [];
  if (e.op === 'root') return [...rootsIn(e.a), e];
  return [...rootsIn(e.a), ...rootsIn(e.b)];
}
export function readFormula(text: string): { e: Expr } | { error: string } {
  const s = text.replace(/√/g, 'sqrt').replace(/∛/g, 'cbrt').replace(/∜/g, 'root4').replace(/⁵sqrt/g, 'root5').replace(/[−–]/g, '-').replace(/[·×]/g, '*').replace(/÷/g, '/').replace(/\s+/g, '').toLowerCase();
  if (!s) return { error: 'Type a formula in t, such as sqrt(1 - 4t).' };
  if (s.length > 160) return { error: 'That formula is too long.' };
  let i = 0;
  let id = 0;
  class Fault extends Error {}
  const sum = (): Expr => {
    let out: Expr | null = null;
    if (s[i] === '-') { i++; out = { op: '-', a: { op: 'n', v: 0 }, b: product() }; } else { if (s[i] === '+') i++; out = product(); }
    while (s[i] === '+' || s[i] === '-') { const op = s[i++] as '+' | '-'; out = { op, a: out, b: product() }; }
    return out;
  };
  const product = (): Expr => {
    let out = power();
    for (;;) {
      if (s[i] === '*' || s[i] === '/') { const op = s[i++] as '*' | '/'; out = { op, a: out, b: power() }; }
      else if (i < s.length && /[0-9.a-z(]/.test(s[i])) out = { op: '*', a: out, b: power() };
      else return out;
    }
  };
  const power = (): Expr => {
    const base = atom();
    if (s[i] !== '^') return base;
    const m = /^\^(\d+)/.exec(s.slice(i));
    if (!m || Number(m[1]) < 1 || Number(m[1]) > 8) throw new Fault('Powers have to be whole numbers from 1 to 8. Write roots as sqrt, cbrt or root5.');
    i += m[0].length;
    let out = base;
    for (let k = 1; k < Number(m[1]); k++) out = { op: '*', a: out, b: base };
    return out;
  };
  const atom = (): Expr => {
    const rest = s.slice(i);
    const f = /^(sqrt|cbrt|root([2-9]))/.exec(rest);
    if (f) {
      i += f[0].length;
      const n = f[1] === 'sqrt' ? 2 : f[1] === 'cbrt' ? 3 : Number(f[2]);
      let a: Expr;
      if (s[i] === '(') { i++; a = sum(); if (s[i] !== ')') throw new Fault('A bracket is not closed.'); i++; } else a = atom();
      return { op: 'root', n, a, id: id++ };
    }
    if (s[i] === '(') { i++; const a = sum(); if (s[i] !== ')') throw new Fault('A bracket is not closed.'); i++; return a; }
    if (s[i] === 't') { i++; return { op: 't' }; }
    if (s[i] === 'i') { i++; return { op: 'n', v: 1, i: true }; }
    const m = /^\d{1,9}(\.\d{1,9})?/.exec(rest);
    if (m) { i += m[0].length; return { op: 'n', v: Number(m[0]) }; }
    throw new Fault(i >= s.length ? 'Something is missing at the end.' : `I cannot read “${rest.slice(0, 5)}”. Use t, numbers, + − * / and sqrt, cbrt, root5.`);
  };
  try {
    const e = sum();
    if (i < s.length) return { error: s[i] === ')' ? 'There is a closing bracket too many.' : `I cannot read “${s.slice(i, i + 5)}”.` };
    // Powers copy what they repeat, so give every root sign its own number once more.
    let k = 0;
    const seen = new Map<Expr, number>();
    const renumber = (x: Expr): Expr => {
      if (x.op === 't' || x.op === 'n') return x;
      if (x.op === 'root') { const a = renumber(x.a); if (!seen.has(x)) seen.set(x, k++); return { ...x, a, id: seen.get(x)! }; }
      return { ...x, a: renumber(x.a), b: renumber(x.b) };
    };
    const out = renumber(e);
    if (rootsIn(out).length > 12) return { error: 'Use at most 12 root signs.' };
    if (nesting(out) > 4) return { error: 'Use at most 4 root signs inside one another. The argument works for more, but the loops become too long to watch.' };
    return { e: out };
  } catch (x) {
    if (x instanceof Fault) return { error: x.message };
    throw x;
  }
}
/** n for a product of n letters t, and 0 for anything else. */
const powerOfT = (e: Expr): number => (e.op === 't' ? 1 : e.op === '*' && powerOfT(e.a) && powerOfT(e.b) ? powerOfT(e.a) + powerOfT(e.b) : 0);
export function showExpr(e: Expr): string {
  if (powerOfT(e) > 1) return `t^{${powerOfT(e)}}`;
  const rank = (x: Expr) => (x.op === '+' || x.op === '-' ? 1 : x.op === '*' || x.op === '/' ? 2 : 3);
  const wrap = (x: Expr, r: number) => (rank(x) < r ? `(${showExpr(x)})` : showExpr(x));
  switch (e.op) {
    case 't': return 't';
    case 'n': return e.i ? (e.v === 1 ? 'i' : `${e.v}i`) : String(e.v);
    case 'root': return `${{ 2: '√', 3: '∛', 4: '∜' }[e.n] ?? `${'⁰¹²³⁴⁵⁶⁷⁸⁹'[e.n]}√`}(${showExpr(e.a)})`;
    case '-': return e.a.op === 'n' && e.a.v === 0 ? `−${wrap(e.b, 2)}` : `${showExpr(e.a)} − ${wrap(e.b, 2)}`;
    case '+': return `${showExpr(e.a)} + ${showExpr(e.b)}`;
    case '*': return e.a.op === 'n' && !e.a.i && e.b.op !== 'n' ? `${showExpr(e.a)}${wrap(e.b, 3)}` : `${wrap(e.a, 2)}·${wrap(e.b, 2)}`;
    case '/': return `${wrap(e.a, 2)}/${wrap(e.b, 3)}`;
  }
}
export interface Held { value: Complex; /** By root sign: its value and what stands under it. */ roots: Map<number, { z: Complex; under: Complex }> }
const TINY = 1e-7;
/** Values at t. With `last`, every root is the one nearest to its last value; null if that is not clear or something vanishes. */
function evaluate(e: Expr, t: Complex, last: Held | null): Held | null {
  const roots: Held['roots'] = new Map();
  const go = (x: Expr): Complex | null => {
    switch (x.op) {
      case 't': return t;
      case 'n': return x.i ? cx(0, x.v) : cx(x.v);
      case 'root': {
        const done = roots.get(x.id);
        if (done) return done.z;
        const u = go(x.a);
        if (!u) return null;
        const size = abs(u);
        if (!(size > TINY) || !(size < 1e9)) return null;
        const before = last?.roots.get(x.id);
        // A small turn of what is under the sign makes the nearest value the right one.
        if (before && abs(sub(u, before.under)) > 0.25 * abs(before.under)) return null;
        let z = polar(size ** (1 / x.n), Math.atan2(u.im, u.re) / x.n);
        if (before) for (let k = 1, best = z; k < x.n; k++) { const w = mul(best, polar(1, (2 * Math.PI * k) / x.n)); if (abs(sub(w, before.z)) < abs(sub(z, before.z))) z = w; }
        roots.set(x.id, { z, under: u });
        return z;
      }
      default: {
        const a = go(x.a);
        const b = a && go(x.b);
        if (!a || !b) return null;
        if (x.op === '+') return add(a, b);
        if (x.op === '-') return sub(a, b);
        if (x.op === '*') return mul(a, b);
        return abs(b) > TINY ? div(a, b) : null;
      }
    }
  };
  const value = go(e);
  return value ? { value, roots } : null;
}
export const begin = (e: Expr, t: Complex): Held | null => evaluate(e, t, null);
/** Moves t in a straight line, cutting the way into smaller pieces where a value turns fast. */
export function advance(e: Expr, from: Complex, to: Complex, held: Held): Held | null {
  let now = held;
  let [s, h] = [0, 1];
  while (s < 1) {
    const next = Math.min(1, s + h);
    const v = evaluate(e, add(scale(from, 1 - next), scale(to, next)), now);
    if (v) { now = v; s = next; h *= 2; } else { h /= 2; if (h < 1e-6) return null; }
  }
  return now;
}
/** By how many n-th parts of a turn each root sign is off after a loop (0 when it is home), or null if what is under it has changed. */
export function turns(e: Expr, start: Held, now: Held): Map<number, number | null> {
  return new Map(rootsIn(e).map((r) => {
    const [a, b] = [start.roots.get(r.id)!, now.roots.get(r.id)!];
    if (abs(sub(a.under, b.under)) > 1e-6 * (1 + abs(a.under))) return [r.id, null];
    const q = div(b.z, a.z);
    return [r.id, ((Math.round((Math.atan2(q.im, q.re) * r.n) / (2 * Math.PI)) % r.n) + r.n) % r.n];
  }));
}
export const isHome = (start: Held, now: Held) => abs(sub(start.value, now.value)) < 1e-6 * (1 + abs(start.value));
