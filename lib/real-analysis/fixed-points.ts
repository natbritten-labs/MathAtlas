/** Contractions: maps that bring any two points closer, and the one point each of them leaves alone. */

/** (x, y) → (a x + b y + e, c x + d y + f). */
export interface Affine {
  a: number;
  b: number;
  c: number;
  d: number;
  e: number;
  f: number;
}
export type Pt = readonly [number, number];
export const applyMap = (m: Affine, [x, y]: Pt): Pt => [m.a * x + m.b * y + m.e, m.c * x + m.d * y + m.f];
/** Where the corners (0,0), (1,0), (0,1) of the big map are put. */
export const fromCorners = (o: Pt, u: Pt, v: Pt): Affine => ({ a: u[0] - o[0], c: u[1] - o[1], b: v[0] - o[0], d: v[1] - o[1], e: o[0], f: o[1] });
/** The most any distance is stretched: the larger singular value. */
export function stretch({ a, b, c, d }: Affine): number {
  const s = a * a + b * b + c * c + d * d;
  const det = a * d - b * c;
  return Math.sqrt((s + Math.sqrt(Math.max(0, s * s - 4 * det * det))) / 2);
}
export function fixedPoint(m: Affine): Pt | null {
  const det = (1 - m.a) * (1 - m.d) - m.b * m.c;
  if (Math.abs(det) < 1e-12) return null;
  return [((1 - m.d) * m.e + m.b * m.f) / det, ((1 - m.a) * m.f + m.c * m.e) / det];
}

/** Steps after which the distance to the fixed point is certainly below `tolerance`: Banach's own estimate. */
export function stepsFor(k: number, firstMove: number, tolerance: number): number {
  if (firstMove === 0) return 0;
  if (!(k < 1)) return Infinity;
  if (k === 0) return 1;
  return Math.max(0, Math.ceil(Math.log((tolerance * (1 - k)) / firstMove) / Math.log(k)));
}

export interface Picard {
  t: Float64Array;
  /** The curves y₀, y₁, y₂, …; NaN where a curve has run away. */
  curves: Float64Array[];
}
/** y_{k+1}(t) = y₀ + ∫ f(s, y_k(s)) ds from t₀, on a grid that has t₀ in the middle. */
export function picard(f: (t: number, y: number) => number, t0: number, y0: number, reach: number, rounds: number, start?: (t: number) => number, half = 400): Picard {
  const t = Float64Array.from({ length: 2 * half + 1 }, (_, i) => t0 + ((i - half) / half) * reach);
  const h = reach / half;
  const curves = [t.map((s) => (start ? start(s) : y0))];
  for (let k = 0; k < rounds; k++) {
    const g = t.map((s, i) => f(s, curves[k][i]));
    const y = new Float64Array(t.length).fill(NaN);
    y[half] = y0;
    for (const dir of [1, -1]) {
      for (let i = 1; i <= half; i++) {
        const at = half + dir * i;
        const prev = at - dir;
        // a parabola through three neighbours, integrated over the last gap
        const third = i === 1 ? at + dir : prev - dir;
        const piece = i === 1 ? (5 * g[prev] + 8 * g[at] - g[third]) / 12 : (5 * g[at] + 8 * g[prev] - g[third]) / 12;
        const v = y[prev] + dir * h * piece;
        if (!Number.isFinite(v) || Math.abs(v) > 1e8) break;
        y[at] = v;
      }
    }
    curves.push(y);
  }
  return { t, curves };
}

/** The solution itself, by small Runge–Kutta steps, for comparison. NaN after it runs away. */
export function solution(f: (t: number, y: number) => number, t0: number, y0: number, reach: number, half = 400): Float64Array {
  const out = new Float64Array(2 * half + 1).fill(NaN);
  out[half] = y0;
  const sub = 8;
  for (const dir of [1, -1]) {
    let y = y0;
    const h = (dir * reach) / half / sub;
    for (let i = 1; i <= half; i++) {
      for (let j = 0; j < sub; j++) {
        const t = t0 + ((i - 1) * sub + j) * h;
        const k1 = f(t, y);
        const k2 = f(t + h / 2, y + (h / 2) * k1);
        const k3 = f(t + h / 2, y + (h / 2) * k2);
        const k4 = f(t + h, y + h * k3);
        y += (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
      }
      if (!Number.isFinite(y) || Math.abs(y) > 1e6) break;
      out[half + dir * i] = y;
    }
  }
  return out;
}
/** Largest gap between two curves where both exist, and how much of the stretch that is. */
export function gap(u: Float64Array, v: Float64Array): { sup: number; shared: number } {
  let [sup, shared] = [0, 0];
  for (let i = 0; i < u.length; i++) {
    const d = Math.abs(u[i] - v[i]);
    if (!Number.isFinite(d)) continue;
    shared++;
    sup = Math.max(sup, d);
  }
  return { sup, shared: shared / u.length };
}
