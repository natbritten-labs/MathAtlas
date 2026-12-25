/**
 * The adversary of the ε–δ game. Every verdict is one of three: "holds" (proved for every x by
 * interval arithmetic), "fails" (with a point x whose value is certainly outside the band), or
 * "undecided" (neither could be shown within the work allowed). Nothing is ever claimed from samples.
 */
import type { Expr } from '@/lib/calculus/expr';
import { about, addDown, compileInterval, iv, subIv, type IntervalFn, type Iv } from './interval';
import { tailOf } from './tail';

export type Verdict =
  /** `everywhere`: the formula certainly has a value at every x with 0 < |x − a| < δ. If not, the claim is about those x where it has one. */
  | { status: 'holds'; everywhere: boolean }
  /** There is no x near a at which the formula could be shown to have a value, so there is nothing to claim. */
  | { status: 'empty' }
  | { status: 'fails'; x: number; y: number } | { status: 'undecided'; x: number };

export interface Claim {
  /** Compiled with `zero: a`, so that a itself, which the definition leaves out, does not count as a hole. */
  f: IntervalFn;
  a: number;
  /** The limit claimed, as an interval so that values such as sin 1 can be used exactly. */
  limit: Iv;
}

const inside = (e: Iv, limit: Iv, eps: number) => {
  const d = subIv(e, limit);
  return d.lo > -eps && d.hi < eps;
};
/** A single point is a counterexample only if the formula certainly has a value there. */
const outside = (e: Iv, limit: Iv, eps: number) => {
  if (!e.def) return false;
  const d = subIv(e, limit);
  return d.lo >= eps || d.hi <= -eps;
};

const middleOf = (e: Iv) => Math.max(e.lo, -1e300) / 2 + Math.min(e.hi, 1e300) / 2;
/** Does f have a value at points as close to a as a double can tell apart? */
function reaches(f: IntervalFn, a: number, delta: number): boolean {
  const near = Math.max(Math.abs(a) * 1e-14, delta * 1e-14);
  for (let r = near, k = 0; k < 6; k++, r *= 1.37) for (const s of [1, -1]) if (f.at(a + s * r)?.def) return true;
  return false;
}

/** Points at which to look for a counterexample: spread evenly, and again crowding towards a. */
function* probes(a: number, delta: number): Generator<number> {
  for (let k = 1; k <= 60; k++) for (const s of [1, -1]) {
    yield a + s * delta * (k / 60) * 0.999999;
    yield a + s * delta * 0.88 ** k * 0.999;
  }
  for (let k = 1; k <= 160; k++) for (const s of [1, -1]) yield a + s * delta * ((k * 0.6180339887498949) % 1);
}

/** Is |f(x) − L| < ε whenever 0 < |x − a| < δ and f is defined at x? */
export function challenge({ f, a, limit }: Claim, eps: number, delta: number, budget = 1500): Verdict {
  const legal = (x: number) => x !== a && Math.abs(x - a) < delta;
  let best: { x: number; y: number; gap: number } | null = null;
  for (const x of probes(a, delta)) {
    if (!legal(x)) continue;
    const e = f.at(x);
    if (e && outside(e, limit, eps)) {
      const y = middleOf(e);
      const gap = Math.abs(y - (limit.lo + limit.hi) / 2);
      if (!best || gap > best.gap) best = { x, y, gap };
    }
  }
  if (best) return { status: 'fails', x: best.x, y: best.y };
  if (!reaches(f, a, delta)) return { status: 'empty' };
  const stack: [number, number][] = [[addDown(a, -delta), a], [a, -addDown(-a, -delta)]];
  let everywhere = true;
  let left = budget;
  let doubt = NaN;
  while (stack.length) {
    const [lo, hi] = stack.pop()!;
    const e = f.on(lo, hi);
    if (!e || inside(e, limit, eps)) {
      everywhere &&= !!e?.def;
      continue;
    }
    const m = (lo + hi) / 2;
    if (legal(m)) {
      const p = f.at(m);
      if (p && outside(p, limit, eps)) return { status: 'fails', x: m, y: middleOf(p) };
    }
    if (--left <= 0 || !(m > lo && m < hi)) {
      doubt = m;
      break;
    }
    stack.push([lo, m], [m, hi]);
  }
  return Number.isNaN(doubt) ? { status: 'holds', everywhere } : { status: 'undecided', x: doubt };
}

export interface BestDelta {
  /** The largest δ proved to work, or 0 if none was. */
  works: number;
  /** The smallest δ seen to fail, or Infinity if none was. */
  fails: number;
  /** A counterexample for `fails`. */
  witness: { x: number; y: number } | null;
}

/** The dividing line between the δ that work and those that do not, squeezed from both sides. */
export function bestDelta(claim: Claim, eps: number, max: number, steps = 24): BestDelta {
  const out: BestDelta = { works: 0, fails: Infinity, witness: null };
  const test = (d: number) => {
    const v = challenge(claim, eps, d, 500);
    if (v.status === 'holds') out.works = Math.max(out.works, d);
    if (v.status === 'fails' && d < out.fails) [out.fails, out.witness] = [d, { x: v.x, y: v.y }];
    return v.status;
  };
  if (test(max) === 'holds') return out;
  // find a scale at which some δ works, then close in
  let d = max / 2;
  for (let k = 0; k < 60 && !out.works; k++, d /= 4) test(d);
  if (!out.works) return out;
  let hi = Math.min(out.fails, max);
  let lo = out.works;
  for (let k = 0; k < steps && hi - lo > 1e-6 * hi; k++) {
    const m = hi / lo > 4 ? Math.sqrt(lo * hi) : (lo + hi) / 2;
    if (test(m) === 'holds') lo = m;
    else hi = m;
  }
  return out;
}

/* ---------------------------------------------------------------- one δ for a whole interval */

export interface Stretch {
  lo: number;
  hi: number;
  /** Ends that do not belong to the interval. */
  openLo?: boolean;
  openHi?: boolean;
}
export type PairVerdict = { status: 'holds'; everywhere: boolean } | { status: 'empty' } | { status: 'fails'; x: number; y: number } | { status: 'undecided' };

/** Is |f(x) − f(y)| < ε for all x, y in the interval with |x − y| < δ? */
export function challengePairs(f: IntervalFn, s: Stretch, eps: number, delta: number, f64: (x: number) => number): PairVerdict {
  const width = s.hi - s.lo;
  // sample evenly and crowding at each end, and slide a window of width δ along
  const xs: number[] = [];
  for (let k = 0; k <= 600; k++) xs.push(s.lo + (width * k) / 600);
  for (let k = 1; k <= 120; k++) xs.push(s.lo + width * 0.8 ** k, s.hi - width * 0.8 ** k);
  const legal = (x: number) => x >= s.lo && x <= s.hi && !(s.openLo && x === s.lo) && !(s.openHi && x === s.hi);
  const reach = Math.min(delta, width) * 0.999999;
  const found: { x: number; y: number; gap: number }[] = [];
  for (const x of xs) for (const t of [1, 0.5, 0.1]) {
    const y = Math.min(x + reach * t, s.hi);
    if (!legal(x) || !legal(y) || y <= x) continue;
    const gap = Math.abs(f64(x) - f64(y));
    if (gap >= eps) found.push({ x, y, gap });
  }
  found.sort((p, q) => q.gap - p.gap);
  for (const { x, y } of found.slice(0, 60)) {
    const [p, q] = [f.at(x), f.at(y)];
    if (p?.def && q?.def && outside(p, q, eps)) return { status: 'fails', x, y };
  }
  // certain ranges on cells, then every run of cells a pair closer than δ can straddle
  for (const m of [4, 16, 64]) {
    const n = Math.min(6000, Math.ceil((width * m) / delta));
    const w = width / n;
    // one more than needed when δ is a whole number of cells, so that rounding cannot hide a pair
    const reachCells = Math.floor((delta / w) * (1 + 1e-9)) + 1;
    const cells: (Iv | null)[] = [];
    for (let i = 0; i < n; i++) cells.push(f.on(s.lo + w * i, i === n - 1 ? s.hi : s.lo + w * (i + 1)));
    if (cells.every((c) => !c)) return { status: 'empty' };
    let ok = true;
    for (let i = 0; i < n && ok; i++) {
      let lo = Infinity;
      let hi = -Infinity;
      for (let j = i; j <= Math.min(n - 1, i + reachCells); j++) {
        const c = cells[j];
        if (!c) continue;
        lo = Math.min(lo, c.lo);
        hi = Math.max(hi, c.hi);
        if (!(subIv(iv(hi), iv(lo)).hi < eps)) {
          ok = false;
          break;
        }
      }
    }
    if (ok) return { status: 'holds', everywhere: cells.every((c) => !!c?.def) };
    if (n === 6000) break;
  }
  return { status: 'undecided' };
}

/** The largest δ proved to serve the whole interval, and the smallest seen to fail. */
export function bestCommonDelta(f: IntervalFn, s: Stretch, eps: number, f64: (x: number) => number): { works: number; fails: number } {
  let works = 0;
  let fails = Infinity;
  const test = (d: number) => {
    const v = challengePairs(f, s, eps, d, f64).status;
    if (v === 'holds') works = Math.max(works, d);
    if (v === 'fails') fails = Math.min(fails, d);
    return v;
  };
  const width = s.hi - s.lo;
  if (test(width * 1.01) === 'holds') return { works, fails };
  for (let d = width / 2, k = 0; k < 9 && !works; k++, d /= 3) test(d);
  if (!works) return { works, fails };
  let lo = works;
  let hi = Math.min(fails, width);
  for (let k = 0; k < 10 && hi - lo > 0.01 * hi; k++) {
    const m = Math.sqrt(lo * hi);
    if (test(m) === 'holds') lo = m;
    else hi = m;
  }
  return { works, fails };
}

/* ---------------------------------------------------------------- limits of sequences */

type TailVerdict = { status: 'holds' } | { status: 'fails'; n: number; y: number } | { status: 'hole'; n: number } | { status: 'undecided'; checked: number };

export interface TailJudge {
  /** Is |aₙ − L| < ε for every whole n ≥ N? A term without a value counts as a hole, not as a success. */
  judge: (N: number, limit: number, eps: number) => TailVerdict;
}

export function tailJudge(e: Expr, f: (n: number) => number): TailJudge {
  const direct = compileInterval(e, { v: 'n', whole: true });
  const tail = tailOf(e);
  const CHECK = 4000;
  return {
    judge: (N, limit, eps) => {
      const L = about(limit);
      for (let n = N; n < N + CHECK; n++) {
        const y = f(n);
        if (Math.abs(y - limit) < eps * (1 - 1e-9)) continue;
        const e1 = direct.at(n);
        if (!e1) return { status: 'hole', n };
        if (outside(e1, L, eps)) return { status: 'fails', n, y: middleOf(e1) };
      }
      // further out, look at widely spread terms before trying to prove anything
      for (let k = 0; k < 400; k++) {
        const n = Math.floor((N + CHECK) * 1.05 ** (k / 2));
        if (n > 1e9) break;
        const y = f(n);
        if (Math.abs(y - limit) < eps * (1 - 1e-9)) continue;
        const e1 = direct.at(n);
        if (!e1) return { status: 'hole', n };
        if (outside(e1, L, eps)) return { status: 'fails', n, y: middleOf(e1) };
      }
      // a proof for the whole tail: one interval for the far end, finite stretches before it
      const prove = (from: number): boolean => {
        if (!tail.form || !tail.defined(from)) return false;
        const stack: [number, number][] = [[0, (1 / from) * (1 + 2 ** -50)]];
        let left = 300;
        while (stack.length) {
          const [lo, hi] = stack.pop()!;
          const enc = tail.form.on(lo, hi);
          if (!enc) return false;
          if (inside(enc, L, eps)) continue;
          if (--left <= 0) return false;
          stack.push([lo, (lo + hi) / 2], [(lo + hi) / 2, hi]);
        }
        return true;
      };
      const each = (n: number) => {
        const p = direct.at(n);
        return !!p?.def && inside(p, L, eps);
      };
      if (prove(N)) return { status: 'holds' };
      // the first few thousand terms one at a time, the rest by the tail
      if (prove(N + CHECK)) {
        for (let n = N; n < N + CHECK; n++) if (!each(n)) return { status: 'undecided', checked: n };
        return { status: 'holds' };
      }
      return { status: 'undecided', checked: N + CHECK };
    },
  };
}
