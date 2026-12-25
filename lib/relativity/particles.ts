import { decodeInt16 } from './decode';

/** Energy and momentum of particles, in units with c = 1 (GeV throughout for real particles). */
export interface FourMomentum {
  e: number;
  x: number;
  y: number;
  z: number;
}
export const onShell = (m: number, x: number, y = 0, z = 0): FourMomentum => ({ e: Math.sqrt(m * m + x * x + y * y + z * z), x, y, z });
export const add4 = (...ps: readonly FourMomentum[]): FourMomentum => ps.reduce((a, b) => ({ e: a.e + b.e, x: a.x + b.x, y: a.y + b.y, z: a.z + b.z }), { e: 0, x: 0, y: 0, z: 0 });
export function mass(p: FourMomentum): number {
  const q = Math.sqrt(p.x * p.x + p.y * p.y + p.z * p.z);
  return Math.sqrt(Math.max(0, (p.e - q) * (p.e + q)));
}
/** The same four-momentum measured from a frame moving with velocity (bx, by). */
export function boost4(p: FourMomentum, bx: number, by = 0): FourMomentum {
  const b2 = bx * bx + by * by;
  if (b2 === 0) return p;
  const g = 1 / Math.sqrt(1 - b2);
  const bp = bx * p.x + by * p.y;
  const k = ((g - 1) * bp) / b2 - g * p.e;
  return { e: g * (p.e - bp), x: p.x + k * bx, y: p.y + k * by, z: p.z };
}

/** Momentum of each of two particles made back to back from a total energy M at rest; 0 at threshold, NaN below. */
export function breakup(M: number, m1: number, m2: number): number {
  const a = (M * M - (m1 + m2) ** 2) * (M * M - (m1 - m2) ** 2);
  return a < 0 ? NaN : Math.sqrt(a) / (2 * M);
}
/** Two particles in, the same two out, scattered by `angle` in the frame where their momenta cancel (motion in a plane). */
export function elastic(a: FourMomentum, b: FourMomentum, angle: number): [FourMomentum, FourMomentum] {
  const s = add4(a, b);
  const bx = s.x / s.e;
  const by = s.y / s.e;
  const p = boost4(a, bx, by);
  const q = boost4(b, bx, by);
  const c = Math.cos(angle);
  const n = Math.sin(angle);
  const out = { e: p.e, x: c * p.x - n * p.y, y: n * p.x + c * p.y, z: 0 };
  return [boost4(out, -bx, -by), boost4({ e: q.e, x: -out.x, y: -out.y, z: 0 }, -bx, -by)];
}

/** Kinetic energy a beam particle needs, hitting a target at rest, for products of total mass `out`. */
export function thresholdKinetic(beam: number, target: number, out: number): number {
  return Math.max(0, (out * out - (beam + target) ** 2) / (2 * target));
}
/** The energy available to make new particles when a beam of total energy E meets a target with momentum −q. */
export function availableEnergy(beamMass: number, beamEnergy: number, targetMass: number, targetMomentum = 0): number {
  const p = Math.sqrt(Math.max(0, beamEnergy ** 2 - beamMass ** 2));
  return mass(add4(onShell(beamMass, p), onShell(targetMass, -targetMomentum)));
}

/** Rest energies in GeV (Particle Data Group values, rounded). */
export const PARTICLES = {
  photon: { name: 'photon', symbol: 'γ', mass: 0 },
  electron: { name: 'electron', symbol: 'e', mass: 0.000511 },
  muon: { name: 'muon', symbol: 'μ', mass: 0.10566 },
  pion: { name: 'pion', symbol: 'π', mass: 0.13957 },
  proton: { name: 'proton', symbol: 'p', mass: 0.93827 },
  z: { name: 'Z boson', symbol: 'Z', mass: 91.19 },
  higgs: { name: 'Higgs boson', symbol: 'H', mass: 125.2 },
  top: { name: 'top quark', symbol: 't', mass: 172.6 },
} as const;

/** Unpack the CMS muon pairs. */
export function unpackPairs(base64: string, unit: number, count: number): [FourMomentum, FourMomentum][] {
  const v = decodeInt16(base64);
  const m = PARTICLES.muon.mass;
  return Array.from({ length: count }, (_, i) => {
    const k = 6 * i;
    return [onShell(m, v[k] * unit, v[k + 1] * unit, v[k + 2] * unit), onShell(m, v[k + 3] * unit, v[k + 4] * unit, v[k + 5] * unit)];
  });
}

/**
 * What flies out of a collision with this much energy at its centre: every product with the same momentum there,
 * evenly spread over a circle (so that nothing is left over), seen by someone for whom the centre moves at `drift` c
 * along x. Velocities in units of c. Without energy to spare all of them move together.
 */
export function burst(available: number, masses: readonly number[], drift: number, turn = 0.5): { x: number; y: number }[] {
  const energy = (p: number) => masses.reduce((sum, m) => sum + Math.hypot(m, p), 0);
  let [lo, hi] = [0, available];
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (energy(mid) < available) lo = mid;
    else hi = mid;
  }
  return masses.map((m, i) => {
    const a = turn + (2 * Math.PI * i) / masses.length;
    const v = lo / Math.hypot(m, lo);
    const along = 1 + drift * v * Math.cos(a);
    return { x: (v * Math.cos(a) + drift) / along, y: (v * Math.sin(a) * Math.sqrt(1 - drift * drift)) / along };
  });
}
