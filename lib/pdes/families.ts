/** Elliptic, parabolic, hyperbolic: what each kind of equation does with a poke, with data along one edge, and with a wing in the wind. */
import { fftInPlace } from '@/lib/fourier/fft';

/**
 * The equation (1 + d)u_xx + 2b u_xy + (1 − d)u_yy = 0. Its type is read off a circle: d² + b² < 1 is elliptic, = 1 parabolic, > 1 hyperbolic.
 */
export type Kind = 'elliptic' | 'parabolic' | 'hyperbolic';
export const kindOf = (d: number, b: number, slack = 0.02): Kind => {
  const r = Math.hypot(d, b);
  return Math.abs(r - 1) < slack ? 'parabolic' : r < 1 ? 'elliptic' : 'hyperbolic';
};
/** The two directions along which signals run, as angles; none if elliptic, one if parabolic. A direction (x, y) is characteristic when (1 + d)y² − 2b xy + (1 − d)x² = 0. */
export function characteristics(d: number, b: number): number[] {
  const kind = kindOf(d, b, 1e-6);
  if (kind === 'elliptic') return [];
  const [A, C] = [1 + d, 1 - d];
  const root = Math.sqrt(Math.max(0, b * b - A * C));
  const angle = (y: number, x: number) => ((Math.atan2(y, x) % Math.PI) + Math.PI) % Math.PI;
  // Slopes dy/dx = (b ± root)/A, written so that neither division fails.
  const out = Math.abs(A) > 1e-9 ? [angle(b + root, A), angle(b - root, A)] : [Math.PI / 2, angle(C, 2 * b)];
  return kind === 'parabolic' ? [out[0]] : out;
}
/**
 * The answer to a poke at the origin. Elliptic: a logarithm that reaches everywhere. Hyperbolic: a constant inside the wedge that lies towards later times, zero
 * outside. The later side is taken upwards, or to the right when the wedge opens sideways.
 */
export function pokeAnswer(d: number, b: number, x: number, y: number): number {
  const [A, C] = [1 + d, 1 - d];
  const det = A * C - b * b;
  // The form of the inverse matrix, which measures distance (or time) for this equation.
  const q = (C * x * x - 2 * b * x * y + A * y * y) / det;
  if (det > 0) return -Math.log(Math.max(1e-6, q)) / (4 * Math.PI * Math.sqrt(det));
  if (q >= 0) return 0;
  // Time runs along the direction in which the equation has its minus sign.
  const angle = 0.5 * Math.atan2(b, d) + Math.PI / 2;
  let [tx, ty] = [Math.cos(angle), Math.sin(angle)];
  if (ty < -1e-9 || (Math.abs(ty) <= 1e-9 && tx < 0)) [tx, ty] = [-tx, -ty];
  return tx * x + ty * y > 0 ? 0.5 / Math.sqrt(-det) : 0;
}

// ---------------------------------------------------------------- data on one side, data all round

export type Law = 'laplace' | 'wave' | 'heat';
/**
 * Marches away from an edge that wraps round, where the height is f and the slope is zero. Mode k is multiplied by cosh(ky) for Laplace, cos(ky) for waves and
 * exp(−k²y) for heat. Heat takes no slope. Returns `rows` rows up to height `top`.
 */
export function march(f: ArrayLike<number>, law: Law, rows: number, top: number, most = Infinity): Float64Array[] {
  const n = f.length;
  const re = Float64Array.from(f);
  const im = new Float64Array(n);
  fftInPlace(re, im);
  return Array.from({ length: rows }, (_, r) => {
    const y = (top * r) / (rows - 1);
    const [a, b] = [new Float64Array(n), new Float64Array(n)];
    for (let i = 0; i < n; i++) {
      const k = i > n / 2 ? i - n : i;
      if (Math.abs(k) > most) continue;
      const g = law === 'laplace' ? Math.cosh(Math.min(600, Math.abs(k) * y)) : law === 'wave' ? Math.cos(k * y) : Math.exp(-k * k * y);
      a[i] = re[i] * g;
      b[i] = im[i] * g;
    }
    fftInPlace(a, b, true);
    return a;
  });
}
/**
 * The same laws with values given on both the bottom and the top. Mode k needs a division by sinh(kY) for Laplace, which never fails, and by sin(kY) for waves,
 * which comes arbitrarily close to zero. For heat the top cannot be asked for: the start already decides it.
 */
export function between(f: ArrayLike<number>, g: ArrayLike<number>, law: Law, rows: number, top: number, most = Infinity): Float64Array[] {
  if (law === 'heat') return march(f, 'heat', rows, top, most);
  const n = f.length;
  const [fr, fi, gr, gi] = [Float64Array.from(f), new Float64Array(n), Float64Array.from(g), new Float64Array(n)];
  fftInPlace(fr, fi);
  fftInPlace(gr, gi);
  return Array.from({ length: rows }, (_, r) => {
    const y = (top * r) / (rows - 1);
    const [a, b] = [new Float64Array(n), new Float64Array(n)];
    for (let i = 0; i < n; i++) {
      const k = Math.abs(i > n / 2 ? i - n : i);
      if (k > most) continue;
      let [p, q] = [1 - y / top, y / top];
      if (k) {
        const s = law === 'laplace' ? Math.sinh : Math.sin;
        const d = law === 'laplace' ? 0 : s(k * top);
        // Quotients of large sinh are taken through exponentials.
        [p, q] = law === 'laplace' ? [ratio(k * (top - y), k * top), ratio(k * y, k * top)] : [s(k * (top - y)) / d, s(k * y) / d];
      }
      a[i] = p * fr[i] + q * gr[i];
      b[i] = p * fi[i] + q * gi[i];
    }
    fftInPlace(a, b, true);
    return a;
  });
}
const ratio = (a: number, b: number) => (Math.exp(a - b) * (1 - Math.exp(-2 * a))) / (1 - Math.exp(-2 * b));
/** The largest factor by which a wave problem closed in time blows up one mode, among the first `most`. */
export const worstDivision = (top: number, most: number): number => Math.max(...Array.from({ length: most }, (_, i) => 1 / Math.abs(Math.sin((i + 1) * top))));

// ---------------------------------------------------------------- a thin wing in the wind

/**
 * The speed added by a thin symmetric wing to a wind of 1 blowing to the right, (1 − M²)φ_xx + φ_yy = 0. `slope` holds the slopes of the upper surface in equal
 * pieces of the chord [0, 1]. Below the speed of sound every piece acts on every point; above it only on points inside its wedge.
 */
export function windSpeed(slope: ArrayLike<number>, mach: number, x: number, y: number): number {
  const n = slope.length;
  const a = Math.abs(y);
  if (mach < 1) {
    const beta = Math.sqrt(1 - mach * mach);
    const by = Math.max(beta * a, 0.35 / n);
    let s = 0;
    // The integral of (x − ξ)/((x − ξ)² + β²y²) over each piece.
    for (let i = 0; i < n; i++) s += slope[i] * 0.5 * Math.log(((x - i / n) ** 2 + by * by) / ((x - (i + 1) / n) ** 2 + by * by));
    return s / (Math.PI * beta);
  }
  const lambda = Math.sqrt(mach * mach - 1);
  const foot = x - lambda * a;
  return foot < 0 || foot >= 1 ? 0 : -slope[Math.floor(foot * n)] / lambda;
}
/** Half the angle of the wedge behind a point that flies faster than sound. */
export const machAngle = (mach: number): number => Math.asin(1 / mach);
