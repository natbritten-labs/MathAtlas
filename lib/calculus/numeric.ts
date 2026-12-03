/**
 * Numerical workhorses shared by the calculus modules: derivatives,
 * integrals, roots, and sampling a function for plotting without drawing
 * vertical lines across its asymptotes.
 */

export type Fn1 = (x: number) => number;
export type Fn2 = (x: number, y: number) => number;

/** Central-difference derivative with one Richardson step (error O(h⁴)). */
export function derivative(f: Fn1, x: number, h = 1e-3): number {
  const d1 = (f(x + h) - f(x - h)) / (2 * h);
  const d2 = (f(x + h / 2) - f(x - h / 2)) / h;
  return (4 * d2 - d1) / 3;
}

/** Partial derivatives of f(x, y) by central differences. */
export function partials(f: Fn2, x: number, y: number, h = 1e-4): [number, number] {
  return [(f(x + h, y) - f(x - h, y)) / (2 * h), (f(x, y + h) - f(x, y - h)) / (2 * h)];
}

/** The Hessian [[fxx, fxy], [fxy, fyy]] by central differences. */
export function hessian(f: Fn2, x: number, y: number, h = 1e-3): [[number, number], [number, number]] {
  const fxx = (f(x + h, y) - 2 * f(x, y) + f(x - h, y)) / (h * h);
  const fyy = (f(x, y + h) - 2 * f(x, y) + f(x, y - h)) / (h * h);
  const fxy = (f(x + h, y + h) - f(x + h, y - h) - f(x - h, y + h) + f(x - h, y - h)) / (4 * h * h);
  return [
    [fxx, fxy],
    [fxy, fyy],
  ];
}

/** Adaptive Simpson integration of f over [a, b]. */
export function integrate(f: Fn1, a: number, b: number, tol = 1e-10, maxDepth = 40): number {
  if (a === b) return 0;
  if (a > b) return -integrate(f, b, a, tol, maxDepth);
  const fa = f(a);
  const fb = f(b);
  const m = (a + b) / 2;
  const fm = f(m);
  const whole = ((b - a) / 6) * (fa + 4 * fm + fb);
  return simpsonStep(f, a, b, fa, fm, fb, whole, tol, maxDepth);
}

function simpsonStep(
  f: Fn1, a: number, b: number, fa: number, fm: number, fb: number, whole: number, tol: number, depth: number
): number {
  const m = (a + b) / 2;
  const lm = (a + m) / 2;
  const rm = (m + b) / 2;
  const flm = f(lm);
  const frm = f(rm);
  const left = ((m - a) / 6) * (fa + 4 * flm + fm);
  const right = ((b - m) / 6) * (fm + 4 * frm + fb);
  const delta = left + right - whole;
  if (depth <= 0 || Math.abs(delta) <= 15 * tol) return left + right + delta / 15;
  return (
    simpsonStep(f, a, m, fa, flm, fm, left, tol / 2, depth - 1) +
    simpsonStep(f, m, b, fm, frm, fb, right, tol / 2, depth - 1)
  );
}

/** A double integral over a rectangle by nested Gauss–Legendre (n points per axis). */
export function integrate2(f: Fn2, x0: number, x1: number, y0: number, y1: number, n = 64): number {
  const { nodes, weights } = gaussLegendre(Math.min(n, 64));
  // split each axis into panels so high n stays accurate
  const panels = Math.max(1, Math.ceil(n / nodes.length));
  let sum = 0;
  const hx = (x1 - x0) / panels;
  const hy = (y1 - y0) / panels;
  for (let pi = 0; pi < panels; pi++)
    for (let pj = 0; pj < panels; pj++)
      for (let i = 0; i < nodes.length; i++) {
        const x = x0 + hx * (pi + (nodes[i] + 1) / 2);
        for (let j = 0; j < nodes.length; j++) {
          const y = y0 + hy * (pj + (nodes[j] + 1) / 2);
          sum += weights[i] * weights[j] * f(x, y);
        }
      }
  return (sum * hx * hy) / 4;
}

const glCache = new Map<number, { nodes: number[]; weights: number[] }>();

/** Gauss–Legendre nodes and weights on [−1, 1], by Newton's method on Pₙ. */
export function gaussLegendre(n: number): { nodes: number[]; weights: number[] } {
  const cached = glCache.get(n);
  if (cached) return cached;
  const nodes: number[] = [];
  const weights: number[] = [];
  for (let i = 1; i <= n; i++) {
    let x = Math.cos((Math.PI * (i - 0.25)) / (n + 0.5));
    let dp = 0;
    for (let iter = 0; iter < 100; iter++) {
      let p0 = 1;
      let p1 = x;
      for (let k = 2; k <= n; k++) {
        const p2 = ((2 * k - 1) * x * p1 - (k - 1) * p0) / k;
        p0 = p1;
        p1 = p2;
      }
      dp = (n * (x * p1 - p0)) / (x * x - 1);
      const dx = p1 / dp;
      x -= dx;
      if (Math.abs(dx) < 1e-15) break;
    }
    nodes.push(x);
    weights.push(2 / ((1 - x * x) * dp * dp));
  }
  const result = { nodes, weights };
  glCache.set(n, result);
  return result;
}

/** Bisection on [a, b] where f changes sign; returns every intermediate interval too. */
export function bisection(f: Fn1, a: number, b: number, steps = 40): { root: number; intervals: [number, number][] } {
  const intervals: [number, number][] = [[a, b]];
  let fa = f(a);
  for (let i = 0; i < steps; i++) {
    const m = (a + b) / 2;
    const fm = f(m);
    if (fm === 0) {
      a = b = m;
      intervals.push([m, m]);
      break;
    }
    if (Math.sign(fm) === Math.sign(fa)) {
      a = m;
      fa = fm;
    } else b = m;
    intervals.push([a, b]);
  }
  return { root: (a + b) / 2, intervals };
}

/** Newton's method from x0; returns the iterates (stops on convergence or a flat tangent). */
export function newton(f: Fn1, df: Fn1, x0: number, steps = 30, tol = 1e-13): number[] {
  const xs = [x0];
  let x = x0;
  for (let i = 0; i < steps; i++) {
    const d = df(x);
    if (!Number.isFinite(d) || d === 0) break;
    const next = x - f(x) / d;
    if (!Number.isFinite(next)) break;
    xs.push(next);
    if (Math.abs(next - x) < tol * Math.max(1, Math.abs(x))) break;
    x = next;
  }
  return xs;
}

/** Every sign change of f on [a, b] (scanned at n points), refined by bisection. */
export function findRoots(f: Fn1, a: number, b: number, n = 400): number[] {
  const roots: number[] = [];
  let x0 = a;
  let f0 = f(a);
  for (let i = 1; i <= n; i++) {
    const x1 = a + ((b - a) * i) / n;
    const f1 = f(x1);
    if (f0 === 0) roots.push(x0);
    else if (Number.isFinite(f0) && Number.isFinite(f1) && f0 * f1 < 0) {
      const r = bisection(f, x0, x1, 60).root;
      // a sign change across a pole is not a root
      if (Math.abs(f(r)) < 1e-6 * (1 + Math.abs(f0) + Math.abs(f1))) roots.push(r);
    }
    x0 = x1;
    f0 = f1;
  }
  return roots;
}

/** Local extrema of f on [a, b]: roots of a numerical f′. */
export function findCriticalPoints(f: Fn1, a: number, b: number, n = 400): number[] {
  return findRoots((x) => derivative(f, x), a, b, n);
}

/**
 * Sample y = f(x) across [a, b] as polylines, breaking wherever the function
 * is undefined or jumps further than `jump` (in y units) between samples —
 * so 1/x and tan x are drawn without false vertical strokes.
 */
export function sampleCurve(f: Fn1, a: number, b: number, n = 600, jump = Infinity): [number, number][][] {
  const pieces: [number, number][][] = [];
  let current: [number, number][] = [];
  let prevY = NaN;
  for (let i = 0; i <= n; i++) {
    const x = a + ((b - a) * i) / n;
    const y = f(x);
    if (!Number.isFinite(y)) {
      if (current.length > 1) pieces.push(current);
      current = [];
      prevY = NaN;
      continue;
    }
    if (current.length && Math.abs(y - prevY) > jump) {
      // check the midpoint: a steep but continuous stretch stays joined
      const xm = x - (b - a) / n / 2;
      const ym = f(xm);
      const between = Number.isFinite(ym) && (ym - prevY) * (y - ym) >= 0 && Math.abs(ym - prevY) < jump && Math.abs(y - ym) < jump;
      if (!between) {
        if (current.length > 1) pieces.push(current);
        current = [];
      }
    }
    current.push([x, y]);
    prevY = y;
  }
  if (current.length > 1) pieces.push(current);
  return pieces;
}

/** Riemann sums with the usual sample rules. */
export type RiemannRule = 'left' | 'right' | 'midpoint' | 'trapezoid' | 'simpson' | 'upper' | 'lower';

export function riemannSum(f: Fn1, a: number, b: number, n: number, rule: RiemannRule): number {
  const h = (b - a) / n;
  let s = 0;
  if (rule === 'simpson') {
    const m = n % 2 === 0 ? n : n + 1;
    const hh = (b - a) / m;
    for (let i = 0; i <= m; i++) {
      const w = i === 0 || i === m ? 1 : i % 2 ? 4 : 2;
      s += w * f(a + i * hh);
    }
    return (s * hh) / 3;
  }
  for (let i = 0; i < n; i++) {
    const x0 = a + i * h;
    const x1 = x0 + h;
    switch (rule) {
      case 'left':
        s += f(x0);
        break;
      case 'right':
        s += f(x1);
        break;
      case 'midpoint':
        s += f((x0 + x1) / 2);
        break;
      case 'trapezoid':
        s += (f(x0) + f(x1)) / 2;
        break;
      case 'upper':
      case 'lower': {
        let best = rule === 'upper' ? -Infinity : Infinity;
        for (let k = 0; k <= 16; k++) {
          const y = f(x0 + (h * k) / 16);
          best = rule === 'upper' ? Math.max(best, y) : Math.min(best, y);
        }
        s += best;
        break;
      }
    }
  }
  return s * h;
}

/** Arc length of y = f(x) on [a, b] by a fine polyline. */
export function arcLength(f: Fn1, a: number, b: number, n = 2000): number {
  let s = 0;
  let px = a;
  let py = f(a);
  for (let i = 1; i <= n; i++) {
    const x = a + ((b - a) * i) / n;
    const y = f(x);
    s += Math.hypot(x - px, y - py);
    px = x;
    py = y;
  }
  return s;
}

/** "Nice" tick spacing for an axis spanning `span` with about `target` ticks. */
export function niceStep(span: number, target = 8): number {
  const raw = span / Math.max(1, target);
  const mag = 10 ** Math.floor(Math.log10(raw));
  const r = raw / mag;
  return (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag;
}

/** A Mulberry32 seeded random generator, for reproducible Monte Carlo. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
