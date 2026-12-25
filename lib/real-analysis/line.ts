/** Moving about on the number line: the fractions that close in on a point, and the edge of a set. */
import { parse, type Expr } from '@/lib/calculus/expr';
import { enclose, sureContinued, type Enclosure } from './digits';
import { compileInterval } from './interval';
import { cmpQ, continuedQ, exact, mediant, powBig, q, simplestBetween, toNumber, type Q } from './rational';

export interface Neighbour {
  x: Q;
  /** x − target, negative below. */
  gap: number;
}
/**
 * A fraction far too simple to be this close by accident, such as 2 for sqrt(4). Digits can never prove
 * that the two are equal, so whoever shows it has to say so.
 */
export function seemsFraction(v: Enclosure): Q | null {
  const d = BigInt(1) << BigInt(v.bits);
  const x = simplestBetween(q(v.lo - BigInt(1), d), q(v.hi + BigInt(1), d));
  return x.d < BigInt(1) << BigInt(Math.floor(v.bits / 4)) ? x : null;
}

/**
 * The fractions met on the way down the Stern–Brocot tree to a number, one after the other. Each is
 * closer to the number than every fraction with a smaller denominator on its side. Stops at gaps
 * below 10^−places, or at the number itself if that is a fraction the tree reaches.
 */
export function closingIn(e: Expr, places: number, runLimit = 40): { list: Neighbour[]; hit: Q | null; seems: Q | null } {
  const bits = Math.ceil(places * 6.8) + 80;
  const v = enclose(e, bits);
  const D = BigInt(1) << BigInt(bits + 1);
  const mid = v.lo + v.hi;
  const gapOf = (x: Q) => toNumber({ n: x.n * D - mid * x.d, d: x.d * D });
  // a formula made of whole numbers and + − × ÷ is a fraction, known exactly
  const exactly = rationalValue(e);
  const hit = exactly && exactly.d < powBig(10, places) ? exactly : null;
  const seems = exactly ? null : seemsFraction(v);
  const end = hit ?? seems;
  const terms = end ? continuedQ(end) : sureContinued(v, 4 * places + 20);
  const list: Neighbour[] = [];
  let [p0, q0, p1, q1] = [BigInt(0), BigInt(1), BigInt(1), BigInt(0)];
  const floor = 10 ** -places;
  outer: for (const t of terms) {
    const most = Number(t > BigInt(runLimit) ? BigInt(runLimit) : t);
    for (let k = 1; k <= most; k++) {
      // long runs: the first few, then the last
      const step = k === most ? t : BigInt(k);
      const x = { n: step * p1 + p0, d: step * q1 + q0 };
      if (x.d === BigInt(0)) continue;
      const gap = gapOf(x);
      if (end && cmpQ(x, end) === 0) break outer;
      list.push({ x, gap });
      if (Math.abs(gap) < floor) break outer;
    }
    [p0, q0, p1, q1] = [p1, q1, t * p1 + p0, t * q1 + q0];
  }
  return { list, hit, seems };
}

/** The value of a formula built from numbers by + − × ÷ and whole powers, exactly; null for anything else. */
export function rationalValue(e: Expr, at?: Q): Q | null {
  switch (e.k) {
    case 'num':
      return exact(/^\d+(\.\d+)?$/.test(String(e.v)) ? String(e.v) : e.v);
    case 'var':
      return at ?? null;
    case 'neg': {
      const a = rationalValue(e.a, at);
      return a && { n: -a.n, d: a.d };
    }
    case 'pow': {
      const [a, b] = [rationalValue(e.a, at), rationalValue(e.b, at)];
      if (!a || !b || b.d !== BigInt(1)) return null;
      const k = Number(b.n);
      if (Math.abs(k) > 200 || (k < 0 && a.n === BigInt(0))) return null;
      return k >= 0 ? q(powBig(a.n, k), powBig(a.d, k)) : q(powBig(a.d, -k), powBig(a.n, -k));
    }
    case 'fn': {
      const a = rationalValue(e.a, at);
      return a && e.f === 'abs' ? { n: a.n < BigInt(0) ? -a.n : a.n, d: a.d } : null;
    }
    case 'const':
      return null;
    default: {
      const [a, b] = [rationalValue(e.a, at), rationalValue(e.b, at)];
      if (!a || !b) return null;
      if (e.k === 'add') return q(a.n * b.d + b.n * a.d, a.d * b.d);
      if (e.k === 'sub') return q(a.n * b.d - b.n * a.d, a.d * b.d);
      if (e.k === 'mul') return q(a.n * b.n, a.d * b.d);
      return b.n === BigInt(0) ? null : q(a.n * b.d, a.d * b.n);
    }
  }
}

/** The sign of a formula at a fraction, worked out to as many digits as that takes; 0 only when exactly 0; null if undecided or undefined. */
export function signAt(e: Expr, x: Q, most = 2048): -1 | 0 | 1 | null {
  const exactly = rationalValue(e, x);
  if (exactly) return exactly.n > BigInt(0) ? 1 : exactly.n < BigInt(0) ? -1 : 0;
  for (let bits = 64; bits <= most; bits *= 2) {
    let v: Enclosure;
    try {
      const lo = (x.n << BigInt(bits + 16)) / x.d;
      v = enclose(e, bits, { lo: lo - BigInt(1), hi: lo + BigInt(1), bits: bits + 16 });
    } catch {
      return null;
    }
    if (v.lo > BigInt(0)) return 1;
    if (v.hi < BigInt(0)) return -1;
  }
  return null;
}

export type Edge =
  | { kind: 'empty' }
  | { kind: 'unbounded' }
  | { kind: 'undecided' }
  /** The least upper bound lies in [lo, hi]. `at` is set when it is known to be this fraction. */
  | { kind: 'edge'; lo: number; hi: number; at: Q | null; jump: boolean };

/** The least upper bound of {x : f(x) < 0} within [from, to]; "unbounded" when the set reaches `to`. */
export function upperEdge(e: Expr, from: number, to: number): Edge {
  const f = compileInterval(e);
  const top = f.at(to);
  if (top && top.hi < 0) return { kind: 'unbounded' };
  // from the right, throw away every stretch where f is certainly not below 0
  const stack: [number, number][] = [[from, to]];
  let work = 40000;
  let doubt = false;
  while (stack.length && work-- > 0) {
    const [a, b] = stack.pop()!;
    const v = f.on(a, b);
    if (!v || v.lo >= 0) continue;
    const m = (a + b) / 2;
    if (b - a < 1e-13 * Math.max(1, Math.abs(b)) || m <= a || m >= b) {
      // something here may be below 0; is there certainly something just to the left?
      for (const back of [0, 1e-13, 1e-12, 1e-11, 1e-10, 1e-9]) {
        const p = f.at(a - back * Math.max(1, Math.abs(a)));
        if (p && p.hi < 0) {
          const [lo, hi] = [a - back * Math.max(1, Math.abs(a)), b];
          const guess = simplestBetween(exact(lo - 1e-12), exact(hi + 1e-12));
          const s = guess.d < BigInt(1000000) ? signAt(e, guess, 512) : null;
          // an edge at a fraction: f is exactly 0 there, or jumps there
          return { kind: 'edge', lo, hi, at: s === 0 ? guess : null, jump: !f.on(lo - 1e-9, hi + 1e-9)?.cont };
        }
      }
      doubt = true;
      continue;
    }
    stack.push([a, m], [m, b]);
  }
  return work <= 0 || doubt ? { kind: 'undecided' } : { kind: 'empty' };
}

/** The way down the Stern–Brocot tree from 0/1 and 1/0 (or from the whole numbers around it) to a fraction. */
export function treePath(target: Q, limit = 60): Q[] {
  const whole = target.n / target.d - (target.n < BigInt(0) && target.n % target.d !== BigInt(0) ? BigInt(1) : BigInt(0));
  let [a, b] = [q(whole), q(whole + BigInt(1))];
  const out: Q[] = [];
  if (cmpQ(a, target) === 0) return [a];
  while (out.length < limit) {
    const m = mediant(a, b);
    out.push(m);
    const c = cmpQ(target, m);
    if (c === 0) break;
    if (c < 0) b = m;
    else a = m;
  }
  return out;
}

/** The condition typed as "f(x) < g(x)", as one formula that is below 0 when it holds. */
export function readCondition(source: string): { expr: Expr; error: null } | { expr: null; error: string } {
  const parts = source.split('<');
  if (parts.length !== 2) return { expr: null, error: 'Write a condition with one < in it, such as x^2 < 2' };
  if (source.length > 120) return { expr: null, error: 'This condition is too long' };
  try {
    return { expr: { k: 'sub', a: parse(parts[0]), b: parse(parts[1]) }, error: null };
  } catch (err) {
    return { expr: null, error: err instanceof Error ? err.message : String(err) };
  }
}

/** One step of the hunt for a zero: the ends are exact fractions and f has opposite signs at them. */
export interface Trap {
  lo: Q;
  hi: Q;
  /** Sign at the lower end. */
  sign: -1 | 1;
}
export const half = (t: Trap): Q => q(t.lo.n * t.hi.d + t.hi.n * t.lo.d, BigInt(2) * t.lo.d * t.hi.d);
