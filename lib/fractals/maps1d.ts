/** Maps of an interval to itself, and the way they turn chaotic. */

export interface Map1D {
  id: 'logistic' | 'sine' | 'quadratic';
  name: string;
  formula: string;
  /** The parameter's symbol. */
  symbol: string;
  f: (x: number, r: number) => number;
  slope: (x: number, r: number) => number;
  /** The point where the map turns over. */
  peak: number;
  /** Parameter range of the whole diagram, in the order that leads to chaos. */
  range: readonly [number, number];
  /** Range of x to draw. */
  span: readonly [number, number];
  /** A starting value away from the turning point, for general use. */
  start: number;
}

export const LOGISTIC: Map1D = {
  id: 'logistic', name: 'Logistic map', formula: 'r x (1 − x)', symbol: 'r',
  f: (x, r) => r * x * (1 - x), slope: (x, r) => r * (1 - 2 * x), peak: 0.5, range: [2.5, 4], span: [0, 1], start: 0.2,
};
export const SINE: Map1D = {
  id: 'sine', name: 'Sine map', formula: 'r sin(πx)', symbol: 'r',
  f: (x, r) => r * Math.sin(Math.PI * x), slope: (x, r) => r * Math.PI * Math.cos(Math.PI * x), peak: 0.5, range: [0.6, 1], span: [0, 1], start: 0.2,
};
/** The map of the Mandelbrot set, on the real line; chaos lies towards c = −2. */
export const QUADRATIC: Map1D = {
  id: 'quadratic', name: 'Quadratic map', formula: 'x² + c', symbol: 'c',
  f: (x, c) => x * x + c, slope: (x) => 2 * x, peak: 0, range: [0.25, -2], span: [-2, 2], start: 0.1,
};
export const MAPS_1D = [LOGISTIC, SINE, QUADRATIC] as const;

/** Corners of the cobweb: from (x, 0) up to the curve, across to the diagonal, and so on. */
export function cobweb(map: Map1D, r: number, x0: number, steps: number): [number, number][] {
  const out: [number, number][] = [[x0, 0]];
  let x = x0;
  for (let k = 0; k < steps; k++) {
    const y = map.f(x, r);
    if (!Number.isFinite(y) || Math.abs(y) > 1e6) break;
    out.push([x, y], [y, y]);
    x = y;
  }
  return out;
}

export function orbit1D(map: Map1D, r: number, x0: number, steps: number): number[] {
  const out = [x0];
  for (let k = 0; k < steps; k++) {
    const y = map.f(out[k], r);
    if (!Number.isFinite(y) || Math.abs(y) > 1e6) break;
    out.push(y);
  }
  return out;
}

/** Average of log|f′| along an orbit: the rate, per step, at which nearby orbits part (positive) or merge (negative). */
export function lyapunov1D(map: Map1D, r: number, steps = 4000, settle = 500, x0 = map.start): number {
  let x = x0;
  for (let k = 0; k < settle; k++) x = map.f(x, r);
  let sum = 0;
  for (let k = 0; k < steps; k++) {
    // At a superstable orbit the slope is zero and the true exponent −∞; the floor keeps the average finite.
    sum += Math.log(Math.max(1e-12, Math.abs(map.slope(x, r))));
    x = map.f(x, r);
  }
  return Number.isFinite(sum) ? sum / steps : NaN;
}

/** The length of the cycle the turning point settles to, if it settles to one of at most `max` within the patience allowed; null otherwise. */
export function cycleLength(map: Map1D, r: number, max = 256, settle = 20000, tolerance = 1e-7): number | null {
  let x = map.peak;
  for (let k = 0; k < settle; k++) x = map.f(x, r);
  if (!Number.isFinite(x)) return null;
  const first = x;
  let slope = 1;
  for (let n = 1; n <= max; n++) {
    slope *= map.slope(x, r);
    x = map.f(x, r);
    if (Math.abs(x - first) < tolerance) return Math.abs(slope) <= 1.001 ? n : null;
  }
  return null;
}

/** One column of a bifurcation diagram: how often the settled orbit visits each of `rows` bins of [lo, hi]. */
export function visitColumn(map: Map1D, r: number, lo: number, hi: number, rows: number, visits: number, settle: number, out: Uint16Array, offset = 0) {
  out.fill(0, offset, offset + rows);
  let x = map.peak + 1e-3;
  for (let k = 0; k < settle; k++) x = map.f(x, r);
  const scale = rows / (hi - lo);
  for (let k = 0; k < visits; k++) {
    x = map.f(x, r);
    const j = Math.floor((x - lo) * scale);
    if (j >= 0 && j < rows && out[offset + j] < 65535) out[offset + j]++;
  }
}

/** f applied n times to the turning point, less the turning point: zero when the turning point is on a cycle of length n. */
function returnGap(map: Map1D, r: number, n: number): number {
  let x = map.peak;
  for (let k = 0; k < n; k++) x = map.f(x, r);
  return x - map.peak;
}

/** Bisection between two parameters of opposite sign. */
function solveGap(map: Map1D, n: number, a: number, b: number): number {
  let [lo, hi] = [a, b];
  const s = Math.sign(returnGap(map, lo, n));
  for (let k = 0; k < 80; k++) {
    const mid = (lo + hi) / 2;
    if (Math.sign(returnGap(map, mid, n)) === s) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * Parameters at which the turning point lies on a cycle of length 1, 2, 4, 8, … These "superstable"
 * values are sharp, unlike the doublings themselves, where orbits settle ever more slowly, and the
 * ratios of their gaps tend to the same limit, Feigenbaum's δ.
 */
export function superstable(map: Map1D, levels: number): number[] {
  const start = { logistic: [2, 3.236], sine: [0.5, 0.7777], quadratic: [0, -1] }[map.id];
  const out: number[] = [];
  const near = (n: number, guess: number, width: number) => {
    // Step outwards until the gap changes sign.
    let w = width;
    for (let k = 0; k < 60; k++, w *= 1.15) if (Math.sign(returnGap(map, guess + w, n)) !== Math.sign(returnGap(map, guess - w, n))) return solveGap(map, n, guess - w, guess + w);
    return NaN;
  };
  out.push(start[0]);
  out.push(near(2, start[1], 0.002 * Math.abs(start[1] - start[0])));
  let delta = 4.7;
  for (let k = 2; k < levels; k++) {
    const step = (out[k - 1] - out[k - 2]) / delta;
    const r = near(2 ** k, out[k - 1] + step, 0.02 * Math.abs(step));
    if (!Number.isFinite(r)) break;
    out.push(r);
    delta = (out[k - 1] - out[k - 2]) / (out[k] - out[k - 1]);
  }
  return out;
}

/** Ratios of successive gaps: estimates of δ. */
export const gapRatios = (r: readonly number[]) => r.slice(2).map((v, k) => (r[k + 1] - r[k]) / (v - r[k + 1]));

/** Signed distance from the turning point to the cycle's nearest other point, at each superstable value; its ratios tend to Feigenbaum's α. */
export function forkWidths(map: Map1D, r: readonly number[]): number[] {
  return r.slice(1).map((value, k) => {
    let x = map.peak;
    for (let i = 0; i < 2 ** k; i++) x = map.f(x, value);
    return x - map.peak;
  });
}

/** The first dozens of digits are known; these are Feigenbaum's constants rounded (OEIS A006890 and A006891). */
export const DELTA = 4.669201609102990;
export const ALPHA = 2.502907875095892;

/** All points of period dividing n, by sign changes of fⁿ(x) − x on a fine grid that follows the folds, each refined by bisection. */
export function periodicPoints(map: Map1D, r: number, n: number, grid = 20000): number[] {
  const [lo, hi] = map.span;
  const g = (x: number) => {
    let y = x;
    for (let k = 0; k < n; k++) y = map.f(y, r);
    return y - x;
  };
  const out: number[] = [];
  const push = (x: number) => {
    if (!out.length || Math.abs(x - out[out.length - 1]) > 1e-9) out.push(x);
  };
  let x0 = lo;
  let g0 = g(lo);
  if (g0 === 0) push(lo);
  for (let k = 1; k <= grid; k++) {
    // Cosine spacing: the folds crowd towards the ends of the interval.
    const x1 = lo + ((hi - lo) * (1 - Math.cos((Math.PI * k) / grid))) / 2;
    const g1 = g(x1);
    if (g1 === 0) push(x1);
    else if (g0 !== 0 && Math.sign(g0) !== Math.sign(g1)) {
      let [a, b] = [x0, x1];
      for (let i = 0; i < 60; i++) {
        const m = (a + b) / 2;
        if (Math.sign(g(m)) === Math.sign(g0)) a = m;
        else b = m;
      }
      push((a + b) / 2);
    }
    [x0, g0] = [x1, g1];
  }
  return out;
}

/** Number of cycles whose least period is exactly n. */
export function cyclesOfLength(map: Map1D, r: number, n: number): number {
  let count = 0;
  for (const x of periodicPoints(map, r, n)) {
    let y = x;
    let least = n;
    for (let k = 1; k < n; k++) {
      y = map.f(y, r);
      if (n % k === 0 && Math.abs(y - x) < 1e-7) {
        least = k;
        break;
      }
    }
    if (least === n) count++;
  }
  return Math.round(count / n);
}

/** Sharkovskii's order, from 3 (which forces everything) to 1, restricted to numbers up to `max`. */
export function sharkovskiiOrder(max: number): number[] {
  const all = Array.from({ length: max }, (_, k) => k + 1);
  const key = (n: number): [number, number] => {
    const twos = Math.log2(n & -n);
    const odd = n / 2 ** twos;
    return odd === 1 ? [Infinity, -twos] : [twos, odd];
  };
  return all.sort((a, b) => {
    const [p, q] = [key(a), key(b)];
    return p[0] === q[0] ? p[1] - q[1] : p[0] - q[0];
  });
}
