/**
 * Planets and asteroids over long times, by symplectic splitting: exact Kepler motion about the Sun,
 * interrupted by small kicks (Wisdom and Holman, Astron. J. 102, 1528, 1991; in the coordinates of
 * Duncan, Levison and Lee, Astron. J. 116, 2067, 1998). Lengths in AU, times in years, masses in Suns.
 */
import { solveKepler } from '@/lib/mechanics/orbits';

export const GM = 4 * Math.PI ** 2;

/**
 * Moves r, v (three numbers each, at `o`) along their Kepler orbit for a time h. Returns false if the orbit
 * is not an ellipse or the solution fails.
 */
export function drift(r: Float64Array, v: Float64Array, o: number, h: number, mu = GM): boolean {
  const [x, y, z, u, w, q] = [r[o], r[o + 1], r[o + 2], v[o], v[o + 1], v[o + 2]];
  const r0 = Math.sqrt(x * x + y * y + z * z);
  const inverse = 2 / r0 - (u * u + w * w + q * q) / mu;
  if (!(inverse > 0)) return false;
  const a = 1 / inverse;
  const n = Math.sqrt(mu * inverse) * inverse;
  const c0 = 1 - r0 * inverse;
  const s0 = (x * u + y * w + z * q) / Math.sqrt(mu * a);
  const m = n * h - 2 * Math.PI * Math.round((n * h) / (2 * Math.PI));
  let e = m + s0 * (Math.cos(m) - 1) + c0 * Math.sin(m);
  let c = 1;
  let s = 0;
  let f = 1;
  let ok = false;
  for (let i = 0; i < 30; i++) {
    c = Math.cos(e);
    s = Math.sin(e);
    f = 1 - c0 * c + s0 * s;
    const d = (e - c0 * s + s0 * (1 - c) - m) / f;
    e -= Math.abs(d) > 1 ? Math.sign(d) : d;
    if (Math.abs(d) < 1e-13) {
      ok = true;
      break;
    }
  }
  if (!ok) return false;
  c = Math.cos(e);
  s = Math.sin(e);
  f = 1 - c0 * c + s0 * s;
  const F = 1 - (a / r0) * (1 - c);
  const Gt = (m - (e - s)) / n;
  const Fd = (-n * a * a * s) / (r0 * a * f);
  const Gd = 1 - (1 - c) / f;
  r[o] = F * x + Gt * u;
  r[o + 1] = F * y + Gt * w;
  r[o + 2] = F * z + Gt * q;
  v[o] = Fd * x + Gd * u;
  v[o + 1] = Fd * y + Gd * w;
  v[o + 2] = Fd * z + Gd * q;
  return true;
}

export interface Elements {
  a: number;
  e: number;
  /** Degrees: inclination, longitude of the node, longitude of perihelion, mean longitude. */
  i: number;
  node: number;
  peri: number;
  L: number;
}
export interface Giant extends Elements {
  name: string;
  mass: number;
  colour: string;
}
/**
 * The four giant planets at J2000. Elements: E. M. Standish and J. G. Williams, "Approximate positions
 * of the planets", NASA/JPL Solar System Dynamics, table 1. Masses: JPL DE440 (Park and others 2021), planet with moons.
 */
export const GIANTS: readonly Giant[] = [
  { name: 'Jupiter', mass: 1 / 1047.348625, a: 5.202887, e: 0.04838624, i: 1.30439695, node: 100.47390909, peri: 14.72847983, L: 34.39644051, colour: '#fb923c' },
  { name: 'Saturn', mass: 1 / 3497.9018, a: 9.53667594, e: 0.05386179, i: 2.48599187, node: 113.66242448, peri: 92.59887831, L: 49.95424423, colour: '#fde047' },
  { name: 'Uranus', mass: 1 / 22902.951, a: 19.18916464, e: 0.04725744, i: 0.77263783, node: 74.01692503, peri: 170.9542763, L: 313.23810451, colour: '#67e8f9' },
  { name: 'Neptune', mass: 1 / 19412.2598, a: 30.06992276, e: 0.00859048, i: 1.77004347, node: 131.78422574, peri: 44.96476227, L: -55.12002969, colour: '#818cf8' },
];
const DEG = Math.PI / 180;
export function placeOnOrbit(el: Elements, mu = GM): { r: [number, number, number]; v: [number, number, number] } {
  const M = (el.L - el.peri) * DEG;
  const E = solveKepler(M - 2 * Math.PI * Math.floor(M / (2 * Math.PI)), el.e);
  const b = Math.sqrt(1 - el.e * el.e);
  const n = Math.sqrt(mu / el.a ** 3);
  const f = n / (1 - el.e * Math.cos(E));
  const p: [number, number] = [el.a * (Math.cos(E) - el.e), el.a * b * Math.sin(E)];
  const q: [number, number] = [-el.a * f * Math.sin(E), el.a * b * f * Math.cos(E)];
  const [w, N, I] = [(el.peri - el.node) * DEG, el.node * DEG, el.i * DEG];
  const turn = ([x, y]: [number, number]): [number, number, number] => {
    const [c, s] = [x * Math.cos(w) - y * Math.sin(w), x * Math.sin(w) + y * Math.cos(w)];
    const t = s * Math.cos(I);
    return [c * Math.cos(N) - t * Math.sin(N), c * Math.sin(N) + t * Math.cos(N), s * Math.sin(I)];
  };
  return { r: turn(p), v: turn(q) };
}

export interface System {
  /** Places as seen from the Sun; velocities as seen from the centre of mass. */
  r: Float64Array;
  v: Float64Array;
  m: Float64Array;
  t: number;
  /** Set when the integrator can no longer be trusted: two planets have come close, or one has left. */
  broken: string | null;
  names: string[];
}
export function newSystem(planets: readonly (Elements & { mass: number; name: string })[]): System {
  const n = planets.length;
  const s: System = { r: new Float64Array(3 * n), v: new Float64Array(3 * n), m: Float64Array.from(planets, (p) => p.mass), t: 0, broken: null, names: planets.map((p) => p.name) };
  planets.forEach((p, i) => {
    const at = placeOnOrbit(p, GM * (1 + p.mass));
    s.r.set(at.r, 3 * i);
    s.v.set(at.v, 3 * i);
  });
  const total = 1 + s.m.reduce((a, b) => a + b, 0);
  for (let q = 0; q < 3; q++) {
    let c = 0;
    for (let i = 0; i < n; i++) c += s.m[i] * s.v[3 * i + q];
    for (let i = 0; i < n; i++) s.v[3 * i + q] -= c / total;
  }
  return s;
}
export const copySystem = (s: System): System => ({ ...s, r: s.r.slice(), v: s.v.slice(), m: s.m.slice() });
/** Nearer than three Hill radii counts as a close encounter, for which the method was not made. */
const HILL = (m: number) => Math.cbrt(m / 3);
function kickAll(s: System, h: number) {
  const { r, v, m } = s;
  const n = m.length;
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      const [a, b] = [3 * i, 3 * j];
      const [dx, dy, dz] = [r[b] - r[a], r[b + 1] - r[a + 1], r[b + 2] - r[a + 2]];
      const d2 = dx * dx + dy * dy + dz * dz;
      const d = Math.sqrt(d2);
      const near = HILL(m[i] + m[j]) * Math.sqrt(r[a] ** 2 + r[a + 1] ** 2 + r[a + 2] ** 2);
      if (d < near) s.broken = `${s.names[i]} and ${s.names[j]} have met`;
      const k = (GM * h) / (d2 * d);
      const [ki, kj] = [k * m[j], k * m[i]];
      v[a] += ki * dx;
      v[a + 1] += ki * dy;
      v[a + 2] += ki * dz;
      v[b] -= kj * dx;
      v[b + 1] -= kj * dy;
      v[b + 2] -= kj * dz;
    }
}
function jump(s: System, h: number) {
  const { r, v, m } = s;
  const n = m.length;
  for (let q = 0; q < 3; q++) {
    let p = 0;
    for (let i = 0; i < n; i++) p += m[i] * v[3 * i + q];
    for (let i = 0; i < n; i++) r[3 * i + q] += h * p;
  }
}
export function stepSystem(s: System, h: number): void {
  if (s.broken) return;
  kickAll(s, h / 2);
  jump(s, h / 2);
  for (let i = 0; i < s.m.length; i++) if (!drift(s.r, s.v, 3 * i, h)) s.broken = `${s.names[i]} has been thrown out`;
  jump(s, h / 2);
  kickAll(s, h / 2);
  s.t += h;
}
/** Total energy, in solar masses × AU² / year². */
export function systemEnergy(s: System): number {
  const { r, v, m } = s;
  let e = 0;
  const p = [0, 0, 0];
  for (let i = 0; i < m.length; i++) {
    const a = 3 * i;
    e += 0.5 * m[i] * (v[a] ** 2 + v[a + 1] ** 2 + v[a + 2] ** 2) - (GM * m[i]) / Math.hypot(r[a], r[a + 1], r[a + 2]);
    for (let q = 0; q < 3; q++) p[q] += m[i] * v[a + q];
    for (let j = i + 1; j < m.length; j++) e -= (GM * m[i] * m[j]) / Math.hypot(r[a] - r[3 * j], r[a + 1] - r[3 * j + 1], r[a + 2] - r[3 * j + 2]);
  }
  return e + 0.5 * (p[0] ** 2 + p[1] ** 2 + p[2] ** 2);
}
/** Semi-major axis and eccentricity of the orbit that a planet is on just now. */
export function orbitOf(r: ArrayLike<number>, v: ArrayLike<number>, o: number, mu = GM): { a: number; e: number } {
  const [x, y, z, u, w, q] = [r[o], r[o + 1], r[o + 2], v[o], v[o + 1], v[o + 2]];
  const d = Math.hypot(x, y, z);
  const v2 = u * u + w * w + q * q;
  const a = 1 / (2 / d - v2 / mu);
  const rv = x * u + y * w + z * q;
  const k = v2 / mu - 1 / d;
  return { a, e: Math.hypot(k * x - (rv / mu) * u, k * y - (rv / mu) * w, k * z - (rv / mu) * q) };
}

// ---------------------------------------------------------------------------
// The asteroid belt, stirred by Jupiter
// ---------------------------------------------------------------------------

const JUPITER = GIANTS[0];
export const JUPITER_YEAR = Math.sqrt(JUPITER.a ** 3 / (1 + JUPITER.mass));
/** Steps in a Jupiter year: about a third of an Earth year each. */
const PER = 36;
const H = JUPITER_YEAR / PER;
function jupiterTable(e: number): Float64Array {
  const t = new Float64Array(3 * PER);
  for (let i = 0; i < PER; i++) {
    const E = solveKepler((2 * Math.PI * i) / PER, e);
    const [x, y] = [JUPITER.a * (Math.cos(E) - e), JUPITER.a * Math.sqrt(1 - e * e) * Math.sin(E)];
    t.set([x, y, 1 / Math.hypot(x, y) ** 3], 3 * i);
  }
  return t;
}
export interface Belt {
  r: Float64Array;
  v: Float64Array;
  start: Float64Array;
  a: Float64Array;
  e: Float64Array;
  /** Highest eccentricity reached so far. */
  top: Float64Array;
  /** Year in which the asteroid began to cross the orbit of Mars or was thrown out, or 0. */
  lost: Float64Array;
  steps: number;
  years: number;
  jupiter: Float64Array;
  /** Jupiter's mass in units of the real one. */
  weight: number;
}
/** Mars at its farthest from the Sun, AU. */
export const MARS_REACH = 1.666;
export function newBelt(count: number, from: number, to: number, coin: () => number, { weight = 1, jupiterE = JUPITER.e } = {}): Belt {
  const b: Belt = {
    r: new Float64Array(3 * count), v: new Float64Array(3 * count), start: new Float64Array(count), a: new Float64Array(count), e: new Float64Array(count), top: new Float64Array(count), lost: new Float64Array(count), steps: 0, years: 0, jupiter: jupiterTable(jupiterE), weight,
  };
  for (let i = 0; i < count; i++) {
    const a = from + ((to - from) * (i + coin())) / count;
    const at = placeOnOrbit({ a, e: 0.02 + 0.13 * coin(), i: 0, node: 0, peri: 360 * coin(), L: 360 * coin() });
    b.r.set(at.r, 3 * i);
    b.v.set(at.v, 3 * i);
    b.start[i] = a;
  }
  measureBelt(b);
  return b;
}
export function measureBelt(b: Belt): void {
  for (let i = 0; i < b.start.length; i++) {
    if (b.lost[i]) continue;
    const { a, e } = orbitOf(b.r, b.v, 3 * i);
    b.a[i] = a;
    b.e[i] = e;
    if (e > b.top[i]) b.top[i] = e;
    if (!(a > 0) || !(e < 1) || a * (1 - e) < MARS_REACH || a * (1 + e) > JUPITER.a - 0.4) b.lost[i] = Math.max(1, b.years);
  }
}
/** Moves every asteroid on by whole Jupiter years. The asteroids are too light to pull on anything. */
export function stepBelt(b: Belt, jupiterYears: number): void {
  const { r, v, jupiter, lost } = b;
  const k = GM * JUPITER.mass * b.weight * H;
  const n = lost.length;
  const total = jupiterYears * PER;
  for (let i = 0; i < n; i++) {
    if (lost[i]) continue;
    const o = 3 * i;
    for (let s = 0; s < total; s++) {
      // Half a drift, a kick, half a drift: joined up into whole drifts between kicks.
      if (!drift(r, v, o, s === 0 ? H / 2 : H)) {
        lost[i] = Math.max(1, b.years);
        break;
      }
      const q = 3 * (s % PER);
      const [x, y] = [jupiter[q], jupiter[q + 1]];
      const [dx, dy] = [x - r[o], y - r[o + 1]];
      const d2 = dx * dx + dy * dy;
      const c = 1 / (d2 * Math.sqrt(d2));
      v[o] += k * (dx * c - x * jupiter[q + 2]);
      v[o + 1] += k * (dy * c - y * jupiter[q + 2]);
    }
    if (!lost[i] && !drift(r, v, o, H / 2)) lost[i] = Math.max(1, b.years);
  }
  b.steps += total;
  b.years += jupiterYears * JUPITER_YEAR;
  measureBelt(b);
}
/** Where an asteroid goes round p times while Jupiter goes round q times. */
export const resonance = (p: number, q: number): number => JUPITER.a * (q / p) ** (2 / 3);
