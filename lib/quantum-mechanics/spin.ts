/**
 * Spin one half: the state is two complex amplitudes, for up and down along z. A magnet turned by
 * θ in the plane across the beam measures the spin along that direction.
 */
import { BOHR_MAGNETON, BOLTZMANN, DALTON, ELECTRON_REST, HBAR, LIGHT, NEUTRON_DALTON, PLANCK } from './units';

export interface Spinor {
  /** Amplitude of up: re, im; then of down. */
  a: [number, number];
  b: [number, number];
}

/** Spin pointing along the direction (θ, φ). */
export function pointing(theta: number, phi = 0): Spinor {
  const c = Math.cos(theta / 2);
  const s = Math.sin(theta / 2);
  return { a: [c, 0], b: [s * Math.cos(phi), s * Math.sin(phi)] };
}

/** |⟨u|v⟩|². */
export function overlap(u: Spinor, v: Spinor): number {
  const re = u.a[0] * v.a[0] + u.a[1] * v.a[1] + u.b[0] * v.b[0] + u.b[1] * v.b[1];
  const im = u.a[0] * v.a[1] - u.a[1] * v.a[0] + u.b[0] * v.b[1] - u.b[1] * v.b[0];
  return re * re + im * im;
}

/** Turn a spin by an angle about z: up gains the phase −angle/2 and down +angle/2. */
export function turnAboutZ({ a, b }: Spinor, angle: number): Spinor {
  const c = Math.cos(angle / 2);
  const s = Math.sin(angle / 2);
  return { a: [a[0] * c + a[1] * s, a[1] * c - a[0] * s], b: [b[0] * c - b[1] * s, b[1] * c + b[0] * s] };
}

/** The point on the sphere the spin points to: (x, y, z) expectation values in units of ħ/2. */
export function direction({ a, b }: Spinor): [number, number, number] {
  return [2 * (a[0] * b[0] + a[1] * b[1]), 2 * (a[0] * b[1] - a[1] * b[0]), a[0] ** 2 + a[1] ** 2 - b[0] ** 2 - b[1] ** 2];
}

export interface Magnet {
  /** Tilt of the magnet from the first one's axis, radians. */
  angle: number;
  /** Which beam goes on; the other is stopped. */
  keep: 'up' | 'down';
}

export interface Stage {
  /** Fraction of all the atoms from the oven that come out in each beam of this magnet. */
  up: number;
  down: number;
}

/** Fractions after each magnet, for unpolarised atoms fed into the first. */
export function chain(magnets: readonly Magnet[]): Stage[] {
  const out: Stage[] = [];
  let arriving = 1;
  let state: Spinor | null = null;
  for (const { angle, keep } of magnets) {
    const p = state ? overlap(pointing(angle), state) : 0.5;
    const stage = { up: arriving * p, down: arriving * (1 - p) };
    out.push(stage);
    arriving = stage[keep];
    state = pointing(keep === 'up' ? angle : angle + Math.PI);
  }
  return out;
}

/** The first Stern–Gerlach apparatus, 1922, with silver atoms. */
export const SILVER_1922 = {
  /** Silver's mass, daltons. */
  mass: 107.8682,
  /** Length of the magnet, cm. */
  length: 3.5,
  /** Oven temperature, kelvin (about 1,000 °C). */
  oven: 1323,
};

/**
 * Sideways shift (mm) of an atom that leaves the magnet, for a magnetic moment of `moments` Bohr
 * magnetons along the field: ½(μ G/M)(L/v)². G in T/cm, L in cm, speed in m/s.
 */
export function deflection(moments: number, gradient: number, length: number, speed: number, dalton: number): number {
  const force = moments * BOHR_MAGNETON * gradient * 100; // eV/m
  const massEv = (dalton * DALTON * ELECTRON_REST) / (LIGHT * 1e6) ** 2; // eV·s²/m²
  const t = length / 100 / speed;
  return 0.5 * (force / massEv) * t * t * 1000;
}

/** Most probable speed in a beam from an oven, √(3kT/M), in m/s. */
export function beamSpeed(kelvin: number, dalton: number): number {
  return Math.sqrt((3 * BOLTZMANN * kelvin) / (dalton * DALTON * ELECTRON_REST)) * LIGHT * 1e6;
}

/** A speed drawn from an oven beam, whose distribution is v³ exp(−Mv²/2kT). */
export function drawSpeed(kelvin: number, dalton: number, rand: () => number): number {
  // v² is a sum of two exponentials of mean 2kT/M.
  const e = -Math.log(1 - rand()) - Math.log(1 - rand());
  return Math.sqrt((e * 2 * BOLTZMANN * kelvin) / (dalton * DALTON * ELECTRON_REST)) * LIGHT * 1e6;
}

/**
 * Two waves meet after one of them has had its spin turned by α: the share of neutrons that leave
 * the way an unturned pair would, |½(1 + turned)|² averaged over the spin, which is ½(1 + cos(α/2)).
 */
export function sameDirectionShare(alpha: number): number {
  const s = pointing(Math.PI / 2);
  const t = turnAboutZ(s, alpha);
  return ((s.a[0] + t.a[0]) ** 2 + (s.a[1] + t.a[1]) ** 2 + (s.b[0] + t.b[0]) ** 2 + (s.b[1] + t.b[1]) ** 2) / 4;
}

/** The neutron's magnetic moment, nuclear magnetons (CODATA 2022, magnitude), and one such magneton in eV/T. */
export const NEUTRON_MOMENT = 1.91304276;
const NUCLEAR_MAGNETON = 3.15245125417e-8;

/** Field times length (T·m) that turns the spin of a neutron of this wavelength (nm) by an angle: α = 2μBL/ħv. */
export function fieldForTurn(alpha: number, wavelength: number): number {
  const massEv = (NEUTRON_DALTON * DALTON * ELECTRON_REST) / (LIGHT * 1e6) ** 2; // eV·s²/m²
  const speed = (PLANCK * 1e-15) / (wavelength * 1e-9) / massEv; // m/s
  return (alpha * HBAR * 1e-15 * speed) / (2 * NEUTRON_MOMENT * NUCLEAR_MAGNETON);
}
