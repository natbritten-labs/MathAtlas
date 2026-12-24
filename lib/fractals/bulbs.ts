/** The anatomy of the Mandelbrot set: periods, the fractions attached to bulbs, and external rays. */
import { cx, type Complex } from '@/lib/complex/arithmetic';

export interface Cycle {
  period: number;
  points: Complex[];
  /** Size of the derivative round the cycle: below 1 the cycle attracts, 0 at the centre of a component. */
  multiplier: number;
}

/** The attracting cycle of z² + c, if 0 is drawn to one of length at most `max`. */
export function attractingCycle(c: Complex, max = 400, settle = 40000): Cycle | null {
  let [x, y] = [0, 0];
  for (let k = 0; k < settle; k++) {
    [x, y] = [x * x - y * y + c.re, 2 * x * y + c.im];
    if (x * x + y * y > 16) return null;
  }
  const [x0, y0] = [x, y];
  const points: Complex[] = [];
  let m = 1;
  for (let n = 1; n <= max; n++) {
    points.push(cx(x, y));
    m *= 2 * Math.hypot(x, y);
    [x, y] = [x * x - y * y + c.re, 2 * x * y + c.im];
    if (Math.hypot(x - x0, y - y0) < 1e-8) return m < 1 ? { period: n, points, multiplier: m } : null;
  }
  return null;
}

/**
 * For c in a bulb growing on the main cardioid, the fraction p/q: the cycle's q points stand round the
 * fixed point α, and each step carries every one of them p places on, anticlockwise. Null when the cycle
 * does not turn like that, as in other components. A cycle can turn evenly by accident (every 3-cycle
 * does), so the turning of the plane about α is checked too: by Yoccoz's inequality, everywhere in the
 * part of the set growing from p/q it lies within log 2 / q radians of 2πp/q.
 */
export function rotationNumber(c: Complex, cycle: Cycle): { p: number; q: number } | null {
  const q = cycle.period;
  if (q < 2) return null;
  // α = (1 − √(1 − 4c))/2
  const [u, v] = [1 - 4 * c.re, -4 * c.im];
  const r = Math.hypot(u, v);
  const s = cx(Math.sqrt((r + u) / 2), Math.sign(v || 1) * Math.sqrt(Math.max(0, r - u) / 2));
  const alpha = cx((1 - s.re) / 2, -s.im / 2);
  const angles = cycle.points.map((z, k) => ({ k, a: Math.atan2(z.im - alpha.im, z.re - alpha.re) })).sort((a, b) => a.a - b.a);
  const place = new Array<number>(q);
  angles.forEach(({ k }, i) => (place[k] = i));
  const p = (place[1] - place[0] + q) % q;
  for (let k = 0; k < q; k++) if ((place[(k + 1) % q] - place[k] + q) % q !== p) return null;
  const turn = Math.atan2(alpha.im, alpha.re) - (2 * Math.PI * p) / q;
  const off = Math.abs(turn - 2 * Math.PI * Math.round(turn / (2 * Math.PI)));
  return gcd(p, q) === 1 && off <= Math.LN2 / q + 1e-6 ? { p, q } : null;
}

export const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/** Where the bulb p/q touches the cardioid: c = μ/2 − μ²/4 with μ = exp(2πi p/q). */
export function bulbRoot(p: number, q: number): Complex {
  const t = (2 * Math.PI * p) / q;
  return cx(Math.cos(t) / 2 - Math.cos(2 * t) / 4, Math.sin(t) / 2 - Math.sin(2 * t) / 4);
}

/** The two external angles, as numerators over 2^q − 1, whose rays land where the bulb p/q touches the cardioid. */
export function bulbAngles(p: number, q: number): { low: number; high: number; over: number } {
  const over = 2 ** q - 1;
  let first = 0;
  for (let k = 0; k < q; k++) first = 2 * first + ((k * p) % q >= q - p ? 1 : 0);
  // The angles that doubling carries round in this order; the bulb sits in the narrowest gap between them.
  const orbit = [first];
  for (let k = 1; k < q; k++) orbit.push((2 * orbit[k - 1]) % over);
  orbit.sort((a, b) => a - b);
  let best = { low: orbit[0], high: orbit[1] ?? orbit[0], gap: Infinity };
  orbit.forEach((low, k) => {
    const high = orbit[(k + 1) % q];
    const gap = (high - low + over) % over;
    if (gap > 0 && gap < best.gap) best = { low, high, gap };
  });
  return { low: best.low, high: best.high, over };
}

const SHARP = 8;
const LOG_R = Math.log(1e4);

/**
 * The external ray at angle p/q (in turns) of the Mandelbrot set, or of the Julia set of `c`, from far
 * away inwards. Along it the potential halves with every level; each point is found by Newton's method
 * from the one before. `landed` is false when double precision or the level limit stopped it early.
 */
export function externalRay(p: number, q: number, julia: Complex | null, levels = 220): { points: Complex[]; steady: number } {
  let numerator = ((p % q) + q) % q;
  let a = (2 * Math.PI * numerator) / q;
  let [x, y] = [1e4 * Math.cos(a), 1e4 * Math.sin(a)];
  const points: Complex[] = [];
  let steady = Infinity;
  for (let level = 1; level <= levels; level++) {
    a = (2 * Math.PI * numerator) / q;
    for (let s = 1; s <= SHARP; s++) {
      const size = Math.exp(LOG_R * 2 ** (-s / SHARP));
      const [tx, ty] = [size * Math.cos(a), size * Math.sin(a)];
      const [fromX, fromY] = [x, y];
      let ok = false;
      for (let k = 0; k < 40; k++) {
        // Value and derivative after level − 1 squarings.
        let [zx, zy, dx, dy] = [x, y, 1, 0];
        for (let n = 1; n < level; n++) {
          [dx, dy] = [2 * (zx * dx - zy * dy) + (julia ? 0 : 1), 2 * (zx * dy + zy * dx)];
          [zx, zy] = [zx * zx - zy * zy + (julia ? julia.re : x), 2 * zx * zy + (julia ? julia.im : y)];
        }
        const m = dx * dx + dy * dy;
        const [ex, ey] = [zx - tx, zy - ty];
        const [ux, uy] = [(ex * dx + ey * dy) / m, (ey * dx - ex * dy) / m];
        if (!Number.isFinite(ux + uy)) break;
        x -= ux;
        y -= uy;
        if (Math.hypot(ux, uy) < 1e-14 * (1 + Math.hypot(x, y))) {
          ok = true;
          break;
        }
        ok = Math.hypot(ux, uy) < 1e-11;
      }
      if (!ok || !Number.isFinite(x + y)) return { points, steady };
      points.push(cx(x, y));
      steady = Math.hypot(x - fromX, y - fromY);
    }
    if (steady < 1e-13) break;
    numerator = (2 * numerator) % q;
  }
  return { points, steady };
}

/** The best published count of the area: 1.5065918849 ± 0.0000000028 (T. Förstemann 2012, numerical, from pixel counting). */
export const AREA_ESTIMATE = 1.5065918849;
