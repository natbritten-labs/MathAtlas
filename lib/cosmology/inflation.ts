/**
 * Inflation with one field rolling down a hill. Units: the reduced Planck mass is 1. Time is counted
 * in e-folds N, the logarithm of how much space has grown.
 */
export type Hill = 'square' | 'quartic' | 'linear' | 'plateau' | 'cosine' | 'custom';
export interface Potential {
  v: (x: number) => number;
  /** Slope V′. */
  d: (x: number) => number;
  /** V″. */
  dd: (x: number) => number;
  /** Range worth drawing, and a good start. */
  range: readonly [number, number];
  start: number;
}
const numeric = (v: (x: number) => number, range: readonly [number, number], start: number): Potential => {
  const h = 1e-3;
  return { v, d: (x) => (v(x + h) - v(x - h)) / (2 * h), dd: (x) => (v(x + h) - 2 * v(x) + v(x - h)) / (h * h), range, start };
};
export function hill(kind: Hill, power = 2): Potential {
  if (kind === 'square') return { v: (x) => (x * x) / 2, d: (x) => x, dd: () => 1, range: [-4, 18], start: 16 };
  if (kind === 'quartic') return { v: (x) => x ** 4 / 4, d: (x) => x ** 3, dd: (x) => 3 * x * x, range: [-6, 26], start: 23 };
  if (kind === 'linear') return numeric((x) => Math.sqrt(1 + x * x) - 1, [-3, 13], 11.6);
  if (kind === 'plateau') {
    const c = Math.sqrt(2 / 3);
    return { v: (x) => (1 - Math.exp(-c * x)) ** 2, d: (x) => 2 * c * Math.exp(-c * x) * (1 - Math.exp(-c * x)), dd: (x) => 2 * c * c * Math.exp(-c * x) * (2 * Math.exp(-c * x) - 1), range: [-1, 7], start: 5.7 };
  }
  if (kind === 'cosine') {
    const f = 7;
    return { v: (x) => 1 - Math.cos(x / f), d: (x) => Math.sin(x / f) / f, dd: (x) => Math.cos(x / f) / (f * f), range: [-5, 22], start: 15 };
  }
  return numeric((x) => Math.abs(x) ** power / power, [-4, 6 + 6 * Math.sqrt(power)], 4 + 7.6 * Math.sqrt(power));
}
export interface Roll {
  /** Field, its speed per e-fold and slowness ε = −H′/H at even steps of N. */
  n: number[];
  x: number[];
  epsilon: number[];
  /** e-folds before inflation ended, or NaN if it never began. */
  total: number;
  /** False if the run was stopped before inflation ended. */
  ended: boolean;
}
/** Let the field go from rest at x0 and follow it until it has settled. */
export function roll(p: Potential, x0: number, most = 400): Roll {
  const step = 0.01;
  let x = x0;
  let y = 0; // dx/dN
  const out: Roll = { n: [], x: [], epsilon: [], total: NaN, ended: false };
  // x″ = −(3 − y²/2)(y + V′/V), exact for a field in a flat expanding universe.
  const f = (q: number, w: number) => -(3 - (w * w) / 2) * (w + p.d(q) / Math.max(1e-12, p.v(q)));
  let after = 0;
  for (let i = 0; i <= most / step; i++) {
    const e = (y * y) / 2;
    if (i % 10 === 0 || e >= 1) {
      out.n.push(i * step);
      out.x.push(x);
      out.epsilon.push(e);
    }
    if (!out.ended && e >= 1) {
      out.ended = true;
      out.total = i * step;
    }
    if (out.ended && ++after > 1) break;
    const h = step;
    const k1 = y;
    const l1 = f(x, y);
    const k2 = y + (h / 2) * l1;
    const l2 = f(x + (h / 2) * k1, k2);
    const k3 = y + (h / 2) * l2;
    const l3 = f(x + (h / 2) * k2, k3);
    const k4 = y + h * l3;
    const l4 = f(x + h * k3, k4);
    x += (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
    y += (h / 6) * (l1 + 2 * l2 + 2 * l3 + l4);
    y = Math.max(-2.449, Math.min(2.449, y));
  }
  if (!out.ended) out.total = out.n[out.n.length - 1];
  return out;
}
/** Tilt n_s and strength of gravitational waves r, `before` e-folds before the end (slow-roll, first order). Null if there was not that much. */
export function predictions(p: Potential, r: Roll, before: number): { tilt: number; waves: number; x: number } | null {
  if (!r.ended || r.total < before) return null;
  const goal = r.total - before;
  let i = 0;
  while (i < r.n.length - 2 && r.n[i + 1] < goal) i++;
  const u = (goal - r.n[i]) / (r.n[i + 1] - r.n[i]);
  const x = r.x[i] + u * (r.x[i + 1] - r.x[i]);
  const v = p.v(x);
  const eps = (p.d(x) / v) ** 2 / 2;
  const eta = p.dd(x) / v;
  return { tilt: 1 - 6 * eps + 2 * eta, waves: 16 * eps, x };
}
/**
 * What the sky allows: tilt n_s = 0.9682 ± 0.0032 and r < 0.034 (95%), from Planck, SPT, ACT and
 * BICEP/Keck together, L. Balkenhol et al., arXiv:2512.10613 (December 2025). With DESI's galaxies the
 * same paper finds 0.9728 ± 0.0029. A December 2026 preprint, arXiv:2612.16093, has r < 0.033.
 */
export const LIMITS_2025 = { tilt: 0.9682, error: 0.0032, waves: 0.034, withGalaxies: { tilt: 0.9728, error: 0.0029 } } as const;
/** e-folds needed to stretch one connected patch over the sky we see, if inflation ended at this energy (GeV). */
export function foldsNeeded(energy: number): number {
  // Hubble radius then, stretched to today, against today's: ln(a H) today minus at the end, with
  // instant reheating and entropy kept (g* = 106.75 falling to 3.91).
  const planck = 2.435e18;
  const H = (energy * energy) / (Math.sqrt(3) * planck);
  const T = energy / ((Math.PI ** 2 / 30) * 106.75) ** 0.25;
  const a = Math.cbrt(3.909 / 106.75) * (2.3486e-13 / T);
  const h0 = 1.4368e-42; // 67.36 km/s/Mpc in GeV
  return Math.log((a * H) / h0);
}
