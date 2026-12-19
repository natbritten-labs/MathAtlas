import { sampleCurve, type Fn, type Point } from './formula';

/** Undoing a function: when it can be done, and how to do it numerically. */

export type Direction = 'rises' | 'falls';

/** Whether f is one-to-one on [lo, hi]: defined throughout and strictly rising or strictly falling. */
export function oneToOne(f: Fn, lo: number, hi: number, n = 600): Direction | null {
  let sign = 0;
  let prev = f(lo);
  if (!(hi > lo) || !Number.isFinite(prev)) return null;
  for (let i = 1; i <= n; i++) {
    const y = f(lo + ((hi - lo) * i) / n);
    if (!Number.isFinite(y)) return null;
    const s = Math.sign(y - prev);
    if (s === 0 || (sign !== 0 && s !== sign)) return null;
    sign = s;
    prev = y;
  }
  return sign > 0 ? 'rises' : 'falls';
}

/** The inputs in [x0, x1] that f sends to y: the crossings of a horizontal line. */
export function preimages(f: Fn, y: number, x0: number, x1: number, n = 800): number[] {
  const out: number[] = [];
  const add = (x: number) => {
    if (!out.some((o) => Math.abs(o - x) < (1e-6 + 1e-9 * Math.abs(x)) * Math.max(1, x1 - x0))) out.push(x);
  };
  for (const seg of sampleCurve(f, x0, x1, 1, n).segments) {
    for (let i = 0; i < seg.length; i++) {
      const [a, ya] = seg[i];
      if (ya === y) add(a);
      if (i === 0) continue;
      const [b, yb] = seg[i - 1];
      if ((ya - y) * (yb - y) < 0) add(solveBetween(f, y, b, a));
    }
  }
  return out.sort((p, q) => p - q);
}

/** The x between a and b with f(x) = y, found by halving. Assumes f(a) and f(b) are on either side of y. */
export function solveBetween(f: Fn, y: number, a: number, b: number): number {
  const sa = Math.sign(f(a) - y);
  for (let i = 0; i < 200; i++) {
    const mid = (a + b) / 2;
    if (mid === a || mid === b) break;
    if (Math.sign(f(mid) - y) === sa) a = mid;
    else b = mid;
  }
  return Math.abs(f(a) - y) <= Math.abs(f(b) - y) ? a : b;
}

/** The inverse of f restricted to [lo, hi], where it is one-to-one; NaN outside the values f takes. */
export function inverseOn(f: Fn, lo: number, hi: number): Fn {
  const [ya, yb] = [f(lo), f(hi)];
  return (y) => {
    if (y === ya) return lo;
    if (y === yb) return hi;
    return (y - ya) * (y - yb) < 0 ? solveBetween(f, y, lo, hi) : NaN;
  };
}

/** The halving search, step by step, for showing. */
export function halvingSteps(f: Fn, y: number, lo: number, hi: number, steps: number): { lo: number; hi: number; mid: number; value: number }[] {
  const out: { lo: number; hi: number; mid: number; value: number }[] = [];
  const rising = f(hi) > f(lo);
  for (let i = 0; i < steps; i++) {
    const mid = (lo + hi) / 2;
    const value = f(mid);
    out.push({ lo, hi, mid, value });
    if (value < y === rising) lo = mid;
    else hi = mid;
  }
  return out;
}

export const mirror = (points: readonly Point[]): Point[] => points.map(([x, y]) => [y, x]);

/** Operations a chain can be built from, each with its undoing. */
export type OpKind = 'add' | 'times' | 'cube' | 'square' | 'reciprocal' | 'exp2';

export interface Op {
  kind: OpKind;
  by: number;
}

export function applyOp({ kind, by }: Op, x: number): number {
  switch (kind) {
    case 'add':
      return x + by;
    case 'times':
      return x * by;
    case 'cube':
      return x ** 3;
    case 'square':
      return x * x;
    case 'reciprocal':
      return x === 0 ? NaN : 1 / x;
    case 'exp2':
      return 2 ** x;
  }
}

/** Undo one operation. Squaring is undone by the square root that is not negative. */
export function undoOp({ kind, by }: Op, y: number): number {
  switch (kind) {
    case 'add':
      return y - by;
    case 'times':
      return by === 0 ? NaN : y / by;
    case 'cube':
      return Math.cbrt(y);
    case 'square':
      return Math.sqrt(y);
    case 'reciprocal':
      return y === 0 ? NaN : 1 / y;
    case 'exp2':
      return y > 0 ? Math.log2(y) : NaN;
  }
}

export const runChain = (ops: readonly Op[], x: number): number[] => ops.reduce<number[]>((xs, op) => [...xs, applyOp(op, xs[xs.length - 1])], [x]);
export const undoChain = (ops: readonly Op[], y: number): number[] =>
  [...ops].reverse().reduce<number[]>((ys, op) => [...ys, undoOp(op, ys[ys.length - 1])], [y]);
