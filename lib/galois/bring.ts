/**
 * Solving any quintic with one function more than roots: w = BR(a), the solution of w⁵ + w + a = 0 that is 0 at a = 0.
 * Bring (1786) and Jerrard (1834) turned the general quintic into that shape with square and cube roots alone.
 */
import { abs, add, cx, div, mul, polar, powInt, scale, sub, type Complex } from '@/lib/complex/arithmetic';
import { big } from './exact';
import { Fixed, type Fix } from './precise';

/** The series −a + a⁵ − 5a⁹ + 35a¹³ − … converges for |a| < 4/(5·5^(1/4)) ≈ 0.535. */
export const BRING_RADIUS = 4 / (5 * 5 ** 0.25);
export function bringSeries(a: Complex, terms = 60): Complex {
  const a4 = powInt(a, 4);
  let term = scale(a, -1);
  let sum = term;
  for (let k = 0; k < terms - 1; k++) {
    // The k-th coefficient is (−1)^(k+1) (5k choose k)/(4k + 1).
    let ratio = -1;
    for (let j = 1; j <= 5; j++) ratio *= 5 * k + j;
    for (let j = 1; j <= 4; j++) ratio /= 4 * k + 1 + j;
    ratio /= k + 1;
    term = scale(mul(term, a4), ratio);
    sum = add(sum, term);
  }
  return sum;
}
/** One of the five solutions, carried outwards from a = 0 in a straight line. Branch 0 is BR itself; the others start at the fourth roots of −1. */
export function bring(a: Complex, branch = 0): Complex {
  let w = branch ? polar(1, Math.PI / 4 + ((branch - 1) * Math.PI) / 2) : cx(0);
  const steps = Math.max(8, Math.ceil(abs(a) * 60));
  const count = Math.min(steps, 4000);
  for (let i = 1; i <= count; i++) {
    // Evenly spaced near 0 and in proportion further out.
    const s = i / count;
    const b = scale(a, s);
    for (let k = 0; k < 30; k++) {
      const v = add(add(powInt(w, 5), w), b);
      const d = add(scale(powInt(w, 4), 5), cx(1));
      if (abs(d) < 1e-14) break;
      const h = div(v, d);
      w = sub(w, h);
      if (abs(h) < 1e-15 * (1 + abs(w))) break;
    }
  }
  return w;
}
export interface BringWork {
  /** x = middle + size · u, which keeps the numbers of a moderate size. */
  middle: Complex;
  size: number;
  /** New unknown y = t₀ + t₁u + t₂u² + t₃u³ + t₄u⁴. */
  t: Complex[];
  /** y⁵ + Ay + B = 0. */
  A: Complex;
  B: Complex;
  /** y = stretch · w with w⁵ + w + a = 0. */
  stretch: Complex;
  a: Complex;
  w: Complex[];
  y: Complex[];
  roots: Complex[];
  /** How far the coefficients of (x − x₁)…(x − x₅) are from the given ones, in proportion. */
  residual: number;
}
const BITS = 420;
/** Turns a quintic into y⁵ + Ay + B = 0 without knowing a root, solves that with BR, and goes back. Null when a step degenerates. Everything but BR itself is worked out to 120 digits, because much cancels on the way. */
export function solveByBring(original: readonly Complex[]): BringWork | null {
  if (original.length !== 6 || abs(original[5]) < 1e-12) return null;
  const F = new Fixed(BITS);
  const ZERO = F.int(big(0));
  const ONE = F.int(big(1));
  const over = (a: Fix, n: number): Fix => ({ re: a.re / big(n), im: a.im / big(n) });
  const minus = (a: Fix): Fix => ({ re: -a.re, im: -a.im });
  const small = (a: Fix) => abs(F.number(a));
  const lead = F.from(original[5]);
  const shifted = original.map((c) => F.div(F.from(c), lead));
  const middle = over(minus(shifted[4]), 5);
  for (let i = 0; i < 5; i++) for (let j = 4; j >= i; j--) shifted[j] = F.add(shifted[j], F.mul(shifted[j + 1], middle));
  const reach = Math.max(...shifted.slice(0, 5).map((c, i) => small(c) ** (1 / (5 - i))));
  if (!(reach > 1e-9)) return null;
  const size = 2 ** Math.ceil(Math.log2(reach));
  const p = shifted.map((c, i) => F.mul(c, F.from(cx(size ** (i - 5)))));
  // Sums of the powers of the roots, from the coefficients alone.
  const s: Fix[] = [F.int(big(5))];
  for (let k = 1; k <= 20; k++) {
    let v = k <= 5 ? F.mul(p[5 - k], F.int(big(-k))) : ZERO;
    for (let j = 1; j < k && j <= 5; j++) v = F.sub(v, F.mul(p[5 - j], s[k - j]));
    s.push(v);
  }
  type Lin = Fix[];
  const times = (a: Lin, b: Lin): Lin => { const out = new Array<Fix>(a.length + b.length - 1).fill(ZERO); a.forEach((x, i) => b.forEach((y, j) => (out[i + j] = F.add(out[i + j], F.mul(x, y))))); return out; };
  const total = (q: Lin) => q.reduce((t, c, i) => F.add(t, F.mul(c, s[i])), ZERO);
  const mix = (u: Lin, v: Lin, k: Fix): Lin => u.map((c, i) => F.add(c, F.mul(v[i], k)));
  const widest = (u: Lin) => Math.max(...u.map(small));
  // u, u², u³, u⁴ with their averages taken off, so that the sum of y is 0 from the start.
  const basis = [1, 2, 3, 4].map((k): Lin => Array.from({ length: 5 }, (_, i) => (i === k ? ONE : i === 0 ? over(minus(s[k]), 5) : ZERO)));
  const dot = (u: Lin, v: Lin) => total(times(u, v));
  let best: BringWork | null = null;
  for (const order of [[0, 1, 2, 3], [3, 2, 1, 0], [1, 3, 0, 2], [2, 0, 3, 1]]) {
    // Make the sum of squares into w₁² + w₂² + w₃² + w₄²; each step takes one square root.
    const e: Lin[] = [];
    for (const i of order) {
      const clear = (v: Lin) => e.reduce((r, u) => mix(r, u, minus(dot(r, u))), v);
      let v = clear(basis[i]);
      let q = dot(v, v);
      for (let j = 0; j < 4 && small(q) < 1e-9 * widest(v) ** 2; j++) if (j !== i) { v = clear(mix(basis[i], basis[j], F.from(cx(0.7, 0.4)))); q = dot(v, v); }
      if (small(q) < 1e-30) break;
      const k = F.div(ONE, F.root(q, 2));
      e.push(v.map((c) => F.mul(c, k)));
    }
    if (e.length < 4) continue;
    // Along (i, 1, 0, 0)·m + (0, 0, i, 1)·n the squares cancel for every m and n.
    const I = F.from(cx(0, 1));
    const [g, h] = [mix(e[1], e[0], I), mix(e[3], e[2], I)];
    const cube = (a: Lin, b: Lin, c: Lin) => total(times(times(a, b), c));
    // The sum of cubes along the line: a cubic for m with n = 1.
    const k = [cube(h, h, h), F.mul(cube(g, h, h), F.int(big(3))), F.mul(cube(g, g, h), F.int(big(3))), cube(g, g, g)];
    let ms: (Fix | null)[] = [null];
    if (small(k[3]) > 1e-25 * Math.max(...k.map(small))) {
      const [c, b, a] = k.slice(0, 3).map((v) => F.div(v, k[3]));
      const third = over(a, 3);
      const P = over(F.sub(b, F.mul(a, third)), 3);
      const Q = over(F.add(F.sub(F.mul(F.mul(third, F.mul(third, third)), F.int(big(2))), F.mul(third, b)), c), 2);
      const d = F.root(F.add(F.mul(Q, Q), F.mul(P, F.mul(P, P))), 2);
      const [one, two] = [F.sub(d, Q), F.sub(minus(d), Q)];
      const u = F.root(small(one) > small(two) ? one : two, 3);
      if (small(u) < 1e-60) ms = [minus(third)];
      else {
        const start = F.number(u);
        ms = [0, 1, 2].map((j) => { const v = j ? F.root(F.mul(u, F.mul(u, u)), 3, mul(start, polar(1, (2 * Math.PI * j) / 3))) : u; return F.sub(F.sub(v, F.div(P, v)), third); });
      }
    }
    for (const m of ms) {
      const raw = m ? mix(h, g, m) : g;
      const top = widest(raw);
      if (!(top > 1e-25) || !Number.isFinite(top)) continue;
      const t = raw.map((c) => F.mul(c, F.from(cx(1 / top))));
      const t2 = times(t, t);
      const t4 = times(t2, t2);
      const A = over(minus(total(t4)), 4);
      const B = over(minus(total(times(t4, t))), 5);
      if (small(A) < 1e-40) continue;
      const stretch = F.root(A, 4);
      const st2 = F.mul(stretch, stretch);
      const a = F.div(B, F.mul(F.mul(st2, st2), stretch));
      const w = [0, 1, 2, 3, 4].map((b) => bring(F.number(a), b));
      const y = w.map((v) => F.mul(F.from(v), stretch));
      const back = y.map((v) => common(F, p, t, v));
      if (back.some((r) => !r)) continue;
      const mid = F.number(middle);
      const roots = (back as Complex[]).map((r) => add(mid, scale(r, size)));
      const work: BringWork = { middle: mid, size, t: t.map((c) => F.number(c)), A: F.number(A), B: F.number(B), stretch: F.number(stretch), a: F.number(a), w, y: y.map((v) => F.number(v)), roots, residual: mismatch(original, roots, size + abs(mid)) };
      if (Number.isFinite(work.residual) && (!best || work.residual < best.residual)) best = work;
      if (best && best.residual < 1e-11) return best;
    }
  }
  return best;
}
/** How far (x − x₁)…(x − x₅) is from the polynomial, in proportion to numbers of the given reach. */
function mismatch(p: readonly Complex[], roots: readonly Complex[], reach: number): number {
  const again = roots.reduce<Complex[]>((q, r) => [cx(0), ...q].map((c, i) => sub(c, i < q.length ? mul(r, q[i]) : cx(0))), [cx(1)]);
  return Math.max(...again.map((c, i) => abs(sub(c, div(p[i], p[p.length - 1]))) / reach ** (p.length - 1 - i)));
}
/** The common root of p(u) and t(u) − y, by Euclid’s algorithm. */
function common(F: Fixed, p: readonly Fix[], t: readonly Fix[], y: Fix): Complex | null {
  const size = (c: Fix) => abs(F.number(c));
  let a = p.slice();
  let b = t.map((c, i) => (i ? c : F.sub(c, y)));
  while (b.length > 2) {
    while (b.length > 2 && size(b[b.length - 1]) < 1e-40) b = b.slice(0, -1);
    if (b.length === 2) break;
    const r = a.slice();
    for (let i = r.length - 1; i >= b.length - 1; i--) { const q = F.div(r[i], b[b.length - 1]); for (let j = 0; j < b.length; j++) r[i - b.length + 1 + j] = F.sub(r[i - b.length + 1 + j], F.mul(q, b[j])); }
    a = b;
    b = r.slice(0, b.length - 1);
  }
  return size(b[1]) > 1e-60 ? F.number(F.div({ re: -b[0].re, im: -b[0].im }, b[1])) : null;
}
