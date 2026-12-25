/** Riemann's integral as Darboux had it: boxes certainly below the graph and boxes certainly above. */
import { addDown, iv, mulIv, rangeOf, subIv, type IntervalFn } from './interval';
import { fractionsBetween, q, toNumber } from './rational';

export interface Cell {
  a: number;
  b: number;
  /** Certain bounds: the least value is in [infLo, infHi], the greatest in [supLo, supHi]. */
  infLo: number;
  infHi: number;
  supLo: number;
  supHi: number;
  /** The formula certainly has a value all over the piece. */
  def: boolean;
}
function cellOf(f: IntervalFn, a: number, b: number): Cell | null {
  const r = rangeOf(f, a, b, 1e-5, 60);
  return r && { a, b, infLo: r.minLo, infHi: r.minHi, supLo: r.maxLo, supHi: r.maxHi, def: r.def };
}

export interface Squeeze {
  cells: Cell[];
  /** Σ inf·width and Σ sup·width, rounded so that the integral is certainly between them. */
  lower: number;
  upper: number;
  /** A piece where the formula has no value at all. */
  hole: boolean;
  /** Every point of the interval certainly has a value. */
  def: boolean;
}
export function squeeze(f: IntervalFn, cuts: readonly number[], known?: Map<string, Cell | null>): Squeeze {
  const cells: Cell[] = [];
  let [lower, upper, hole, def] = [0, 0, false, true];
  for (let k = 1; k < cuts.length; k++) {
    const [a, b] = [cuts[k - 1], cuts[k]];
    const key = `${a}|${b}`;
    let c = known?.get(key);
    if (c === undefined) {
      c = cellOf(f, a, b);
      if (known && known.size < 4000) known.set(key, c);
    }
    if (!c) {
      hole = true;
      def = false;
      continue;
    }
    cells.push(c);
    def &&= c.def;
    const width = subIv(iv(b), iv(a));
    lower = addDown(lower, mulIv(iv(c.infLo), width).lo);
    upper = -addDown(-upper, -mulIv(iv(c.supHi), width).hi);
  }
  return { cells, lower, upper, hole, def };
}

/** Where one more cut helps most: the middle of the piece with the largest gap between its two boxes. */
export function bestCut(s: Squeeze): number | null {
  let [best, at] = [0, null as number | null];
  for (const c of s.cells) {
    const waste = (c.supHi - c.infLo) * (c.b - c.a);
    if ((waste > best || (waste === Infinity && best !== Infinity)) && c.b - c.a > 1e-9) [best, at] = [waste, (c.a + c.b) / 2];
  }
  return at;
}

/** Fractions in [0, 1] whose popcorn is taller than ε: finitely many, so they can be boxed in as tightly as we like. */
export function tallKernels(epsilon: number): { x: number; q: number }[] {
  const most = Math.max(1, Math.ceil(1 / epsilon - 1e-9) - 1);
  return fractionsBetween(q(0), q(1), BigInt(most), 20000).list.map((f) => ({ x: toNumber(f), q: Number(f.d) }));
}
/** An upper sum for Thomae's function below 2ε: half of the allowance goes to the tall kernels, the rest of [0, 1] has height ε. */
export function popcornUpper(epsilon: number): { boxes: { a: number; b: number; h: number }[]; total: number; kernels: number } {
  const tall = tallKernels(epsilon);
  const w = epsilon / Math.max(1, tall.length);
  const spans: { a: number; b: number; h: number }[] = [];
  for (const k of tall) {
    const [a, b] = [Math.max(0, k.x - w / 2), Math.min(1, k.x + w / 2)];
    const last = spans[spans.length - 1];
    if (last && last.b >= a) [last.b, last.h] = [b, Math.max(last.h, 1 / k.q)];
    else spans.push({ a, b, h: 1 / k.q });
  }
  const boxes: { a: number; b: number; h: number }[] = [];
  let at = 0;
  for (const s of spans) {
    if (s.a > at) boxes.push({ a: at, b: s.a, h: epsilon });
    boxes.push(s);
    at = s.b;
  }
  if (at < 1) boxes.push({ a: at, b: 1, h: epsilon });
  return { boxes, total: boxes.reduce((t, b) => t + (b.b - b.a) * b.h, 0), kernels: tall.length };
}

/** The running area under straight pieces (which may jump): exact, since each piece is a trapezium. */
export function runningArea(x: readonly number[], y: readonly number[]): number[] {
  const out = [0];
  for (let k = 1; k < x.length; k++) out.push(out[k - 1] + ((x[k] - x[k - 1]) * (y[k] + y[k - 1])) / 2);
  return out;
}

/** Boxes certain to hold the graph over [lo, hi], refined `splits` times where the greatest or least value is most in doubt. */
export function enclosures(f: IntervalFn, lo: number, hi: number, splits: number): { a: number; b: number; lo: number; hi: number }[] {
  const on = (a: number, b: number) => {
    const e = f.on(a, b);
    return { a, b, lo: e ? e.lo : -Infinity, hi: e ? e.hi : Infinity };
  };
  const cells = [on(lo, hi)];
  let [top, low] = [-Infinity, Infinity];
  const probe = (x: number) => {
    const p = f.at(x);
    if (!p || Number.isNaN(p.lo + p.hi)) return;
    top = Math.max(top, p.lo);
    low = Math.min(low, p.hi);
  };
  [lo, hi, (lo + hi) / 2].forEach(probe);
  for (let k = 0; k < splits; k++) {
    let [worst, most] = [-1, 1e-12];
    cells.forEach((c, i) => {
      // a box without a bound goes first, and the widest of those before the others
      const doubt = Math.max(c.hi - top, low - c.lo);
      const gap = doubt === Infinity ? 1e300 * (c.b - c.a) : doubt;
      if (gap > most) [worst, most] = [i, gap];
    });
    if (worst < 0) break;
    const { a, b } = cells[worst];
    const m = (a + b) / 2;
    if (!(m > a && m < b)) break;
    probe((a + m) / 2);
    probe((m + b) / 2);
    cells.splice(worst, 1, on(a, m), on(m, b));
  }
  return cells;
}
