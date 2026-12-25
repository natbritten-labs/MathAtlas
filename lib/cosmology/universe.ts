import { expansion2, type Universe } from '@/lib/relativity/cosmology';

/**
 * Times and distances in an expanding universe. Built on the Friedmann equation in
 * lib/relativity/cosmology.ts: scale factor a = 1 today, times in 1/H0 and lengths in c/H0 unless a
 * function says otherwise.
 */
/** Light years in a parsec (so also millions of light years in a megaparsec). */
export const LY = 3.261564;
/** 1/H0 in billions of years, which is also c/H0 in billions of light years. */
export const hubbleGyr = (h0: number) => 977.792 / h0;
export const curvature = (u: Universe) => 1 - u.matter - u.radiation - u.dark;
/** Our universe as Planck measured it (see STANDARD), with neutrinos counted as radiation. */
export const OURS: Universe = { matter: 0.3153, radiation: 9.24e-5, dark: 0.6846, w0: -1, wa: 0, h0: 67.36 };
/** The same matter and expansion rate with nothing else in it. */
export const flatUniverse = (matter: number, w0 = -1, wa = 0, h0 = 67.36): Universe => {
  const radiation = 4.18e-5 / (h0 / 100) ** 2;
  return { matter, radiation, dark: 1 - matter - radiation, w0, wa, h0 };
};

/** Time and light distance against scale factor, tabulated evenly in ln a. */
export interface Timeline {
  u: Universe;
  x0: number;
  dx: number;
  /** Cosmic time since the bang. */
  t: Float64Array;
  /** Comoving distance light has covered since the bang. */
  eta: Float64Array;
  /** Index of today. */
  now: number;
  /** Comoving distance light can still cover in the whole future, from today (Infinity without a horizon). */
  future: number;
}
/** Null if the universe never had some smaller size: it had no bang, or does not last to the end of the table. */
export function timeline(u: Universe, aMax = 100): Timeline | null {
  const x0 = Math.log(1e-9);
  const n0 = 2400;
  const dx = -x0 / n0;
  const n = n0 + Math.ceil(Math.log(aMax) / dx) + 1;
  const t = new Float64Array(n);
  const eta = new Float64Array(n);
  const f = (x: number) => 1 / Math.sqrt(expansion2(u, Math.exp(x)));
  const a0 = Math.exp(x0);
  if (!(expansion2(u, a0) > 0)) return null;
  // Before the table starts, radiation (or whatever leads) follows a power law.
  const slope = -Math.log(expansion2(u, a0 * 1.01) / expansion2(u, a0)) / Math.log(1.01) / 2;
  t[0] = f(x0) / Math.max(0.05, slope);
  eta[0] = slope > 1.0001 ? f(x0) / a0 / (slope - 1) : 0;
  for (let i = 1; i < n; i++) {
    const a = x0 + (i - 1) * dx;
    const f0 = f(a);
    const f1 = f(a + dx / 2);
    const f2 = f(a + dx);
    if (!Number.isFinite(f0 + f1 + f2)) return null;
    t[i] = t[i - 1] + (dx / 6) * (f0 + 4 * f1 + f2);
    eta[i] = eta[i - 1] + (dx / 6) * (f0 * Math.exp(-a) + 4 * f1 * Math.exp(-a - dx / 2) + f2 * Math.exp(-a - dx));
  }
  const end = Math.exp(x0 + (n - 1) * dx);
  const late = -Math.log(expansion2(u, end * 1.01) / expansion2(u, end)) / Math.log(1.01) / 2;
  const future = late < 0.999 ? eta[n - 1] - eta[n0] + f(x0 + (n - 1) * dx) / end / (1 - late) : Infinity;
  return { u, x0, dx, t, eta, now: n0, future };
}
function read(T: Timeline, table: Float64Array, a: number): number {
  const f = (Math.log(Math.max(1e-9, a)) - T.x0) / T.dx;
  const i = Math.max(0, Math.min(table.length - 2, Math.floor(f)));
  return table[i] + (table[i + 1] - table[i]) * Math.min(1, f - i);
}
export const timeAt = (T: Timeline, a: number) => read(T, T.t, a);
export const etaAt = (T: Timeline, a: number) => read(T, T.eta, a);
/** Age in years at scale factor `a`. */
export function yearsAt(u: Universe, a: number): number {
  const T = timeline(u, Math.max(1.01, a * 1.01));
  return T ? timeAt(T, a) * hubbleGyr(u.h0) * 1e9 : NaN;
}
/** Scale factor when the table `which` reaches `value`. */
export function scaleWhen(T: Timeline, which: 't' | 'eta', value: number): number {
  const q = T[which];
  let lo = 0;
  let hi = q.length - 1;
  if (value >= q[hi]) return Math.exp(T.x0 + hi * T.dx);
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (q[m] > value) hi = m;
    else lo = m;
  }
  const u = q[hi] > q[lo] ? Math.max(0, (value - q[lo]) / (q[hi] - q[lo])) : 0;
  return Math.exp(T.x0 + (lo + u) * T.dx);
}
/** Curve a comoving distance: how wide a unit angle is there (in units of c/H0). */
export function spread(u: Universe, chi: number): number {
  const k = curvature(u);
  const s = Math.sqrt(Math.abs(k));
  if (s * chi < 1e-5) return chi;
  return k > 0 ? Math.sinh(Math.min(300, s * chi)) / s : Math.sin(s * chi) / s;
}

/** The four distances to a galaxy of redshift z, and when its light left. Billions of light years and years. */
export interface Distances {
  /** Where it is now, with a tape measure stretched today. */
  now: number;
  /** Where it was when the light left. */
  then: number;
  /** c times the journey's length: how long ago the light left. */
  travel: number;
  /** How far away it looks from its size. */
  angular: number;
  /** How far away it looks from its brightness. */
  luminosity: number;
  /** Age of the universe when the light left. */
  age: number;
}
export function distances(T: Timeline, z: number): Distances {
  const g = hubbleGyr(T.u.h0);
  const a = 1 / (1 + z);
  const chi = Math.max(0, T.eta[T.now] - etaAt(T, a));
  const wide = Math.abs(spread(T.u, chi));
  const age = timeAt(T, a);
  return { now: chi * g, then: chi * a * g, travel: (T.t[T.now] - age) * g, angular: wide * a * g, luminosity: wide * (1 + z) * g, age: age * g };
}
/** Redshift of a galaxy whose distance today (billions of light years) is `now`. Infinity beyond the edge. */
export function redshiftAt(T: Timeline, now: number): number {
  const chi = now / hubbleGyr(T.u.h0);
  const e = T.eta[T.now] - chi;
  if (e <= T.eta[0]) return Infinity;
  return 1 / Math.min(1, scaleWhen(T, 'eta', e)) - 1;
}

export type Fate = 'crunch' | 'forever';
/**
 * What a universe of matter and a cosmological constant does (radiation left out). `coasting` says how
 * nearly it stands still on the way: the smallest expansion rate, in units of today's, since it was a tenth of its size.
 */
export function classify(matter: number, lambda: number): { bang: boolean; fate: Fate; coasting: number } {
  const k = 1 - matter - lambda;
  // Energy of the expansion, a·E²: a cubic in a. Zeros are the turning points.
  const f = (a: number) => matter + k * a + lambda * a ** 3;
  let bang = f(1e-6) > 0;
  let coasting = Infinity;
  for (let i = 0; i <= 400; i++) {
    const a = 0.0025 * i + 1e-6;
    if (f(a) <= 0) bang = false;
    if (a > 0.1) coasting = Math.min(coasting, Math.sqrt(Math.max(0, f(a)) / a ** 3));
  }
  let fate: Fate = 'forever';
  if (lambda < 0) fate = 'crunch';
  else if (k < 0) {
    // Smallest value of f beyond today.
    const at = lambda > 0 ? Math.sqrt(-k / (3 * lambda)) : Infinity;
    if (at > 1 && (at === Infinity || f(at) <= 0)) fate = 'crunch';
  }
  return { bang, fate, coasting };
}

/** Growth of ripples in the matter, D(a), which is a itself while matter rules. Any universe with a bang. */
export function growth(u: Universe, as: readonly number[]): { d: number; f: number }[] {
  // y = D/a and its slope in ln a; starts in the matter era or on the growing solution through radiation.
  const x0 = Math.log(1e-3);
  const aeq = u.radiation / Math.max(1e-9, u.matter);
  let d = 1e-3 + (2 / 3) * aeq;
  let v = 1e-3;
  let x = x0;
  const slope = (q: number, D: number, V: number) => {
    const a = Math.exp(q);
    const e = Math.max(1e-9, expansion2(u, a));
    const h = 1e-4;
    const dl = (Math.log(Math.max(1e-9, expansion2(u, a * (1 + h)))) - Math.log(Math.max(1e-9, expansion2(u, a * (1 - h))))) / (4 * h);
    return -(2 + dl) * V + ((1.5 * u.matter) / (a ** 3 * e)) * D;
  };
  return as.map((a) => {
    const goal = Math.log(a);
    const n = Math.max(1, Math.ceil(Math.abs(goal - x) / 0.02));
    const h = (goal - x) / n;
    for (let i = 0; i < n; i++) {
      const k1 = v;
      const l1 = slope(x, d, v);
      const k2 = v + (h / 2) * l1;
      const l2 = slope(x + h / 2, d + (h / 2) * k1, v + (h / 2) * l1);
      const k3 = v + (h / 2) * l2;
      const l3 = slope(x + h / 2, d + (h / 2) * k2, v + (h / 2) * l2);
      const k4 = v + h * l3;
      const l4 = slope(x + h, d + h * k3, v + h * l3);
      d += (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
      v += (h / 6) * (l1 + 2 * l2 + 2 * l3 + l4);
      x += h;
    }
    return { d, f: v / d };
  });
}
