/** Problems with conditions at both ends: a throw at a target, a ruler pressed at its ends, and a string of uneven thickness. */
import { adaptive, bisect, lottery } from './solve';

// ---------------------------------------------------------------- the throw
export interface Air {
  /** Drag per metre: the acceleration is drag × speed². */
  drag: number;
  /** Wind along the ground in m/s. */
  wind: number;
}
const G = 9.81;
/** The flight of a ball thrown at `angle` (radians) until it is back at the height `floor` on the way down. */
export function flight(speed: number, angle: number, air: Air, floor = 0): { path: [number, number][]; land: number; time: number } {
  const s = adaptive((_t, y, o) => {
    const [u, v] = [y[2] - air.wind, y[3]];
    const d = air.drag * Math.hypot(u, v);
    o[0] = y[2];
    o[1] = y[3];
    o[2] = -d * u;
    o[3] = -G - d * v;
  }, 0, [0, 0, speed * Math.cos(angle), speed * Math.sin(angle)], 60, { tol: 1e-8, longest: 0.08, until: (y) => y[1] < floor && y[3] < 0 });
  const path: [number, number][] = [[0, 0]];
  for (let i = 1; i < s.t.length; i++) {
    const [a, b] = [s.y[i - 1], s.y[i]];
    if (b[1] < floor && b[3] < 0) {
      // Cubic between the two moments, from places and speeds.
      const h = s.t[i] - s.t[i - 1];
      const cubic = (k: number, q: number) => {
        const [p0, p1, m0, m1] = [a[k], b[k], h * a[k + 2], h * b[k + 2]];
        return (2 * q ** 3 - 3 * q * q + 1) * p0 + (q ** 3 - 2 * q * q + q) * m0 + (3 * q * q - 2 * q ** 3) * p1 + (q ** 3 - q * q) * m1;
      };
      if (a[1] < floor) return { path, land: a[0], time: s.t[i - 1] };
      const q = bisect((z) => cubic(1, z) - floor, 0, 1);
      const land = cubic(0, q);
      path.push([land, floor]);
      return { path, land, time: s.t[i - 1] + q * h };
    }
    path.push([b[0], b[1]]);
  }
  return { path, land: path.at(-1)![0], time: 60 };
}
/** Every angle that lands on the target, by scanning and halving. */
export function aims(speed: number, air: Air, target: number): number[] {
  const miss = (a: number) => flight(speed, a, air).land - target;
  const n = 44;
  const A = (i: number) => 0.02 + ((Math.PI - 0.04) * i) / n;
  const v = Array.from({ length: n + 1 }, (_, i) => miss(A(i)));
  const out: number[] = [];
  for (let i = 0; i < n; i++) if (v[i] > 0 !== v[i + 1] > 0) out.push(bisect(miss, A(i), A(i + 1), 40));
  return out;
}

// ---------------------------------------------------------------- the ruler
/** Complete elliptic integrals K and E of modulus k, by the arithmetic–geometric mean. */
export function elliptic(k: number): { K: number; E: number } {
  let [a, b, c] = [1, Math.sqrt(1 - k * k), k];
  let sum = (c * c) / 2;
  for (let n = 0, p = 1; n < 40 && Math.abs(c) > 1e-16; n++, p *= 2) {
    [a, b, c] = [(a + b) / 2, Math.sqrt(a * b), (a - b) / 2];
    sum += p * c * c;
  }
  const K = Math.PI / (2 * a);
  return { K, E: K * (1 - sum) };
}
/** Distance between the ends of a pinned strip of length 1 whose ends lean at angle α, in its n-th shape (the same for every n). */
export const span = (alpha: number): number => {
  const { K, E } = elliptic(Math.sin(alpha / 2));
  return (2 * E) / K - 1;
};
/** Load P (in units of stiffness ÷ length²) that holds it there: θ″ + P sin θ = 0 with θ′ = 0 at the ends. */
export const loadFor = (alpha: number, n: number): number => (2 * n * elliptic(Math.sin(alpha / 2)).K) ** 2;
/** The lean of the ends when they have been pushed together to a given distance. */
export const leanFor = (distance: number): number => (distance >= 1 ? 0 : bisect((a) => distance - span(a), 0, 2.9));
/** The strip itself, by solving the equation from one end. */
export function strip(alpha: number, n: number, points = 160): [number, number][] {
  const P = loadFor(alpha, n);
  const s = adaptive((_s, y, o) => {
    o[0] = y[1];
    o[1] = -P * Math.sin(y[0]);
    o[2] = Math.cos(y[0]);
    o[3] = Math.sin(y[0]);
  }, 0, [alpha, 0, 0, 0], 1, { tol: 1e-9, longest: 1 / points });
  return s.y.map((y) => [y[2], y[3]]);
}

// ---------------------------------------------------------------- the string
/** y″ = −λ ρ(x) y on [0, 1] from y(0) = 0, y′(0) = 1. ρ is given by samples. Returns samples of y. */
export function pluck(rho: ArrayLike<number>, lambda: number, n = 240): Float64Array {
  const at = (x: number) => {
    const s = Math.min(rho.length - 1.000001, x * (rho.length - 1));
    const i = Math.floor(s);
    return rho[i] + (s - i) * (rho[i + 1] - rho[i]);
  };
  const h = 1 / n;
  const out = new Float64Array(n + 1);
  let [y, v] = [0, 1];
  for (let i = 0; i < n; i++) {
    const [r0, r1, r2] = [at(i * h), at((i + 0.5) * h), at((i + 1) * h)].map((r) => -lambda * r);
    const [a, p] = [v, r0 * y];
    const [b, q] = [v + (h / 2) * p, r1 * (y + (h / 2) * a)];
    const [c, r] = [v + (h / 2) * q, r1 * (y + (h / 2) * b)];
    const [d, s] = [v + h * r, r2 * (y + h * c)];
    y += (h / 6) * (a + 2 * b + 2 * c + d);
    v += (h / 6) * (p + 2 * q + 2 * r + s);
    out[i + 1] = y;
  }
  return out;
}
/** Zeros strictly inside the string. */
export function crossings(y: ArrayLike<number>): number {
  let n = 0;
  for (let i = 2; i < y.length - 1; i++) if (y[i] > 0 !== y[i - 1] > 0) n++;
  return n;
}
/** The first few λ for which the far end comes out at zero. Sturm: the k-th shape has k − 1 zeros inside, so counting zeros brackets each of them. */
export function notes(rho: ArrayLike<number>, count: number): number[] {
  const out: number[] = [];
  const below = (l: number) => {
    const y = pluck(rho, l);
    // Zeros in (0, 1]: how many notes lie at or below λ.
    return crossings(y) + (y[y.length - 1] > 0 !== y[y.length - 2] > 0 ? 1 : 0);
  };
  let hi = 10;
  for (let k = 1; k <= count; k++) {
    let lo = out.at(-1) ?? 0;
    while (below(hi) < k && hi < 1e6) hi *= 1.6;
    let top = hi;
    for (let i = 0; i < 46; i++) {
      const m = (lo + top) / 2;
      if (below(m) >= k) top = m;
      else lo = m;
    }
    out.push((lo + top) / 2);
  }
  return out;
}
/** A target that is the same for everyone who presses the button the same number of times. */
export const newTarget = (press: number): number => 18 + 50 * lottery(press * 7 + 3)();
