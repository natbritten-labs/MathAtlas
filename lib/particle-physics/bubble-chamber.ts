/**
 * Tracks in a liquid hydrogen bubble chamber.
 * Energies and momenta are in GeV, lengths in cm, times in ns and the field in tesla.
 * The field points along +z, so that seen from +z a positive particle turns clockwise.
 */

import { MASSES } from './constants';
import { getParticle } from './particles';

/** Energy, then momentum along x, y and z */
export type P4 = [number, number, number, number];
export type P3 = [number, number, number];

export const LIGHT_SPEED = 29.9792458; // cm/ns
/** Radius in m = p / (0.2998 B), with p in GeV/c and B in tesla */
const BEND = 0.299792458;

/** The liquid lies within this distance of the axis of the field, and this far to each side of the middle */
export const TANK = { radius: 62, half: 30 };

// ---- who is who

export type Kind =
  | 'gamma' | 'e-' | 'e+' | 'mu-' | 'mu+' | 'nu_e' | 'anti-nu_e' | 'nu_mu' | 'anti-nu_mu'
  | 'pi+' | 'pi-' | 'pi0' | 'K+' | 'K0' | 'p' | 'n' | 'Lambda' | 'Sigma-';

/** What each is made of, by the names in particles.ts. A minus sign marks an antiparticle. */
const MADE_OF: Record<Kind, string[]> = {
  gamma: ['photon'],
  'e-': ['electron'], 'e+': ['-electron'], 'mu-': ['muon'], 'mu+': ['-muon'],
  nu_e: ['electron-neutrino'], 'anti-nu_e': ['-electron-neutrino'], nu_mu: ['muon-neutrino'], 'anti-nu_mu': ['-muon-neutrino'],
  'pi+': ['up', '-down'], 'pi-': ['down', '-up'],
  // A mixture of up with anti-up and down with anti-down. Either way it adds up to nothing.
  pi0: ['up', '-up'],
  'K+': ['up', '-strange'], K0: ['down', '-strange'],
  p: ['up', 'up', 'down'], n: ['up', 'down', 'down'],
  Lambda: ['up', 'down', 'strange'], 'Sigma-': ['down', 'down', 'strange'],
};

/** Masses of the particles built from quarks, GeV (Particle Data Group) */
const BUILT: Partial<Record<Kind, number>> = {
  'pi+': 0.13957039, 'pi-': 0.13957039, pi0: 0.1349768, 'K+': 0.493677, K0: 0.497611,
  p: 0.93827209, n: 0.93956542, Lambda: 1.115683, 'Sigma-': 1.197449,
};

const MUON_LIFE = getParticle('muon')!.lifetime! * 1e9;
/** Mean lifetimes at rest, ns (Particle Data Group). Those not listed last far longer than a crossing. */
export const LIFETIME: Partial<Record<Kind, number>> = {
  'mu-': MUON_LIFE, 'mu+': MUON_LIFE, 'pi+': 26.033, 'pi-': 26.033, 'K+': 12.38, Lambda: 0.2632, 'Sigma-': 0.1479,
};
/** A neutral kaon is an even mixture of one that dies soon and one that lives long */
export const SHORT_KAON = 0.08954;

const sumOf = (kind: Kind, key: 'charge' | 'baryonNumber' | 'leptonNumber' | 'strangeness') =>
  Math.round(MADE_OF[kind].reduce((sum, id) => {
    const anti = id.startsWith('-');
    return sum + getParticle(anti ? id.slice(1) : id)![key] * (anti ? -1 : 1);
  }, 0)) + 0;

export const chargeOf = (kind: Kind) => sumOf(kind, 'charge');
export const baryonNumberOf = (kind: Kind) => sumOf(kind, 'baryonNumber');
export const leptonNumberOf = (kind: Kind) => sumOf(kind, 'leptonNumber');
export const strangenessOf = (kind: Kind) => sumOf(kind, 'strangeness');
export function massOf(kind: Kind): number {
  if (kind === 'e-' || kind === 'e+') return MASSES.electron;
  if (kind === 'mu-' || kind === 'mu+') return MASSES.muon;
  return BUILT[kind] ?? 0;
}

// ---- four-momenta

export const momentum = (p: P4) => Math.hypot(p[1], p[2], p[3]);
export const add = (a: P4, b: P4): P4 => [a[0] + b[0], a[1] + b[1], a[2] + b[2], a[3] + b[3]];
export const less = (a: P4, b: P4): P4 => [a[0] - b[0], a[1] - b[1], a[2] - b[2], a[3] - b[3]];
export const invariantMass = (p: P4) => Math.sqrt(Math.max(0, p[0] ** 2 - p[1] ** 2 - p[2] ** 2 - p[3] ** 2));
export const atRest = (mass: number): P4 => [mass, 0, 0, 0];
/** A particle of this mass and momentum along the unit vector `u` */
export const moving = (mass: number, p: number, u: P3): P4 => [Math.hypot(mass, p), p * u[0], p * u[1], p * u[2]];

/** `p`, measured where `frame` is at rest, as seen where `frame` moves */
export function boost(p: P4, frame: P4): P4 {
  const m = invariantMass(frame);
  const along = p[1] * frame[1] + p[2] * frame[2] + p[3] * frame[3];
  const k = p[0] / m + along / (m * (frame[0] + m));
  return [(p[0] * frame[0] + along) / m, p[1] + k * frame[1], p[2] + k * frame[2], p[3] + k * frame[3]];
}

/** Momentum of each half when a mass `m` at rest splits into masses a and b */
export const splitMomentum = (m: number, a: number, b: number) =>
  Math.sqrt(Math.max(0, (m * m - (a + b) ** 2) * (m * m - (a - b) ** 2))) / (2 * m);

/** `parent` splits in two. The first goes along `u` as seen by the parent. */
export function split(parent: P4, a: number, b: number, u: P3): [P4, P4] {
  const p = splitMomentum(invariantMass(parent), a, b);
  const first = boost(moving(a, p, u), parent);
  return [first, less(parent, first)];
}

// ---- how matter slows them down

/** Liquid hydrogen as it is kept in a chamber, near 27 K */
export const DENSITY = 0.0625; // g/cm³
const PER_GRAM = 0.307075e-3 * 0.99212; // GeV cm²/g, times electrons per nucleon
const EXCITE = 21.8e-9; // GeV, mean excitation energy
export const RADIATION_LENGTH = 63.04; // g/cm²

/** The liquid screens the field of a fast particle (Sternheimer's fit for liquid hydrogen) */
function screening(betaGamma: number): number {
  const x = Math.log10(betaGamma);
  if (x < 0.44) return 0;
  const full = 2 * Math.LN10 * x - 3.0977;
  return x < 1.8856 ? full + 0.1348 * (1.8856 - x) ** 5.6249 : full;
}

/** The most energy a particle can hand to an electron in one blow */
export function hardestBlow(mass: number, p: number): number {
  const e = MASSES.electron;
  const E = Math.hypot(mass, p);
  return (2 * e * p * p) / (mass * mass + e * e + 2 * e * E);
}

/** Energy lost in GeV per g/cm², on average: Bethe's formula, or its form for electrons, which also radiate */
export function energyLoss(kind: Kind, p: number): number {
  const mass = massOf(kind);
  const E = Math.hypot(mass, p);
  const beta2 = (p / E) ** 2;
  const gamma = E / mass;
  const bg2 = (p / mass) ** 2;
  const e = MASSES.electron;
  const delta = screening(p / mass);
  if (mass === e) {
    const hits = (PER_GRAM / (2 * beta2)) * (Math.log((e * bg2 * e * (gamma - 1)) / 2 / EXCITE ** 2)
      + (1 - beta2) - ((2 * gamma - 1) / gamma ** 2) * Math.LN2 + ((gamma - 1) / gamma) ** 2 / 8 - delta);
    return hits + E / RADIATION_LENGTH;
  }
  return (PER_GRAM / beta2) * (Math.log((2 * e * bg2 * hardestBlow(mass, p)) / EXCITE ** 2) / 2 - beta2 - delta / 2);
}

/** Bubbles along a cm of track, compared with a particle at nearly the speed of light */
export const bubbleDensity = (beta: number) => 1 / (beta * beta);

/** Radius in cm of the circle, for the part of the momentum across the field */
export const bendRadius = (across: number, field: number) => (100 * across) / (BEND * field);

// ---- one path through the liquid

/** Below this kinetic energy a particle counts as stopped: what is left takes it less than a millimetre */
const STOPPED = 0.0002;

export interface Leg {
  at: P3;
  p: P4;
  /** Time, ns */
  t: number;
  /** Time by the particle's own clock */
  own: number;
  /** Length of the path so far */
  s: number;
}

/**
 * One step along a helix, losing energy on the way. `way` is −1 to work out where a particle came from.
 * Returns null when it stops within the step.
 */
export function step(kind: Kind, leg: Leg, field: number, longest: number, way: 1 | -1 = 1): Leg | null {
  const mass = massOf(kind);
  const p = momentum(leg.p);
  const across = Math.hypot(leg.p[1], leg.p[2]);
  const ds = Math.min(longest, 0.05 * bendRadius(Math.max(across, 0.1 * p), field || 1e-3));
  const kinetic = leg.p[0] - mass;
  if (kinetic < STOPPED) return null;
  const left = kinetic - way * energyLoss(kind, p) * DENSITY * ds;
  if (left < STOPPED || left < 0.5 * kinetic) {
    // Slow heavy particles stop abruptly, so go on in smaller steps until there is next to nothing left
    return kinetic < 5 * STOPPED || longest < 1e-3 ? null : step(kind, leg, field, ds / 3, way);
  }
  // Half the turn, a straight step, then the other half
  const turn = (-chargeOf(kind) * BEND * field * ds * way) / (100 * p);
  const after = Math.sqrt(left * (left + 2 * mass));
  const [c, s] = [Math.cos(turn / 2), Math.sin(turn / 2)];
  const mx = (leg.p[1] * c - leg.p[2] * s) / p;
  const my = (leg.p[1] * s + leg.p[2] * c) / p;
  const mz = leg.p[3] / p;
  const beta = (p / leg.p[0] + after / (left + mass)) / 2;
  const dt = (way * ds) / (beta * LIGHT_SPEED);
  return {
    at: [leg.at[0] + mx * ds * way, leg.at[1] + my * ds * way, leg.at[2] + mz * ds * way],
    p: [left + mass, after * (mx * c - my * s), after * (mx * s + my * c), after * mz],
    t: leg.t + dt, own: leg.own + dt * (mass / ((leg.p[0] + left + mass) / 2)), s: leg.s + ds,
  };
}

export const inside = (at: P3) => Math.hypot(at[0], at[1]) < TANK.radius && Math.abs(at[2]) < TANK.half;
