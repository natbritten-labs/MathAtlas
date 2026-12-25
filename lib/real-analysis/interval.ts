/**
 * Interval arithmetic for the formulas a reader types. Given an interval X, a compiled formula
 * returns an interval that certainly contains every value the formula takes on X. That is what lets
 * a demo say "this δ works for every x", which no amount of sampling can.
 *
 * - Every operation rounds outwards. Sums, products, quotients and square roots are correctly
 *   rounded by IEEE arithmetic, so one unit in the last place is enough. The elementary functions
 *   are not, so they are widened by four.
 * - The enclosure is of the values at points where the formula is defined. No such point: null.
 * - `cont` is true only when the formula is certainly defined and continuous on all of X.
 * - 0/0 at a chosen point is handled by Cauchy's mean value theorem: if n and d both vanish at a,
 *   then n(x)/d(x) = n′(ξ)/d′(ξ) for some ξ between a and x.
 */
import { dependsOn, diff, evaluate, type Expr, type FnName } from '@/lib/calculus/expr';

export interface Iv {
  lo: number;
  hi: number;
  cont: boolean;
}
type MaybeIv = Iv | null;

const EPS = Number.EPSILON;
const TINY = Number.MIN_VALUE;
const TAU = 2 * Math.PI;

export const iv = (lo: number, hi = lo, cont = true): Iv => ({ lo, hi, cont });
const down = (v: number, k = 1) => (Number.isFinite(v) ? v - Math.abs(v) * EPS * k - TINY : v);
const up = (v: number, k = 1) => (Number.isFinite(v) ? v + Math.abs(v) * EPS * k + TINY : v);

/** a + b rounded down or up, unchanged when the sum is exact. */
function addDown(a: number, b: number): number {
  const s = a + b;
  if (Number.isNaN(s)) return -Infinity;
  if (!Number.isFinite(s)) return s === Infinity && Number.isFinite(a) && Number.isFinite(b) ? Number.MAX_VALUE : s;
  const bb = s - a;
  return a - (s - bb) + (b - bb) === 0 ? s : down(s);
}
const addUp = (a: number, b: number) => -addDown(-a, -b);

/** Products and quotients of whole numbers below 2⁵³ come out exact, and stay unwidened. */
const safe = Number.isSafeInteger;
function mulDown(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  const p = a * b;
  return safe(a) && safe(b) && safe(p) ? p : Number.isFinite(a) && Number.isFinite(b) && p === Infinity ? Number.MAX_VALUE : down(p);
}
const mulUp = (a: number, b: number) => -mulDown(-a, b);
function divDown(a: number, b: number): number {
  if (a === 0) return 0;
  if (!Number.isFinite(b)) return Number.isFinite(a) ? (a < 0 !== b < 0 ? -TINY : 0) : a < 0 !== b < 0 ? -Infinity : 0;
  const q = a / b;
  return safe(a) && safe(b) && safe(q) && q * b === a ? q : Number.isFinite(a) && q === Infinity ? Number.MAX_VALUE : down(q);
}
const divUp = (a: number, b: number) => -divDown(-a, b);

export const hull = (a: MaybeIv, b: MaybeIv): MaybeIv => (!a ? b : !b ? a : { lo: Math.min(a.lo, b.lo), hi: Math.max(a.hi, b.hi), cont: a.cont && b.cont });
const negIv = (a: Iv): Iv => ({ lo: -a.hi, hi: -a.lo, cont: a.cont });
const addIv = (a: Iv, b: Iv): Iv => ({ lo: addDown(a.lo, b.lo), hi: addUp(a.hi, b.hi), cont: a.cont && b.cont });
export const subIv = (a: Iv, b: Iv): Iv => addIv(a, negIv(b));

function mulIv(a: Iv, b: Iv): Iv {
  const pairs = [[a.lo, b.lo], [a.lo, b.hi], [a.hi, b.lo], [a.hi, b.hi]] as const;
  let lo = Infinity;
  let hi = -Infinity;
  for (const [p, q] of pairs) {
    lo = Math.min(lo, mulDown(p, q));
    hi = Math.max(hi, mulUp(p, q));
  }
  return { lo, hi, cont: a.cont && b.cont };
}

function divIv(a: Iv, b: Iv): MaybeIv {
  if (b.lo === 0 && b.hi === 0) return null;
  const cont = a.cont && b.cont;
  if (b.lo > 0 || b.hi < 0) {
    const pairs = [[a.lo, b.lo], [a.lo, b.hi], [a.hi, b.lo], [a.hi, b.hi]] as const;
    let lo = Infinity;
    let hi = -Infinity;
    for (const [p, q] of pairs) {
      lo = Math.min(lo, divDown(p, q));
      hi = Math.max(hi, divUp(p, q));
    }
    return { lo, hi, cont };
  }
  if (a.lo === 0 && a.hi === 0) return iv(0, 0, false);
  if (b.lo < 0 && b.hi > 0) return iv(-Infinity, Infinity, false);
  // the divisor has one sign and reaches 0 at an end, so 1/b runs off to infinity on one side
  const inv = b.lo === 0 ? iv(divDown(1, b.hi), Infinity, false) : iv(-Infinity, divUp(1, b.lo), false);
  return mulIv(a, inv);
}

function monotone(f: (v: number) => number, a: Iv, exact?: (v: number) => boolean): Iv {
  const [p, q] = [f(a.lo), f(a.hi)];
  return { lo: exact?.(a.lo) ? p : down(p, 4), hi: exact?.(a.hi) ? q : up(q, 4), cont: a.cont };
}
/** Keep the part of a inside [lo, hi]; the result is discontinuous (undefined somewhere) if anything was cut. */
function clip(a: Iv, lo: number, hi: number): MaybeIv {
  if (a.hi < lo || a.lo > hi) return null;
  return { lo: Math.max(a.lo, lo), hi: Math.min(a.hi, hi), cont: a.cont && a.lo >= lo && a.hi <= hi };
}
const isZero = (v: number) => v === 0;

function sinShift(a: Iv, shift: number): Iv {
  if (!(a.hi - a.lo < TAU) || Math.max(Math.abs(a.lo), Math.abs(a.hi)) > 1e12) return iv(-1, 1, a.cont);
  const f = shift ? Math.cos : Math.sin;
  if (a.lo === 0 && a.hi === 0) return iv(shift, shift, a.cont);
  const [p, q] = [f(a.lo), f(a.hi)];
  let lo = Math.max(-1, down(Math.min(p, q), 4));
  let hi = Math.min(1, up(Math.max(p, q), 4));
  // is there a crest (or a trough) in between? Decided generously, so that rounding cannot hide one
  const slack = 1e-15 * Math.max(1, Math.abs(a.lo), Math.abs(a.hi));
  const meets = (at: number) => Math.floor((a.hi + slack - at) / TAU + 1e-15) >= Math.ceil((a.lo - slack - at) / TAU - 1e-15);
  if (meets(shift ? 0 : Math.PI / 2)) hi = 1;
  if (meets(shift ? Math.PI : -Math.PI / 2)) lo = -1;
  return { lo, hi, cont: a.cont };
}

function tanIv(a: Iv): Iv {
  if (a.lo === 0 && a.hi === 0) return iv(0, 0, a.cont);
  const slack = 1e-15 * Math.max(1, Math.abs(a.lo), Math.abs(a.hi));
  const poles = Math.floor((a.hi + slack) / Math.PI - 0.5 + 1e-15) >= Math.ceil((a.lo - slack) / Math.PI - 0.5 - 1e-15);
  if (poles || !(a.hi - a.lo < Math.PI) || Math.max(Math.abs(a.lo), Math.abs(a.hi)) > 1e12) return iv(-Infinity, Infinity, false);
  return monotone(Math.tan, a, isZero);
}

function absIv(a: Iv): Iv {
  if (a.lo >= 0) return a;
  if (a.hi <= 0) return negIv(a);
  return { lo: 0, hi: Math.max(-a.lo, a.hi), cont: a.cont };
}

function sqrtIv(a: Iv): MaybeIv {
  const b = clip(a, 0, Infinity);
  return b && monotone(Math.sqrt, b, (v) => safe(v) && Number.isInteger(Math.sqrt(v)));
}

function lnIv(a: Iv): MaybeIv {
  if (a.hi <= 0) return null;
  const b = clip(a, 0, Infinity)!;
  return { ...monotone(Math.log, b, (v) => v === 1), cont: a.cont && a.lo > 0 };
}
const expIv = (a: Iv): Iv => {
  const r = monotone(Math.exp, a, isZero);
  return { ...r, lo: Math.max(0, r.lo), hi: a.hi < 800 && r.hi === Infinity ? Infinity : r.hi };
};

const coshIv = (a: Iv): Iv => ({ ...monotone(Math.cosh, absIv(a), isZero) });

function applyFn(f: FnName, a: Iv): MaybeIv {
  switch (f) {
    case 'sin': return sinShift(a, 0);
    case 'cos': return sinShift(a, 1);
    case 'tan': return tanIv(a);
    case 'sec': return divIv(iv(1), sinShift(a, 1));
    case 'csc': return divIv(iv(1), sinShift(a, 0));
    case 'cot': return divIv(sinShift(a, 1), sinShift(a, 0));
    case 'asin': {
      const b = clip(a, -1, 1);
      return b && monotone(Math.asin, b, isZero);
    }
    case 'acos': {
      const b = clip(a, -1, 1);
      return b && { lo: Math.max(0, down(Math.acos(b.hi), 4)), hi: up(Math.acos(b.lo), 4), cont: b.cont };
    }
    case 'atan': return monotone(Math.atan, a, isZero);
    case 'sinh': return monotone(Math.sinh, a, isZero);
    case 'cosh': return coshIv(a);
    case 'tanh': {
      const r = monotone(Math.tanh, a, isZero);
      return { ...r, lo: Math.max(-1, r.lo), hi: Math.min(1, r.hi) };
    }
    case 'exp': return expIv(a);
    case 'ln': return lnIv(a);
    case 'log10': {
      const l = lnIv(a);
      return l && divIv(l, iv(down(Math.LN10), up(Math.LN10)));
    }
    case 'sqrt': return sqrtIv(a);
    case 'cbrt': return monotone(Math.cbrt, a, isZero);
    case 'abs': return absIv(a);
    case 'sign': return { lo: Math.sign(a.lo), hi: Math.sign(a.hi), cont: a.cont && (a.lo > 0 || a.hi < 0 || a.lo === a.hi) };
    default: throw new Error(`${f} is not a function of a real number here`);
  }
}

function intPow(a: Iv, n: number): MaybeIv {
  if (n === 0) return iv(1, 1, a.cont);
  if (n < 0) {
    const p = intPow(a, -n);
    return p && divIv(iv(1), p);
  }
  const at = (v: number, dir: 1 | -1) => {
    // repeated multiplication with every step rounded the same way
    let r = 1;
    const m = Math.abs(v);
    for (let k = 0; k < n && r !== Infinity && r !== 0; k++) r = dir > 0 ? mulUp(r, m) : Math.max(0, mulDown(r, m));
    return r;
  };
  if (n > 200) return expIv(mulIv(iv(n), lnIv(absIv(a)) ?? iv(-Infinity)));
  if (n % 2 === 0) {
    const b = absIv(a);
    return { lo: at(b.lo, -1), hi: at(b.hi, 1), cont: a.cont };
  }
  return { lo: a.lo < 0 ? -at(a.lo, 1) : at(a.lo, -1), hi: a.hi < 0 ? -at(a.hi, -1) : at(a.hi, 1), cont: a.cont };
}

/** aᵇ for b > 0 on a ≥ 0, monotone in a. */
function rootPow(a: Iv, b: number): Iv {
  const f = (v: number) => Math.pow(v, b);
  return { lo: Math.max(0, down(f(a.lo), 8)), hi: up(f(a.hi), 8), cont: a.cont };
}

function constPow(a: Iv, b: number): MaybeIv {
  if (Number.isInteger(b) && Math.abs(b) <= 1e6) return intPow(a, b);
  if (b < 0) {
    const p = constPow(a, -b);
    return p && divIv(iv(1), p);
  }
  // an odd root of a negative number is real, as the parser's evaluator has it
  let parity = 0;
  for (let q = 3; q <= 15 && !parity; q += 2) if (Math.abs(b * q - Math.round(b * q)) < 1e-9) parity = Math.round(b * q) % 2 === 0 ? 1 : -1;
  const right = clip(a, 0, Infinity);
  const r = right && rootPow(right, b);
  if (!parity) return r;
  const left = clip(negIv(a), 0, Infinity);
  const l = left && rootPow(left, b);
  const h = hull(r, l && (parity > 0 ? l : negIv(l)));
  return h && { ...h, cont: a.cont };
}

type Eval = (x: Iv) => MaybeIv;

export interface IntervalFn {
  expr: Expr;
  /** An enclosure of the values on X, or null if the formula is defined nowhere on X. */
  on: (lo: number, hi: number) => MaybeIv;
  /** The value at one point, as an interval, or null if undefined there. */
  at: (x: number) => MaybeIv;
}

export interface CompileOptions {
  v?: string;
  /** A point where numerator and denominator may both vanish. */
  zero?: number;
  /** The variable only ever takes whole values, so (−1)ⁿ makes sense. */
  whole?: boolean;
}

/** Compile a formula of one variable to interval arithmetic, with a mean value form to sharpen it. */
export function compileInterval(e: Expr, options: CompileOptions = {}): IntervalFn {
  const { v = 'x', zero, whole = false } = options;
  const build = (n: Expr, depth: number): Eval => {
    switch (n.k) {
      case 'num': {
        const c = iv(n.v);
        return () => c;
      }
      case 'const': {
        if (n.n === 'i') throw new Error('i is not a real number');
        const w = n.n === 'π' ? Math.PI : Math.E;
        const c = iv(down(w), up(w));
        return () => c;
      }
      case 'var':
        if (n.n !== v) throw new Error(`Unknown name “${n.n}”`);
        return (x) => x;
      case 'neg': {
        const a = build(n.a, depth);
        return (x) => {
          const p = a(x);
          return p && negIv(p);
        };
      }
      case 'fn': {
        const a = build(n.a, depth);
        return (x) => {
          const p = a(x);
          return p && applyFn(n.f, p);
        };
      }
      case 'pow': {
        if (n.a.k === 'const' && n.a.n === 'e') {
          const b = build(n.b, depth);
          return (x) => {
            const q = b(x);
            return q && expIv(q);
          };
        }
        const a = build(n.a, depth);
        if (!dependsOn(n.b, v)) {
          const b = evaluate(n.b, {});
          return (x) => {
            const p = a(x);
            return p && constPow(p, b);
          };
        }
        const b = build(n.b, depth);
        return (x) => {
          const [p, q] = [a(x), b(x)];
          if (!p || !q) return null;
          if (whole && p.hi < 0) {
            const size = expIv(mulIv(q, lnIv(negIv(p))!));
            if (x.lo === x.hi && Number.isInteger(q.lo) && q.lo === q.hi) return q.lo % 2 === 0 ? size : negIv(size);
            return { lo: -size.hi, hi: size.hi, cont: false };
          }
          const l = lnIv(p);
          const r = l && expIv(mulIv(q, l));
          return p.lo <= 0 && q.hi > 0 ? hull(r, iv(0, 0, false)) : r;
        };
      }
      default: {
        const a = build(n.a, depth);
        const b = build(n.b, depth);
        if (n.k === 'div') {
          const quotient: Eval = (x) => {
            const [p, q] = [a(x), b(x)];
            return p && q && divIv(p, q);
          };
          if (zero === undefined || depth >= 4 || !dependsOn(n.a, v) || !dependsOn(n.b, v)) return quotient;
          const isNil = (f: Eval) => {
            const p = f(iv(zero));
            return !!p && p.lo === 0 && p.hi === 0;
          };
          if (!isNil(a) || !isNil(b)) return quotient;
          const [da, db] = [diff(n.a, v), diff(n.b, v)];
          const [top, bottom] = [build(da, depth + 1), build(db, depth + 1)];
          const ratio = build({ k: 'div', a: da, b: db }, depth + 1);
          return (x) => {
            const q = quotient(x);
            if (x.lo > zero || x.hi < zero || x.lo === x.hi) return q;
            // the hypotheses of Cauchy's mean value theorem, on all of x
            if (!a(x)?.cont || !b(x)?.cont || !top(x)?.cont || !bottom(x)?.cont) return q;
            const r = ratio(x);
            if (!r) return q;
            return { lo: Math.max(r.lo, q?.lo ?? -Infinity), hi: Math.min(r.hi, q?.hi ?? Infinity), cont: false };
          };
        }
        const op = n.k === 'add' ? addIv : n.k === 'sub' ? subIv : mulIv;
        // u·u is a square, whatever the parser made of it
        return (x) => {
          const [p, q] = [a(x), b(x)];
          return p && q && op(p, q);
        };
      }
    }
  };
  const f = build(e, 0);
  let slope: Eval | null = null;
  try {
    const d = diff(e, v);
    slope = build(d, 1);
  } catch {
    slope = null;
  }
  return {
    expr: e,
    at: (x) => f(iv(x)),
    on: (lo, hi) => {
      const X = iv(lo, hi);
      const direct = f(X);
      if (!direct || !direct.cont || !slope || lo === hi || !Number.isFinite(hi - lo)) return direct;
      const s = slope(X);
      if (!s || !Number.isFinite(s.lo) || !Number.isFinite(s.hi)) return direct;
      const m = (lo + hi) / 2;
      const c = f(iv(m));
      if (!c) return direct;
      const t = addIv(c, mulIv(s, subIv(X, iv(m))));
      return { lo: Math.max(direct.lo, t.lo), hi: Math.min(direct.hi, t.hi), cont: true };
    },
  };
}

export interface Bounds {
  /** The least value is certainly in [minLo, minHi], the greatest in [maxLo, maxHi]. */
  minLo: number;
  minHi: number;
  maxLo: number;
  maxHi: number;
  /** Points where the inner bounds are attained. */
  minAt: number;
  maxAt: number;
  cont: boolean;
}

/**
 * Certified bounds for the least and greatest value (strictly, infimum and supremum) on [lo, hi], by
 * splitting whichever piece leaves most in doubt. Stops at the tolerance or after `budget` splits,
 * and the bounds are honest either way.
 */
export function rangeOf(f: IntervalFn, lo: number, hi: number, tolerance = 1e-6, budget = 400): Bounds | null {
  const out: Bounds = { minLo: Infinity, minHi: Infinity, maxLo: -Infinity, maxHi: -Infinity, minAt: NaN, maxAt: NaN, cont: true };
  const probe = (x: number) => {
    const p = f.at(x);
    if (!p || Number.isNaN(p.lo + p.hi)) return;
    if (p.hi < out.minHi) [out.minHi, out.minAt] = [p.hi, x];
    if (p.lo > out.maxLo) [out.maxLo, out.maxAt] = [p.lo, x];
  };
  let cells: { lo: number; hi: number; e: Iv }[] = [];
  const push = (a: number, b: number) => {
    const e = f.on(a, b);
    if (!e) {
      out.cont = false;
      return;
    }
    probe((a + b) / 2);
    cells.push({ lo: a, hi: b, e });
  };
  probe(lo);
  probe(hi);
  push(lo, hi);
  for (let k = 0; k < budget && cells.length; k++) {
    let worst = -1;
    let gap = tolerance;
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i];
      const g = Math.max(out.minHi - c.e.lo, c.e.hi - out.maxLo);
      if (g > gap || Number.isNaN(g)) [worst, gap] = [i, g];
    }
    if (worst < 0) break;
    const c = cells[worst];
    const m = (c.lo + c.hi) / 2;
    if (!(m > c.lo && m < c.hi)) break;
    cells = cells.filter((_, i) => i !== worst);
    push(c.lo, m);
    push(m, c.hi);
  }
  if (!cells.length) return null;
  for (const c of cells) {
    out.minLo = Math.min(out.minLo, c.e.lo);
    out.maxHi = Math.max(out.maxHi, c.e.hi);
    out.cont = out.cont && c.e.cont;
  }
  return out;
}
