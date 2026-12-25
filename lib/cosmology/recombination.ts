/**
 * The thermal history of the young universe: how many electrons were free, and how far light got.
 *
 * Hydrogen follows Peebles's three-level atom (ApJ 153, 1, 1968) with the case-B rate of Péquignot
 * et al. and RECFAST's fudge factor 1.14; helium is taken in Saha equilibrium. Neutrinos are
 * massless. All lengths and conformal times are in megaparsecs, with c = 1.
 */
export interface Recipe {
  /** Hubble constant in units of 100 km/s/Mpc. */
  h: number;
  /** Physical densities Ωh² of ordinary matter and of cold dark matter. */
  baryons: number;
  dark: number;
  /** Curvature of space today, Ω_k (positive is open). Dark energy makes up the rest. */
  curvature: number;
  /** Effective number of kinds of neutrino. */
  neutrinos: number;
  /** Temperature of the microwave background today, kelvin. */
  temperature: number;
  helium: number;
  /** Tilt and strength of the first ripples (at 0.05 per Mpc), and optical depth since the first stars. */
  tilt: number;
  strength: number;
  tau: number;
}
/** Planck 2018 (TT, TE, EE + lowE + lensing, arXiv:1807.06209, Table 2), with massless neutrinos. */
export const PLANCK: Recipe = { h: 0.6736, baryons: 0.02237, dark: 0.12, curvature: 0, neutrinos: 3.046, temperature: 2.7255, helium: 0.2454, tilt: 0.9649, strength: 2.1e-9, tau: 0.0544 };

const MPC = 3.0856776e22;
const C = 299792458;
const SIGMA_T = 6.6524587e-29;
const M_H = 1.673534e-27;
/** Critical density today for h = 1, kg/m³. */
const RHO_CRIT = 1.87834e-26;
/** k_B in eV/K. */
const KB = 8.617333e-5;
/** (2π m_e k_B / h²)^{3/2}, per m³ per K^{3/2}. */
const PHASE = 2.4146831e21;

export interface Background {
  recipe: Recipe;
  /** Densities today over the critical density. */
  photons: number;
  neutrinos: number;
  baryons: number;
  dark: number;
  lambda: number;
  h0: number;
  /** a²·H, i.e. da/dη, per Mpc, at scale factor a. */
  adot: (a: number) => number;
}
export function background(r: Recipe): Background {
  const h2 = r.h * r.h;
  const photons = (2.4728e-5 * (r.temperature / 2.7255) ** 4) / h2;
  const neutrinos = 0.22711 * r.neutrinos * photons;
  const baryons = r.baryons / h2;
  const dark = r.dark / h2;
  const lambda = 1 - r.curvature - photons - neutrinos - baryons - dark;
  const h0 = r.h / 2997.92458;
  const m = baryons + dark;
  const rad = photons + neutrinos;
  return { recipe: r, photons, neutrinos, baryons, dark, lambda, h0, adot: (a) => h0 * Math.sqrt(Math.max(1e-30, rad + m * a + r.curvature * a * a + lambda * a ** 4)) };
}

/** Everything that depends on time only, tabulated evenly in ln a. */
export interface Thermal {
  bg: Background;
  n: number;
  x0: number;
  dx: number;
  eta: Float64Array;
  /** Free electrons per hydrogen nucleus. */
  free: Float64Array;
  /** Scatterings per Mpc of conformal time, κ′. */
  rate: Float64Array;
  /** Optical depth from here to today. */
  depth: Float64Array;
  /** Photon–baryon sound horizon, Mpc. */
  sound: Float64Array;
  /** Conformal time today. */
  now: number;
  /** Where the visibility peaks, and where baryons stop feeling the light's drag (unit drag depth). */
  last: { z: number; eta: number; sound: number };
  drag: { z: number; eta: number; sound: number };
}
/** Ionisation in equilibrium: free electrons per hydrogen nucleus, hydrogen and helium together. */
export function saha(T: number, nH: number, heliumPerH: number): number {
  const q = PHASE * T ** 1.5;
  const f = (ev: number, g: number) => g * q * Math.exp(-ev / (KB * T));
  const s1 = f(13.605693, 1) / nH;
  const s2 = f(24.587387, 4) / nH;
  const s3 = f(54.417763, 1) / nH;
  let xe = 1 + 2 * heliumPerH;
  for (let i = 0; i < 100; i++) {
    const h = s1 / (xe + s1);
    const den = 1 + s2 / xe + (s2 * s3) / (xe * xe);
    const he = (s2 / xe + (2 * s2 * s3) / (xe * xe)) / den;
    const next = h + heliumPerH * he;
    if (Math.abs(next - xe) < 1e-10) return next;
    xe = 0.5 * (xe + next) + 1e-30;
  }
  return xe;
}

/** One small step of Peebles's equation over dt seconds, implicit so that it cannot overshoot. */
function peebles(x: number, T: number, nH: number, hubble: number, dt: number): number {
  const t4 = T / 1e4;
  const alpha = (1.14 * 4.309e-19 * t4 ** -0.6166) / (1 + 0.6703 * t4 ** 0.53);
  const beta = alpha * PHASE * T ** 1.5 * Math.exp(-3.4014 / (KB * T));
  const lift = Math.exp(-10.198814 / (KB * T));
  let y = x;
  for (let i = 0; i < 3; i++) {
    const n1 = Math.max(1e-12, 1 - y) * nH;
    const K = 1.215668e-7 ** 3 / (8 * Math.PI * hubble);
    const inhibit = (1 + K * 8.2245809 * n1) / (1 + K * (8.2245809 + beta) * n1);
    const A = inhibit * alpha * nH * dt;
    const B = inhibit * beta * lift * dt;
    // y = x − A y² + B (1 − y)
    const b = 1 + B;
    y = (2 * (x + B)) / (b + Math.sqrt(b * b + 4 * A * (x + B)));
  }
  return y;
}

export function thermal(r: Recipe): Thermal {
  const bg = background(r);
  const x0 = Math.log(1e-8);
  const n = 6001;
  const dx = -x0 / (n - 1);
  const eta = new Float64Array(n);
  const free = new Float64Array(n);
  const rate = new Float64Array(n);
  const depth = new Float64Array(n);
  const sound = new Float64Array(n);
  const nH0 = ((1 - r.helium) * r.baryons * RHO_CRIT) / M_H;
  const heliumPerH = r.helium / (3.9715 * (1 - r.helium));
  const a0 = Math.exp(x0);
  eta[0] = a0 / bg.adot(a0);
  const load = (0.75 * bg.baryons) / bg.photons;
  const cs = (a: number) => 1 / Math.sqrt(3 * (1 + load * a));
  sound[0] = eta[0] / Math.sqrt(3);
  let x = 1;
  let kinetic = false;
  for (let i = 0; i < n; i++) {
    const a = Math.exp(x0 + i * dx);
    if (i > 0) {
      const p = Math.exp(x0 + (i - 1) * dx);
      const m = Math.exp(x0 + (i - 0.5) * dx);
      const f = (q: number) => q / bg.adot(q);
      eta[i] = eta[i - 1] + (dx / 6) * (f(p) + 4 * f(m) + f(a));
      sound[i] = sound[i - 1] + (dx / 6) * (f(p) * cs(p) + 4 * f(m) * cs(m) + f(a) * cs(a));
    }
    // The gas keeps the light's temperature until a redshift of about 150, then cools as 1/a².
    const T = a < 1 / 151 ? r.temperature / a : (r.temperature * (1 / 151)) / (a * a);
    if (!kinetic) {
      const s = saha(T, nH0 / a ** 3, heliumPerH);
      free[i] = s;
      if (s < 0.99 && a > 1e-4) {
        kinetic = true;
        x = s;
      }
    } else {
      const sub = 4;
      for (let k = 1; k <= sub; k++) {
        const ak = a * Math.exp((k / sub - 1) * dx);
        const Tk = ak < 1 / 151 ? r.temperature / ak : (r.temperature * (1 / 151)) / (ak * ak);
        const hk = (bg.adot(ak) / (ak * ak)) * (C / MPC);
        x = peebles(x, Tk, nH0 / ak ** 3, hk, dx / sub / hk);
      }
      free[i] = x;
    }
  }
  const scatter = (xe: number, a: number) => (xe * nH0 * SIGMA_T * MPC) / (a * a);
  // The first stars: a smooth step to full ionisation, placed so that it gives the wanted depth.
  const step = (a: number, z: number) => {
    const y = a ** -1.5;
    return ((1 + heliumPerH) / 2) * (1 + Math.tanh(((1 + z) ** 1.5 - y) / (1.5 * Math.sqrt(1 + z) * 0.5)));
  };
  const total = (z: number) => {
    let s = 0;
    for (let i = n - 1; i > 0; i--) {
      const a = Math.exp(x0 + i * dx);
      if (a < 1 / 60) break;
      s += scatter(step(a, z), a) * (eta[i] - eta[i - 1]);
    }
    return s;
  };
  let lo = 0;
  let hi = 45;
  for (let i = 0; i < 30; i++) {
    const m = (lo + hi) / 2;
    if (total(m) < r.tau) lo = m;
    else hi = m;
  }
  for (let i = 0; i < n; i++) {
    const a = Math.exp(x0 + i * dx);
    if (r.tau > 0 && a > 1 / 60) free[i] = Math.max(free[i], step(a, lo));
    rate[i] = scatter(free[i], a);
  }
  const drag = new Float64Array(n);
  for (let i = n - 2; i >= 0; i--) {
    const d = eta[i + 1] - eta[i];
    depth[i] = depth[i + 1] + (d * (rate[i] + rate[i + 1])) / 2;
    const w = (j: number) => rate[j] / (load * Math.exp(x0 + j * dx));
    drag[i] = drag[i + 1] + (d * (w(i) + w(i + 1))) / 2;
  }
  // The drag depth is defined without the late, reionised electrons.
  const late = Math.round((Math.log(1 / 61) - x0) / dx);
  let peak = 0;
  let best = 0;
  for (let i = 0; i < late; i++) {
    const g = rate[i] * Math.exp(-depth[i]);
    if (g > best) {
      best = g;
      peak = i;
    }
  }
  let d = late;
  while (d > 0 && drag[d] - drag[late] < 1) d--;
  const at = (i: number) => ({ z: Math.exp(-(x0 + i * dx)) - 1, eta: eta[i], sound: sound[i] });
  return { bg, n, x0, dx, eta, free, rate, depth, sound, now: eta[n - 1], last: at(peak), drag: at(d) };
}
/** Index into the tables (fractional) for a conformal time. */
export function indexAt(t: Thermal, eta: number): number {
  if (eta <= t.eta[0]) return 0;
  if (eta >= t.now) return t.n - 1;
  let lo = 0;
  let hi = t.n - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (t.eta[m] > eta) hi = m;
    else lo = m;
  }
  return lo + (eta - t.eta[lo]) / (t.eta[hi] - t.eta[lo]);
}
