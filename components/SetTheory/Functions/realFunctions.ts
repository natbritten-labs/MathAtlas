/**
 * Real functions with a chosen domain and codomain, for the line-test demo.
 *
 * Each function is cut at its turning points (and at 0 for 1/x) into pieces on which it is
 * continuous and strictly monotonic. On such a piece a horizontal line y = c meets the graph at most
 * once, and the piece's image is the interval between its end values (an end value counts only if
 * that end of the piece is in the domain). So, exactly:
 *  - the image f(D) is the union of the pieces' images;
 *  - f(x) = c has as many solutions as there are pieces whose image contains c;
 *  - f is injective on D exactly when the pieces' images do not overlap;
 *  - f is a function D → C when f(D) ⊆ C, and it is surjective when C ⊆ f(D).
 * sin x on an unbounded domain has infinitely many pieces and is handled on its own: its image is
 * [−1, 1] and every c in it is reached infinitely often.
 *
 * Intervals have open infinite ends; `lo === hi` with both ends closed is a single point.
 */

export interface Interval {
  lo: number;
  hi: number;
  loClosed: boolean;
  hiClosed: boolean;
}

export type IntervalId = 'R' | 'nonneg' | 'halfPi' | 'pos' | 'unit';
export type RealFunctionId = 'square' | 'cube' | 'exp' | 'sin' | 'recip' | 'abs' | 'cubicMinus' | 'linear';

const HALF_PI = Math.PI / 2;
const TURN = 1 / Math.sqrt(3);

/** The domain and codomain menus share these intervals. */
export const DOMAINS: Record<IntervalId, { label: string; interval: Interval }> = {
  R: { label: 'ℝ', interval: { lo: -Infinity, hi: Infinity, loClosed: false, hiClosed: false } },
  nonneg: { label: '[0, ∞)', interval: { lo: 0, hi: Infinity, loClosed: true, hiClosed: false } },
  halfPi: { label: '[−π/2, π/2]', interval: { lo: -HALF_PI, hi: HALF_PI, loClosed: true, hiClosed: true } },
  pos: { label: '(0, ∞)', interval: { lo: 0, hi: Infinity, loClosed: false, hiClosed: false } },
  unit: { label: '[−1, 1]', interval: { lo: -1, hi: 1, loClosed: true, hiClosed: true } },
};

interface RealFunction {
  /** How the menu and readouts write it (plain text with Unicode scripts). */
  label: string;
  f: (x: number) => number;
  /** Turning points (where it changes direction) and points where it is undefined. */
  breaks: readonly number[];
  /** A point where f is undefined (1/x at 0). */
  hole?: number;
  /** The limit at ±∞ or at the hole, approached from `side` (+1 from the right, −1 from the left). */
  limit: (x: number, side: 1 | -1) => number;
  /** The inverse, named, for when the chosen restriction is a bijection. */
  inverse: string | null;
  /** sin x: periodic, handled separately on unbounded domains. */
  periodic?: boolean;
}

const oddLimit = (x: number) => (x > 0 ? Infinity : -Infinity);

export const REAL_FUNCTIONS: Record<RealFunctionId, RealFunction> = {
  square: { label: 'x²', f: (x) => x * x, breaks: [0], limit: () => Infinity, inverse: '√x' },
  cube: { label: 'x³', f: (x) => x * x * x, breaks: [], limit: oddLimit, inverse: '∛x' },
  exp: { label: 'eˣ', f: Math.exp, breaks: [], limit: (x) => (x > 0 ? Infinity : 0), inverse: 'ln x' },
  sin: { label: 'sin x', f: Math.sin, breaks: [-HALF_PI, HALF_PI], limit: () => NaN, inverse: 'arcsin x', periodic: true },
  recip: {
    label: '1/x',
    f: (x) => 1 / x,
    breaks: [0],
    hole: 0,
    limit: (x, side) => (Number.isFinite(x) ? (side > 0 ? Infinity : -Infinity) : 0),
    inverse: '1/x',
  },
  abs: { label: '|x|', f: Math.abs, breaks: [0], limit: () => Infinity, inverse: 'x' },
  cubicMinus: { label: 'x³ − x', f: (x) => x * x * x - x, breaks: [-TURN, TURN], limit: oddLimit, inverse: null },
  linear: { label: '2x + 1', f: (x) => 2 * x + 1, breaks: [], limit: oddLimit, inverse: '(x − 1)/2' },
};

// ---------- intervals ----------

function isEmpty(i: Interval): boolean {
  return i.lo > i.hi || (i.lo === i.hi && !(i.loClosed && i.hiClosed));
}

export function contains(i: Interval, x: number): boolean {
  return (x > i.lo || (x === i.lo && i.loClosed)) && (x < i.hi || (x === i.hi && i.hiClosed));
}

function intersect(a: Interval, b: Interval): Interval {
  const lo = Math.max(a.lo, b.lo);
  const hi = Math.min(a.hi, b.hi);
  const loClosed = (a.lo === lo ? a.loClosed : true) && (b.lo === lo ? b.loClosed : true) && Number.isFinite(lo);
  const hiClosed = (a.hi === hi ? a.hiClosed : true) && (b.hi === hi ? b.hiClosed : true) && Number.isFinite(hi);
  return { lo, hi, loClosed, hiClosed };
}

/** a ∖ (b₁ ∪ b₂ ∪ …), as a list of disjoint non-empty intervals. */
function subtract(a: Interval, bs: readonly Interval[]): Interval[] {
  let parts = isEmpty(a) ? [] : [a];
  for (const b of bs) {
    const next: Interval[] = [];
    for (const p of parts) {
      const left = intersect(p, { lo: -Infinity, hi: b.lo, loClosed: false, hiClosed: !b.loClosed });
      const right = intersect(p, { lo: b.hi, hi: Infinity, loClosed: !b.hiClosed, hiClosed: false });
      if (!isEmpty(left)) next.push(left);
      if (!isEmpty(right)) next.push(right);
    }
    parts = next;
  }
  return parts;
}

/** A tidy point of a non-empty interval, preferring small whole numbers. */
function nicePoint(i: Interval): number {
  for (const c of [1, 0, -1, 2, -2, 0.5, -0.5, 1.5, -1.5, 3, -3, 4, -4]) if (contains(i, c)) return c;
  if (Number.isFinite(i.lo) && Number.isFinite(i.hi)) return i.lo === i.hi ? i.lo : (i.lo + i.hi) / 2;
  if (Number.isFinite(i.lo)) return Math.floor(i.lo) + 1;
  if (Number.isFinite(i.hi)) return Math.ceil(i.hi) - 1;
  return 0;
}

/** The union of some intervals, as disjoint intervals in increasing order. */
function merge(list: readonly Interval[]): Interval[] {
  const sorted = list.filter((i) => !isEmpty(i)).sort((a, b) => a.lo - b.lo || (a.loClosed === b.loClosed ? 0 : a.loClosed ? -1 : 1));
  const out: Interval[] = [];
  for (const i of sorted) {
    const last = out[out.length - 1];
    if (last && (last.hi > i.lo || (last.hi === i.lo && (last.hiClosed || i.loClosed)))) {
      if (i.hi > last.hi) {
        last.hi = i.hi;
        last.hiClosed = i.hiClosed;
      } else if (i.hi === last.hi) last.hiClosed = last.hiClosed || i.hiClosed;
    } else out.push({ ...i });
  }
  return out;
}

// ---------- pieces ----------

interface Piece extends Interval {
  image: Interval;
}

/** The value at a piece's end: f there, or the limit at ±∞ or the hole. */
function endValue(fn: RealFunction, x: number, side: 1 | -1): number {
  if (!Number.isFinite(x) || x === fn.hole) return fn.limit(x, side);
  return fn.f(x);
}

function pieces(fn: RealFunction, d: Interval): Piece[] {
  const cuts = fn.breaks.filter((b) => b > d.lo && b < d.hi);
  const out: Piece[] = [];
  let lo = d.lo;
  let loClosed = d.loClosed;
  for (let k = 0; k <= cuts.length; k++) {
    const hi = k < cuts.length ? cuts[k] : d.hi;
    // A turning point belongs to the piece before it; a hole belongs to neither.
    const hiClosed = k < cuts.length ? cuts[k] !== fn.hole : d.hiClosed;
    const va = endValue(fn, lo, 1);
    const vb = endValue(fn, hi, -1);
    const aIn = loClosed && Number.isFinite(va);
    const bIn = hiClosed && Number.isFinite(vb);
    const image: Interval =
      va <= vb ? { lo: va, hi: vb, loClosed: aIn, hiClosed: bIn } : { lo: vb, hi: va, loClosed: bIn, hiClosed: aIn };
    out.push({ lo, hi, loClosed, hiClosed, image });
    lo = hi;
    loClosed = k < cuts.length ? false : loClosed;
    if (k < cuts.length && cuts[k] === fn.hole) loClosed = false;
  }
  return out;
}

/** The x in a piece with f(x) = c (c must lie in the piece's image), by bisection. */
function solveInPiece(fn: RealFunction, p: Piece, c: number): number {
  const finiteEnd = (x: number, side: 1 | -1): number => {
    if (Number.isFinite(x) && x !== fn.hole) return x;
    // Walk in from ±∞ or from the hole until f has passed c.
    const endV = endValue(fn, x, side);
    for (let k = 0; k < 80; k++) {
      const xx = Number.isFinite(x)
        ? x + side * Math.pow(2, -k)
        : x > 0
          ? Math.max(p.lo, 0) + Math.pow(2, k)
          : Math.min(p.hi, 0) - Math.pow(2, k);
      const v = fn.f(xx);
      if (contains(p, xx) && Number.isFinite(v) && (endV > c ? v >= c : v <= c)) return xx;
    }
    return Number.isFinite(x) ? x + side * 1e-12 : x > 0 ? 1e12 : -1e12;
  };
  let a = finiteEnd(p.lo, 1);
  let b = finiteEnd(p.hi, -1);
  let fa = fn.f(a) - c;
  if (fa === 0) return a;
  if (fn.f(b) - c === 0) return b;
  for (let k = 0; k < 200; k++) {
    const mid = (a + b) / 2;
    const fm = fn.f(mid) - c;
    if (fm === 0 || b - a < 1e-13 * Math.max(1, Math.abs(mid))) return mid;
    if (fa < 0 === fm < 0) {
      a = mid;
      fa = fm;
    } else b = mid;
  }
  return (a + b) / 2;
}

function domainHasHole(fn: RealFunction, d: Interval): boolean {
  return fn.hole !== undefined && contains(d, fn.hole);
}

function periodicUnbounded(fn: RealFunction, d: Interval): boolean {
  return !!fn.periodic && (!Number.isFinite(d.lo) || !Number.isFinite(d.hi));
}

const SIN_IMAGE: Interval = { lo: -1, hi: 1, loClosed: true, hiClosed: true };

/** How many x in the domain have f(x) = c (Infinity for sin on an unbounded domain; 0 if f is undefined somewhere in it). */
export function countSolutions(id: RealFunctionId, dId: IntervalId, c: number): number {
  const fn = REAL_FUNCTIONS[id];
  const d = DOMAINS[dId].interval;
  if (domainHasHole(fn, d) || !Number.isFinite(c)) return 0;
  if (periodicUnbounded(fn, d)) return contains(SIN_IMAGE, c) ? Infinity : 0;
  return pieces(fn, d).filter((p) => contains(p.image, c)).length;
}

/** The solutions of f(x) = c in the domain with x in [xMin, xMax], for drawing. */
export function solutionsIn(id: RealFunctionId, dId: IntervalId, c: number, xMin: number, xMax: number): number[] {
  const fn = REAL_FUNCTIONS[id];
  const d = DOMAINS[dId].interval;
  if (domainHasHole(fn, d) || !Number.isFinite(c)) return [];
  if (periodicUnbounded(fn, d)) {
    if (!contains(SIN_IMAGE, c)) return [];
    const s = Math.asin(c);
    const out: number[] = [];
    for (let k = Math.floor(xMin / (2 * Math.PI)) - 1; k <= Math.ceil(xMax / (2 * Math.PI)) + 1; k++) {
      for (const x of [s + 2 * k * Math.PI, Math.PI - s + 2 * k * Math.PI]) {
        if (x >= xMin && x <= xMax && contains(d, x) && !out.some((y) => Math.abs(y - x) < 1e-9)) out.push(x);
      }
    }
    return out.sort((a, b) => a - b);
  }
  return pieces(fn, d)
    .filter((p) => contains(p.image, c))
    .map((p) => solveInPiece(fn, p, c))
    .filter((x) => x >= xMin && x <= xMax);
}

export interface LineTestVerdict {
  /** False when the function is undefined somewhere in the domain (1/x with 0 in it). */
  defined: boolean;
  /** The image f(D), as disjoint intervals. */
  image: Interval[];
  /** f(D) ⊆ C: f really is a function from D to C. */
  into: boolean;
  /** When not into: a point x of D with f(x) outside C. */
  outside: { x: number; value: number } | null;
  injective: boolean;
  /** Two different inputs with the same value, when not injective. */
  collision: [number, number] | null;
  /** C ⊆ f(D). */
  surjective: boolean;
  /** A value of C that nothing reaches, when not surjective. */
  missed: number | null;
  bijective: boolean;
}

const EMPTY_VERDICT: LineTestVerdict = {
  defined: false,
  image: [],
  into: false,
  outside: null,
  injective: false,
  collision: null,
  surjective: false,
  missed: null,
  bijective: false,
};

/** Everything the demo says about f restricted to D with codomain C. */
export function analyse(id: RealFunctionId, dId: IntervalId, cId: IntervalId): LineTestVerdict {
  const fn = REAL_FUNCTIONS[id];
  const d = DOMAINS[dId].interval;
  const cod = DOMAINS[cId].interval;
  if (domainHasHole(fn, d)) return EMPTY_VERDICT;

  let image: Interval[];
  let collision: [number, number] | null = null;
  if (periodicUnbounded(fn, d)) {
    image = [SIN_IMAGE];
    // sin x = ½ at π/6 and 5π/6, both in every unbounded domain on the menu.
    collision = [Math.PI / 6, (5 * Math.PI) / 6];
  } else {
    const ps = pieces(fn, d);
    image = merge(ps.map((p) => p.image));
    outer: for (let i = 0; i < ps.length; i++) {
      for (let j = i + 1; j < ps.length; j++) {
        const both = intersect(ps[i].image, ps[j].image);
        if (!isEmpty(both)) {
          const c = nicePoint(both);
          collision = [solveInPiece(fn, ps[i], c), solveInPiece(fn, ps[j], c)];
          break outer;
        }
      }
    }
  }

  const outsideParts = image.flatMap((i) => subtract(i, [cod]));
  let outside: LineTestVerdict['outside'] = null;
  if (outsideParts.length > 0) {
    for (const x of [2, -2, 1, -1, 1.5, -1.5, 3, -3, 4, -4, 0.5, -0.5, 0, 5, -5]) {
      const v = fn.f(x);
      if (contains(d, x) && Number.isFinite(v) && !contains(cod, v)) {
        outside = { x, value: v };
        break;
      }
    }
    if (!outside) {
      const c = nicePoint(outsideParts[0]);
      const x = solutionsIn(id, dId, c, -1e6, 1e6)[0];
      if (x !== undefined) outside = { x, value: fn.f(x) };
    }
  }

  const gaps = subtract(cod, image);
  const injective = collision === null;
  const into = outsideParts.length === 0;
  const surjective = gaps.length === 0;
  return {
    defined: true,
    image,
    into,
    outside,
    injective,
    collision,
    surjective,
    missed: surjective ? null : nicePoint(gaps[0]),
    bijective: into && injective && surjective,
  };
}

/** A number for a readout: multiples of π/6 by name, others to two decimals, with a real minus sign. */
export function formatReal(x: number): string {
  if (!Number.isFinite(x)) return x > 0 ? '∞' : x < 0 ? '−∞' : '—';
  const sixths = (x / Math.PI) * 6;
  const k = Math.round(sixths);
  if (k !== 0 && Math.abs(sixths - k) < 1e-9 && k % 6 !== 0) {
    const g = gcd(Math.abs(k), 6);
    const num = k / g;
    const den = 6 / g;
    const top = Math.abs(num) === 1 ? 'π' : `${Math.abs(num)}π`;
    return `${num < 0 ? '−' : ''}${top}${den === 1 ? '' : `/${den}`}`;
  }
  const r = Math.round(x * 100) / 100;
  const s = (Object.is(r, -0) ? 0 : r).toFixed(2).replace(/\.?0+$/, '');
  return s.replace('-', '−');
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}
