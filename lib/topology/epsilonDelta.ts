/**
 * The ε–δ definition of continuity, searched numerically, and the map from [0, 1) onto the circle.
 *
 * f is continuous at x₀ when for every ε > 0 there is a δ > 0 with |f(x) − f(x₀)| < ε whenever
 * |x − x₀| < δ. For a given ε, the best δ is the distance from x₀ to the nearest x where
 * |f(x) − f(x₀)| ≥ ε. `bestDelta` finds it by scanning outward on a grid that is fine near x₀
 * (geometric steps down to 10⁻⁹) and uniform further out, then refining the first hit by bisection.
 * It is a numerical search over a window, which the demo says.
 */

export interface RealFunction {
  id: string;
  label: string;
  f: (x: number) => number;
  /** The window shown, [lo, hi]. */
  domain: [number, number];
  /** Points where f is not continuous, for the callout. */
  discontinuities: number[];
}

export const FUNCTIONS: RealFunction[] = [
  { id: 'square', label: 'x²', f: (x) => x * x, domain: [-2, 2], discontinuities: [] },
  { id: 'abs', label: '|x|', f: (x) => Math.abs(x), domain: [-2, 2], discontinuities: [] },
  { id: 'root', label: '√|x|', f: (x) => Math.sqrt(Math.abs(x)), domain: [-2, 2], discontinuities: [] },
  { id: 'jump', label: 'a jump at 0', f: (x) => (x < 0 ? x / 2 : 1 + x / 2), domain: [-2, 2], discontinuities: [0] },
  { id: 'sin-inv', label: 'sin(1/x), with 0 at 0', f: (x) => (x === 0 ? 0 : Math.sin(1 / x)), domain: [-1, 1], discontinuities: [0] },
  { id: 'x-sin-inv', label: 'x sin(1/x), with 0 at 0', f: (x) => (x === 0 ? 0 : x * Math.sin(1 / x)), domain: [-1, 1], discontinuities: [] },
];

export const findFunction = (id: string) => FUNCTIONS.find((g) => g.id === id) ?? FUNCTIONS[0];

const FINEST = 1e-9;

/** Offsets h > 0 to test, increasing: geometric near 0, then uniform across the window. */
function offsets(width: number): number[] {
  const out: number[] = [];
  const geometricSteps = 1600;
  const top = Math.min(1e-2, width);
  for (let k = 0; k <= geometricSteps; k++) out.push(FINEST * (top / FINEST) ** (k / geometricSteps));
  const uniformSteps = 4000;
  for (let k = 1; k <= uniformSteps; k++) {
    const h = top + ((width - top) * k) / uniformSteps;
    if (h > top) out.push(h);
  }
  return out;
}

export interface DeltaResult {
  /** The largest δ that works within the window (0 if violations reach down to the finest scale). */
  delta: number;
  /** A point at distance δ where |f(x) − f(x₀)| ≥ ε, or null if none was found in the window. */
  witness: number | null;
  /** True when no violation was found anywhere in the window: every δ up to the window works. */
  unbounded: boolean;
}

export function bestDelta(fn: RealFunction, x0: number, eps: number): DeltaResult {
  const y0 = fn.f(x0);
  const [lo, hi] = fn.domain;
  const width = Math.max(x0 - lo, hi - x0);
  const bad = (x: number) => x >= lo && x <= hi && Math.abs(fn.f(x) - y0) >= eps;
  let prev = 0;
  for (const h of offsets(width)) {
    const hits = [x0 - h, x0 + h].filter(bad);
    if (hits.length) {
      if (h <= FINEST * 1.0001) return { delta: 0, witness: hits[0], unbounded: false };
      // Refine between prev and h: find the smallest offset in (prev, h] with a violation on either side.
      let a = prev;
      let b = h;
      for (let k = 0; k < 50; k++) {
        const m = (a + b) / 2;
        if (bad(x0 - m) || bad(x0 + m)) b = m;
        else a = m;
      }
      const witness = bad(x0 - b) ? x0 - b : x0 + b;
      return { delta: b, witness, unbounded: false };
    }
    prev = h;
  }
  return { delta: width, witness: null, unbounded: true };
}

/** Points x within δ of x₀ (sampled) where |f(x) − f(x₀)| ≥ ε: the failures of a proposed δ. */
export function violations(fn: RealFunction, x0: number, eps: number, delta: number, samples = 600): number[] {
  const y0 = fn.f(x0);
  const out: number[] = [];
  if (delta <= 0) return out;
  for (let k = 1; k < samples; k++) {
    const x = x0 - delta + (2 * delta * k) / samples;
    if (x < fn.domain[0] || x > fn.domain[1]) continue;
    if (Math.abs(fn.f(x) - y0) >= eps) out.push(x);
  }
  return out;
}

/**
 * The map t ↦ (cos 2πt, sin 2πt) and its inverse, the angle as a fraction of a turn. On [0, 1) it
 * is a continuous bijection onto the circle; its inverse jumps at the point (1, 0).
 */
export const wrap = (t: number): [number, number] => [Math.cos(2 * Math.PI * t), Math.sin(2 * Math.PI * t)];
/** Inverse of wrap on [0, 1): angle in [0, 1). */
export const unwrap = (theta: number) => ((theta % 1) + 1) % 1;

export type SeamDomain = 'half-open' | 'open' | 'closed';

/**
 * How far the inverse can move points near the circle point at angle θ (a fraction of a turn):
 * the largest |t − t₀| over circle points within arc length r of θ that are in the image, with
 * t₀ the preimage of θ. For the half-open interval this stays near 1 at θ = 0 however small r is;
 * for the open interval the point θ = 0 is not in the image, and elsewhere it shrinks with r.
 * Returns null if θ is not in the image.
 */
export function inverseStretch(domain: SeamDomain, theta: number, r: number, samples = 400): number | null {
  const th = unwrap(theta);
  const inImage = (phi: number) => domain !== 'open' || phi !== 0;
  if (!inImage(th)) return null;
  // For the closed interval the inverse is not even a function at θ = 0 (two preimages).
  const pre = (phi: number): number[] => (domain === 'closed' && phi === 0 ? [0, 1] : [phi]);
  let worst = 0;
  const t0s = pre(th);
  for (let k = -samples; k <= samples; k++) {
    const phi = unwrap(th + (r / (2 * Math.PI)) * (k / samples));
    if (!inImage(phi)) continue;
    for (const t of pre(phi)) for (const t0 of t0s) worst = Math.max(worst, Math.abs(t - t0));
  }
  return worst;
}

/** Preimage of the arc of half-width r (radians) around angle θ, as intervals of t. */
export function arcPreimage(theta: number, r: number): [number, number][] {
  const th = unwrap(theta);
  const half = Math.min(0.5, r / (2 * Math.PI));
  const a = th - half;
  const b = th + half;
  const pieces: [number, number][] = [];
  if (half >= 0.5) return [[0, 1]];
  if (a < 0) pieces.push([0, b], [1 + a, 1]);
  else if (b > 1) pieces.push([a, 1], [0, b - 1]);
  else pieces.push([a, b]);
  return pieces.sort((p, q) => p[0] - q[0]);
}
