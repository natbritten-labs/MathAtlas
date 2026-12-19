import { compile1, toText, tryParse } from '@/lib/calculus/expr';

/**
 * Typed formulas and the curves they draw. A formula is read with the calculus modules' parser and
 * evaluated safely: anything without a finite real value (a square root of a negative, a division by
 * zero, an overflow) comes back as NaN and is drawn as a gap. Poles and jumps are found by halving the
 * interval between two samples, so a curve is never joined across them with a false vertical line.
 */

export type Fn = (x: number) => number;

export type Formula = { f: Fn; text: string; error: null } | { f: null; text: ''; error: string };

/** Longest formula accepted, which keeps parsing and drawing fast whatever is typed. */
export const MAX_FORMULA = 80;

/** Read a formula in `variable`. Here log means log₁₀, as on a calculator; ln is the natural log. */
export function readFormula(src: string, variable = 'x'): Formula {
  if (src.length > MAX_FORMULA) return { f: null, text: '', error: `Keep the formula under ${MAX_FORMULA} characters` };
  const parsed = tryParse(src.replace(/log(?!10)/g, 'log10'), [variable]);
  if (parsed.expr === null) return { f: null, text: '', error: parsed.error };
  const raw = compile1(parsed.expr, variable);
  return {
    f: (x) => {
      const y = raw(x);
      return Number.isFinite(y) ? y : NaN;
    },
    text: toText(parsed.expr),
    error: null,
  };
}

export type Point = readonly [number, number];

/** Why a curve breaks: the function has no value, runs off to infinity, or jumps. */
type BreakKind = 'gap' | 'pole' | 'jump' | 'hole';

interface Break {
  /** Where the break starts and ends; equal for a single point. */
  from: number;
  to: number;
  kind: BreakKind;
}

export interface SampledCurve {
  /** Connected pieces, each a list of points to join up. */
  segments: Point[][];
  breaks: Break[];
}

/** Close in on the edge between a point where f has a value and one where it has none. */
function edgeOfDomain(f: Fn, inside: number, outside: number): number {
  for (let i = 0; i < 60; i++) {
    const mid = (inside + outside) / 2;
    if (mid === inside || mid === outside) break;
    if (Number.isFinite(f(mid))) inside = mid;
    else outside = mid;
  }
  return inside;
}

/**
 * Follow the steepest half of [a, b] down to rounding level. A continuous function's change over the
 * interval shrinks to nothing; a jump or a pole keeps it large. Returns null when f is continuous.
 */
function findBreak(f: Fn, a: number, b: number, tolerance: number): { left: number; right: number; kind: BreakKind } | null {
  let ya = f(a);
  let yb = f(b);
  for (let i = 0; i < 60; i++) {
    if (Math.abs(yb - ya) <= tolerance) return null;
    const mid = (a + b) / 2;
    if (mid <= a || mid >= b) break;
    const ym = f(mid);
    if (!Number.isFinite(ym)) return { left: edgeOfDomain(f, a, mid), right: edgeOfDomain(f, b, mid), kind: 'gap' };
    if (Math.abs(ym - ya) >= Math.abs(yb - ym)) {
      b = mid;
      yb = ym;
    } else {
      a = mid;
      ya = ym;
    }
  }
  // Rounding alone makes neighbouring values of a huge but continuous function differ.
  if (Math.abs(yb - ya) <= 1e-6 * Math.max(Math.abs(ya), Math.abs(yb)) && ya * yb > 0) return null;
  const big = Math.max(Math.abs(ya), Math.abs(yb)) > 1e6;
  return { left: a, right: b, kind: big ? 'pole' : 'jump' };
}

/**
 * Sample y = f(x) for x0 ≤ x ≤ x1 into pieces that may honestly be joined up. `span` is the height of
 * the window the curve will be drawn in; changes smaller than a quarter of it are never examined.
 */
export function sampleCurve(f: Fn, x0: number, x1: number, span = 10, n = 400): SampledCurve {
  const segments: Point[][] = [];
  const breaks: Break[] = [];
  if (!(x1 > x0)) return { segments, breaks };
  const tolerance = Math.max(Math.abs(span) / 4, 1e-12);
  let current: Point[] = [];
  let prevX = x0;
  let prevY = f(x0);
  /** Right-hand end of the last piece, while f has no value. */
  let gapFrom: number | null = Number.isFinite(prevY) ? null : x0;
  if (Number.isFinite(prevY)) current.push([prevX, prevY]);
  const close = () => {
    if (current.length) segments.push(current);
    current = [];
  };
  for (let i = 1; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    const y = f(x);
    const here = Number.isFinite(y);
    if (here && gapFrom === null) {
      const brk = Math.abs(y - prevY) > tolerance ? findBreak(f, prevX, x, tolerance) : null;
      if (brk) {
        current.push([brk.left, f(brk.left)]);
        close();
        breaks.push({ from: brk.left, to: brk.right, kind: brk.kind === 'gap' ? gapKind(f, brk.left, brk.right) : brk.kind });
        current.push([brk.right, f(brk.right)]);
      }
      current.push([x, y]);
    } else if (here && gapFrom !== null) {
      const start = edgeOfDomain(f, x, prevX);
      breaks.push({ from: gapFrom, to: start, kind: gapKind(f, gapFrom, start) });
      gapFrom = null;
      current.push([start, f(start)]);
      if (start < x) current.push([x, y]);
    } else if (!here && gapFrom === null) {
      const end = edgeOfDomain(f, prevX, x);
      if (end > prevX) current.push([end, f(end)]);
      close();
      gapFrom = end;
    }
    prevX = x;
    prevY = y;
  }
  if (gapFrom !== null) breaks.push({ from: gapFrom, to: x1, kind: 'gap' });
  close();
  return { segments, breaks };
}

/** A gap that closes to a single point is a pole if f is huge beside it, otherwise a hole. */
function gapKind(f: Fn, left: number, right: number): BreakKind {
  if (right - left > 1e-9 * Math.max(1, Math.abs(left))) return 'gap';
  const ya = Math.abs(f(left));
  const yb = Math.abs(f(right));
  return Math.max(Number.isFinite(ya) ? ya : 0, Number.isFinite(yb) ? yb : 0) > 1e6 ? 'pole' : 'hole';
}

/** Where f has a value between x0 and x1, as closed-looking intervals (poles and holes split them). */
export function domainIntervals(curve: SampledCurve): [number, number][] {
  const out: [number, number][] = [];
  for (const seg of curve.segments) {
    const [a, b] = [seg[0][0], seg[seg.length - 1][0]];
    const last = out[out.length - 1];
    const joined = last && curve.breaks.some((br) => br.kind === 'jump' && br.from === last[1] && br.to === a);
    if (joined) last[1] = b;
    else out.push([a, b]);
  }
  return out;
}

/** The heights a sampled curve takes, as intervals; 'up' or 'down' flags a pole on that side. */
export function rangeOf(curve: SampledCurve): { intervals: [number, number][]; unboundedAbove: boolean; unboundedBelow: boolean } | null {
  const spans: [number, number][] = curve.segments.map((seg) => {
    let lo = Infinity;
    let hi = -Infinity;
    for (const [, y] of seg) {
      lo = Math.min(lo, y);
      hi = Math.max(hi, y);
    }
    return [lo, hi];
  });
  if (!spans.length) return null;
  spans.sort((p, q) => p[0] - q[0]);
  const intervals: [number, number][] = [];
  for (const [lo, hi] of spans) {
    const last = intervals[intervals.length - 1];
    if (last && lo <= last[1] + 1e-9 * Math.max(1, Math.abs(last[1]))) last[1] = Math.max(last[1], hi);
    else intervals.push([lo, hi]);
  }
  return { intervals, unboundedAbove: intervals[intervals.length - 1][1] > 1e6, unboundedBelow: intervals[0][0] < -1e6 };
}
