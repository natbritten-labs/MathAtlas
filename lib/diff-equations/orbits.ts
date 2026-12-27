/** Orbits followed step by step, a flight past a moving planet, and a dog that runs straight at you. Lengths in astronomical units, time in years. */
import { adaptive, type Solution } from './solve';

export const SUN = 4 * Math.PI * Math.PI;
export type Orbiter = 'euler' | 'twisted' | 'leapfrog' | 'rk4';
/** One step of a planet at (x, y) with speed (u, v) round the Sun. */
export function orbitStep(how: Orbiter, s: Float64Array, h: number): void {
  const pull = (x: number, y: number): [number, number] => {
    const k = -SUN / (x * x + y * y) ** 1.5;
    return [k * x, k * y];
  };
  const [x, y, u, v] = s;
  if (how === 'euler') {
    const [a, b] = pull(x, y);
    s.set([x + h * u, y + h * v, u + h * a, v + h * b]);
  } else if (how === 'twisted') {
    const [a, b] = pull(x, y);
    s[2] = u + h * a;
    s[3] = v + h * b;
    s[0] = x + h * s[2];
    s[1] = y + h * s[3];
  } else if (how === 'leapfrog') {
    const [a, b] = pull(x, y);
    const [p, q] = [u + (h / 2) * a, v + (h / 2) * b];
    s[0] = x + h * p;
    s[1] = y + h * q;
    const [c, d] = pull(s[0], s[1]);
    s[2] = p + (h / 2) * c;
    s[3] = q + (h / 2) * d;
  } else {
    const f = (z: ArrayLike<number>) => [z[2], z[3], ...pull(z[0], z[1])];
    const go = (k: number[], d: number) => [x + d * k[0], y + d * k[1], u + d * k[2], v + d * k[3]];
    const a = f(s);
    const b = f(go(a, h / 2));
    const c = f(go(b, h / 2));
    const d = f(go(c, h));
    for (let i = 0; i < 4; i++) s[i] += (h / 6) * (a[i] + 2 * b[i] + 2 * c[i] + d[i]);
  }
}
/** How often each method asks for the pull of the Sun in one step. */
export const ASKS: Record<Orbiter, number> = { euler: 1, twisted: 1, leapfrog: 1, rk4: 4 };
export const orbitEnergy = (s: ArrayLike<number>): number => (s[2] ** 2 + s[3] ** 2) / 2 - SUN / Math.hypot(s[0], s[1]);
/** A planet at its farthest point, on an ellipse of half-length 1 and the given eccentricity: one turn takes a year. */
export const startOrbit = (e: number): Float64Array => Float64Array.from([1 + e, 0, 0, 2 * Math.PI * Math.sqrt((1 - e) / (1 + e))]);

// ---------------------------------------------------------------- the slingshot
/** Jupiter on a circle: 5.203 au, 1/1047.35 of the Sun's mass, radius 71 492 km. */
export const JUPITER = { r: 5.203, mass: 1 / 1047.35, size: 71492 / 149597870.7 };
export const KMS = 149597870.7 / (365.25 * 86400);
const turn = (2 * Math.PI) / JUPITER.r ** 1.5;
export const jupiterAt = (t: number, phase: number): [number, number] => [JUPITER.r * Math.cos(phase + turn * t), JUPITER.r * Math.sin(phase + turn * t)];
export interface Voyage {
  run: Solution;
  /** Nearest approach to Jupiter: distance in its radii, and when. */
  near: number;
  when: number;
  crashed: boolean;
}
/** A craft leaves the Earth's orbit at (1, 0) with a speed in km/s, `tilt` radians outward from the Earth's own direction. The Sun stands still; Jupiter moves on its circle. */
export function voyage(kms: number, tilt: number, phase: number, years: number, mass = JUPITER.mass, tol = 1e-9): Voyage {
  const v = kms / KMS;
  const run = adaptive((t, y, o) => {
    const [jx, jy] = jupiterAt(t, phase);
    const s = SUN / (y[0] ** 2 + y[1] ** 2) ** 1.5;
    const [dx, dy] = [y[0] - jx, y[1] - jy];
    const j = (SUN * mass) / Math.max(JUPITER.size ** 2 / 4, dx * dx + dy * dy) ** 1.5;
    o[0] = y[2];
    o[1] = y[3];
    o[2] = -s * y[0] - j * dx;
    o[3] = -s * y[1] - j * dy;
  }, 0, [1, 0, v * Math.sin(tilt), v * Math.cos(tilt)], years, { tol, longest: 0.05, most: 6000 });
  let [near, when] = [Infinity, 0];
  const gap = (t: number, y: ArrayLike<number>) => {
    const [jx, jy] = jupiterAt(t, phase);
    return Math.hypot(y[0] - jx, y[1] - jy);
  };
  for (let i = 0; i < run.t.length; i++) {
    const d = gap(run.t[i], run.y[i]);
    if (d < near) [near, when] = [d, run.t[i]];
  }
  near /= JUPITER.size;
  return { run, near, when, crashed: near < 1 };
}
/** The energy in the frame that turns with Jupiter (Jacobi 1836): constant however wild the flight. */
export function jacobi(t: number, y: ArrayLike<number>, phase: number, mass = JUPITER.mass): number {
  const [jx, jy] = jupiterAt(t, phase);
  // With the Sun held still the pull of Jupiter alone turns with it, and E − ωL stays the same.
  return (y[2] ** 2 + y[3] ** 2) / 2 - SUN / Math.hypot(y[0], y[1]) - (SUN * mass) / Math.hypot(y[0] - jx, y[1] - jy) - turn * (y[0] * y[3] - y[1] * y[2]);
}
export const speedOf = (y: ArrayLike<number>): number => Math.hypot(y[2], y[3]) * KMS;
/** Speed needed to leave the Sun for good from distance r, in km/s. */
export const escapeSpeed = (r: number): number => Math.sqrt((2 * SUN) / r) * KMS;

// ---------------------------------------------------------------- the chase
/** One step of a dog that runs straight at its target. */
export function chaseStep(dog: readonly [number, number], hare: readonly [number, number], speed: number, h: number): [number, number] {
  const [dx, dy] = [hare[0] - dog[0], hare[1] - dog[1]];
  const d = Math.hypot(dx, dy);
  const k = d > 0 ? Math.min(1, (speed * h) / d) : 0;
  return [dog[0] + k * dx, dog[1] + k * dy];
}
/** A hare running in a straight line at right angles to the first line of sight, `d` away, at `k` times the dog's speed, gets this far (Bouguer 1732). */
export const hareRun = (d: number, k: number): number => (k < 1 ? (d * k) / (1 - k * k) : Infinity);
