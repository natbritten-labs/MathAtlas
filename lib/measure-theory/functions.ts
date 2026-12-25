import { fatCumulative, meetsFat, cantorFunction } from './cantor';

/**
 * Functions on [0, 1] that can be integrated two ways: by strips of the axis (Riemann, with the least
 * and greatest value on each strip) and by layers of height (Lebesgue, with the length of the set
 * where the function is above each height).
 */
export interface Sliceable {
  /** Height at x, for drawing. */
  at(x: number): number;
  /** Greatest lower and least upper bound on [a, b]; the upper one may be infinite. */
  bounds(a: number, b: number): [number, number];
  /** Length of the set where the function exceeds t. */
  above(t: number): number;
  /** Length of the set where it is t or more, when that is worth telling apart. */
  atLeast?(t: number): number;
  low: number;
  /** Top of the picture; Infinity in `bounds` marks functions that go beyond it. */
  high: number;
  /** Exact integral, when known. */
  integral?: number;
  riemann: boolean;
  /** Heights to cut at, when equal steps are a poor choice. */
  levels?(n: number): number[];
}

/** The smallest denominator among the fractions in the closed interval [a, b]. */
export function smallestDenominator(a: number, b: number): number {
  for (let q = 1; q < 1e6; q++) if (Math.ceil(a * q - 1e-9) <= b * q + 1e-9) return q;
  return 1e6;
}

export const dirichlet: Sliceable = { at: () => 0, bounds: () => [0, 1], above: (t) => (t < 0 ? 1 : 0), low: 0, high: 1, integral: 0, riemann: false };

/** 1/q at a fraction p/q in lowest terms, 0 elsewhere. */
export const thomae: Sliceable = {
  at: () => 0,
  bounds: (a, b) => [0, 1 / smallestDenominator(a, b)],
  above: (t) => (t < 0 ? 1 : 0),
  low: 0,
  high: 1,
  integral: 0,
  riemann: true,
};

/** Height 2^k on an interval of length 4^−k starting at 2^−k, for every k ≥ 1. Area ½ + ¼ + … = 1. */
export const spikes: Sliceable = {
  at(x) {
    if (x <= 0) return 0;
    const k = Math.max(1, Math.ceil(-Math.log2(x) - 1e-12));
    return k < 500 && x >= 2 ** -k && x < 2 ** -k + 4 ** -k ? 2 ** k : 0;
  },
  bounds(a, b) {
    if (a <= 0) return [0, Infinity];
    let top = 0;
    let filled = false;
    for (let k = 1; k <= 60; k++) {
      const [l, r] = [2 ** -k, 2 ** -k + 4 ** -k];
      if (l <= b && r > a) {
        top = Math.max(top, 2 ** k);
        filled ||= l <= a && b < r;
      }
    }
    return [filled ? top : 0, top];
  },
  above(t) {
    if (t < 0) return 1;
    const k = t < 2 ? 1 : Math.floor(Math.log2(t)) + 1;
    return 4 ** -k * (4 / 3);
  },
  low: 0,
  high: 32,
  integral: 1,
  riemann: false,
  levels: (n) => [0, ...Array.from({ length: n }, (_, i) => 2 ** ((12 * (i + 1)) / n))],
};

/** 1 on a fat Cantor set of length m, 0 off it. */
export const fatIndicator = (m: number): Sliceable => ({
  at: (x) => (meetsFat(m, x, x) ? 1 : 0),
  bounds: (a, b) => [0, meetsFat(m, a, b) ? 1 : 0],
  above: (t) => (t < 0 ? 1 : t < 1 ? fatCumulative(m, 1) : 0),
  atLeast: (t) => (t <= 0 ? 1 : t <= 1 ? m : 0),
  low: 0,
  high: 1,
  integral: m,
  riemann: false,
});

/** The devil's staircase. It takes its heights k/2^n on whole intervals, and is level almost everywhere. */
export const staircaseFunction: Sliceable = {
  at: cantorFunction,
  bounds: (a, b) => [cantorFunction(a), cantorFunction(b)],
  above(t) {
    if (t < 0) return 1;
    if (t >= 1) return 0;
    // The largest x with height t, by halving.
    let [lo, hi] = [0, 1];
    for (let i = 0; i < 60; i++) {
      const mid = (lo + hi) / 2;
      if (cantorFunction(mid) <= t) lo = mid;
      else hi = mid;
    }
    return 1 - lo;
  },
  low: 0,
  high: 1,
  integral: 0.5,
  riemann: true,
};

export const SAMPLES = 8192;
/**
 * A typed formula, known only through its values at the middles of 8192 equal cells. Everything below
 * is exact for the step function with those values. Returns null when some value is missing or infinite.
 */
export function sampled(f: (x: number) => number): Sliceable | null {
  const v = Float64Array.from({ length: SAMPLES }, (_, i) => f((i + 0.5) / SAMPLES));
  if (!v.every((y) => Number.isFinite(y) && Math.abs(y) < 1e9)) return null;
  // A pole on the edge of a cell, like that of 1/x at 0, would slip between the middles. Where an edge
  // has no value, see whether the function keeps growing towards it; sin(x)/x at 0 does not.
  for (let i = 0; i <= SAMPLES; i++) {
    const x = i / SAMPLES;
    if (Number.isFinite(f(x))) continue;
    for (const side of [-1, 1]) if (Math.abs(f(x + side * 1e-12)) > Math.abs(f(x + side * 1e-6)) + 5) return null;
  }
  const sorted = v.slice().sort();
  const [low, high] = [sorted[0], sorted[SAMPLES - 1]];
  return {
    at: (x) => v[Math.max(0, Math.min(SAMPLES - 1, Math.floor(x * SAMPLES)))],
    bounds(a, b) {
      let [lo, hi] = [Infinity, -Infinity];
      const first = Math.min(SAMPLES - 1, Math.floor(a * SAMPLES + 1e-9));
      const last = Math.max(first, Math.min(SAMPLES - 1, Math.ceil(b * SAMPLES - 1e-9) - 1));
      for (let i = first; i <= last; i++) {
        lo = Math.min(lo, v[i]);
        hi = Math.max(hi, v[i]);
      }
      return [lo, hi];
    },
    above(t) {
      let [lo, hi] = [0, SAMPLES];
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (sorted[mid] > t) hi = mid;
        else lo = mid + 1;
      }
      return (SAMPLES - lo) / SAMPLES;
    },
    low,
    high,
    integral: v.reduce((s, y) => s + y, 0) / SAMPLES,
    riemann: true,
  };
}

export interface Squeeze {
  lower: number;
  upper: number;
}
export function byWidth(f: Sliceable, n: number): Squeeze & { strips: [number, number][] } {
  const strips = Array.from({ length: n }, (_, i) => f.bounds(i / n, (i + 1) / n));
  return { strips, lower: strips.reduce((s, b) => s + b[0], 0) / n, upper: strips.reduce((s, b) => s + b[1], 0) / n };
}
export function byHeight(f: Sliceable, n: number): Squeeze & { levels: number[]; lengths: number[] } {
  const levels = f.levels?.(n) ?? Array.from({ length: n + 1 }, (_, i) => f.low + ((f.high - f.low) * i) / n);
  const lengths = levels.map((t) => f.above(t));
  let [lower, upper] = [levels[0], levels[0]];
  for (let i = 0; i < n; i++) {
    const h = levels[i + 1] - levels[i];
    lower += h * (f.atLeast?.(levels[i + 1]) ?? lengths[i + 1]);
    upper += h * lengths[i];
  }
  // At the bottom level every point counts, even where the function sits exactly on it.
  return { levels, lengths, lower, upper: f.levels ? upper + spikeTail(levels[n]) : upper };
}
/** Area of the spikes above height t: at a height 2^K the rest is the sum of (2^k − t)/4^k over k > K. */
const spikeTail = (t: number) => {
  let s = 0;
  for (let k = 1; k <= 60; k++) if (2 ** k > t) s += (2 ** k - t) * 4 ** -k;
  return s;
};

// ------------------------------------------------------------------ simple functions from below

/** The standard staircase under a non-negative value: round down to a multiple of 2^−n, never above n. */
export const roundDown = (y: number, n: number) => Math.min(n, Math.floor(y * 2 ** n) / 2 ** n);

/** The set where lo ≤ f < hi, as intervals found on a fine grid with ends closed in by halving. */
export function preimage(f: (x: number) => number, lo: number, hi: number, cells = 1200): [number, number][] {
  const inside = (x: number) => {
    const y = f(x);
    return y >= lo && y < hi;
  };
  const edge = (a: number, b: number) => {
    const at = inside(a);
    for (let i = 0; i < 40; i++) {
      const m = (a + b) / 2;
      if (inside(m) === at) a = m;
      else b = m;
    }
    return (a + b) / 2;
  };
  const out: [number, number][] = [];
  let start = inside(0) ? 0 : null;
  for (let i = 1; i <= cells; i++) {
    const [a, b] = [(i - 1) / cells, i / cells];
    if (inside(a) === inside(b)) continue;
    const e = edge(a, b);
    if (start === null) start = e;
    else {
      out.push([start, e]);
      start = null;
    }
  }
  if (start !== null) out.push([start, 1]);
  return out;
}
