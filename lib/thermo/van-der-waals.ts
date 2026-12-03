/**
 * Two phases in balance: the van der Waals fluid in reduced units (pressure,
 * volume and temperature in units of their critical values), and the measured
 * phase boundaries of water and carbon dioxide in SI.
 *
 * Energies of the van der Waals fluid are in units of p_c v_c per mole, in
 * which the gas constant times T_c is 8/3.
 */

import { findRoot } from '@/lib/mechanics/numerics';
import { ATM, ZERO_C } from './constants';

/* -------------------------------------------------------- The van der Waals fluid */

/** RT_c in units of p_c v_c. */
const RT_C = 8 / 3;

/** Pressure on an isotherm; v > 1/3. */
export function vdwPressure(v: number, t: number): number {
  return (8 * t) / (3 * v - 1) - 3 / (v * v);
}

/** Slope of the isotherm, ∂p/∂v. Where it is positive the fluid cannot exist. */
export function vdwSlope(v: number, t: number): number {
  return (-24 * t) / (3 * v - 1) ** 2 + 6 / v ** 3;
}

/** The temperature whose isotherm is level at v: the spinodal. */
export function spinodalTemperature(v: number): number {
  return (3 * v - 1) ** 2 / (4 * v ** 3);
}

/** The two volumes at which an isotherm is level, or null at and above the critical temperature. */
export function spinodal(t: number): { liquid: number; gas: number } | null {
  if (t >= 1) return null;
  const f = (v: number) => spinodalTemperature(v) - t;
  let far = 2;
  while (f(far) > 0) far *= 2;
  return { liquid: findRoot(f, 1 / 3, 1, 1e-13), gas: findRoot(f, 1, far, 1e-12) };
}

/** Area under an isotherm between two volumes, exactly. */
export function areaUnder(v1: number, v2: number, t: number): number {
  return RT_C * t * Math.log((3 * v2 - 1) / (3 * v1 - 1)) + 3 / v2 - 3 / v1;
}

/** Every volume at which an isotherm has the given pressure, smallest first. */
export function volumesAt(p: number, t: number): number[] {
  // 3p v³ − (p + 8t) v² + 9v − 3 = 0, searched between the turning points, where p(v) is monotone.
  const f = (v: number) => vdwPressure(v, t) - p;
  const s = spinodal(t);
  const out: number[] = [];
  const near = 1 / 3 + 1e-9;
  const push = (a: number, b: number) => {
    const fa = f(a);
    const fb = f(b);
    if (fa === 0) out.push(a);
    else if (fa * fb < 0) out.push(findRoot(f, a, b, 1e-13 * b));
  };
  // Beyond this volume the pressure has certainly fallen below p.
  const far = p > 0 ? Math.max(10, (16 * t) / p) : 1e7;
  if (!s) {
    push(near, far);
    return out;
  }
  push(near, s.liquid);
  push(s.liquid, s.gas);
  push(s.gas, Math.max(far, 2 * s.gas));
  return out;
}

export interface Coexistence {
  t: number;
  p: number;
  liquid: number;
  gas: number;
}

/**
 * The areas cut off between an isotherm and the level line at p: below the
 * line on the liquid side, and above it on the gas side. Null where the line
 * does not cut the loop three times.
 */
export function loopAreas(p: number, t: number): { liquid: number; middle: number; gas: number; below: number; above: number } | null {
  const v = volumesAt(p, t);
  if (v.length < 3) return null;
  const [liquid, middle, gas] = v;
  return {
    liquid,
    middle,
    gas,
    below: p * (middle - liquid) - areaUnder(liquid, middle, t),
    above: areaUnder(middle, gas, t) - p * (gas - middle),
  };
}

/** Pressures between which the level line cuts the loop three times. */
export function loopRange(t: number): [number, number] | null {
  const s = spinodal(t);
  if (!s) return null;
  return [Math.max(0, vdwPressure(s.liquid, t)), vdwPressure(s.gas, t)];
}

/**
 * Liquid and gas in balance at reduced temperature t < 1: Maxwell's equal areas,
 * from the exact solution in terms of half the entropy difference y (J. Lekner, 1982).
 */
export function coexistence(t: number): Coexistence | null {
  if (!(t > 0.05) || t >= 1) return null;
  const at = (y: number) => {
    // (y cosh y − sinh y)/(sinh y cosh y − y), by series where it loses figures.
    const f =
      y < 0.05
        ? (1 + (y * y) / 10 + y ** 4 / 280) / (2 * (1 + (y * y) / 5 + (2 * y ** 4) / 105))
        : (y * Math.cosh(y) - Math.sinh(y)) / (Math.sinh(y) * Math.cosh(y) - y);
    const g = 1 + 2 * f * Math.cosh(y) + f * f;
    return { f, g, t: (27 / 4) * f * ((f + Math.cosh(y)) / g ** 2) };
  };
  const y = findRoot((v) => at(v).t - t, 1e-6, 60, 1e-13, 300);
  const { f, g } = at(y);
  // Densities times b are f e^{±y}/(1 + f e^{±y}); the critical volume is 3b.
  return {
    t,
    p: (27 * f * f * (1 - f * f)) / g ** 2,
    liquid: (1 + f * Math.exp(y)) / (3 * f * Math.exp(y)),
    gas: (1 + f * Math.exp(-y)) / (3 * f * Math.exp(-y)),
  };
}

/** Gibbs free energy along an isotherm, up to a function of temperature alone. */
export function vdwGibbs(v: number, t: number): number {
  return -RT_C * t * Math.log(3 * v - 1) - 3 / v + vdwPressure(v, t) * v;
}

/** Enthalpy of a monatomic van der Waals fluid: 3/2 RT − a/v + pv. */
export function vdwEnthalpy(v: number, t: number): number {
  return 1.5 * RT_C * t - 3 / v + vdwPressure(v, t) * v;
}

/** Heat taken in when liquid turns into gas at temperature t. */
export function vdwLatentHeat(t: number): number {
  const c = coexistence(t);
  return c ? vdwEnthalpy(c.gas, t) - vdwEnthalpy(c.liquid, t) : 0;
}

/** The volume of the phase with the lowest free energy at (p, t), p > 0. */
export function stableVolume(p: number, t: number): number {
  const v = volumesAt(p, t);
  if (v.length === 1) return v[0];
  const first = v[0];
  const last = v[v.length - 1];
  return vdwGibbs(first, t) <= vdwGibbs(last, t) ? first : last;
}

/** Fraction of the substance that is gas when a mixture has volume v: the lever rule. */
export function gasFraction(v: number, c: Coexistence): number {
  return Math.min(1, Math.max(0, (v - c.liquid) / (c.gas - c.liquid)));
}

/* ------------------------------------------------------------- Real substances */

export type SubstanceId = 'water' | 'co2';
export type PhaseName = 'solid' | 'liquid' | 'gas' | 'supercritical';

export interface Substance {
  id: SubstanceId;
  name: string;
  triple: { T: number; p: number };
  critical: { T: number; p: number };
  /** Lowest temperature and highest pressure the fits are drawn to. */
  coldest: number;
  /** Boiling line, triple to critical point. */
  vapour: (T: number) => number;
  /** Line between solid and gas, below the triple point. */
  sublimation: (T: number) => number;
  /** Melting line: pressure at temperature T, over the given range of T. */
  melting: (T: number) => number;
  meltingRange: [number, number];
}

const powers = (a: number[], b: number[], x: number) => a.reduce((s, c, i) => s + c * x ** b[i], 0);

/** Water: the IAPWS 1992 equation for the boiling line, and the IAPWS 2011 ones for ice I. */
export const WATER: Substance = {
  id: 'water',
  name: 'Water',
  triple: { T: 273.16, p: 611.657 },
  critical: { T: 647.096, p: 22.064e6 },
  coldest: 180,
  vapour: (T) => {
    const x = Math.max(0, 1 - T / 647.096);
    const sum = powers([-7.85951783, 1.84408259, -11.7866497, 22.6807411, -15.9618719, 1.80122502], [1, 1.5, 3, 3.5, 4, 7.5], x);
    return 22.064e6 * Math.exp((647.096 / T) * sum);
  },
  sublimation: (T) => {
    const x = T / 273.16;
    return 611.657 * Math.exp(powers([-21.2144006, 27.3203819, -6.1059813], [0.00333333333, 1.20666667, 1.70333333], x) / x);
  },
  melting: (T) => {
    const x = T / 273.16;
    return 611.657 * (1 + 1195393.37 * (1 - x ** 3) + 80818.3159 * (1 - x ** 25.75) + 3338.2686 * (1 - x ** 103.75));
  },
  meltingRange: [251.165, 273.16],
};

/** Carbon dioxide: Span and Wagner's 1996 auxiliary equations. */
export const CARBON_DIOXIDE: Substance = {
  id: 'co2',
  name: 'Carbon dioxide',
  triple: { T: 216.592, p: 517_950 },
  critical: { T: 304.1282, p: 7.3773e6 },
  coldest: 150,
  vapour: (T) => {
    const x = Math.max(0, 1 - T / 304.1282);
    return 7.3773e6 * Math.exp((304.1282 / T) * powers([-7.0602087, 1.9391218, -1.6463597, -3.2995634], [1, 1.5, 2, 4], x));
  },
  sublimation: (T) => {
    const x = Math.max(0, 1 - T / 216.592);
    return 517_950 * Math.exp((216.592 / T) * powers([-14.740846, 2.4327015, -5.3061778], [1, 1.9, 2.9], x));
  },
  melting: (T) => {
    const x = T / 216.592 - 1;
    return 517_950 * (1 + 1955.539 * x + 2055.4593 * x * x);
  },
  meltingRange: [216.592, 270],
};

/** Boiling temperature at a pressure between the triple and critical ones; null outside. */
export function boilingPoint(s: Substance, p: number): number | null {
  if (p < s.triple.p || p > s.critical.p) return null;
  return findRoot((T) => Math.log(s.vapour(T) / p), s.triple.T - 1e-3, s.critical.T, 1e-9);
}

/** Melting temperature at a pressure above the triple one, as far as the fit goes; null beyond it. */
export function meltingPoint(s: Substance, p: number): number | null {
  const [lo, hi] = s.meltingRange;
  if (p < s.triple.p) return null;
  const f = (T: number) => s.melting(T) - p;
  if (f(lo) * f(hi) > 0) return null;
  return findRoot(f, lo, hi, 1e-10);
}

/** Temperature at which the solid turns straight into gas, below the triple pressure; null outside the drawn range. */
export function sublimationPoint(s: Substance, p: number): number | null {
  if (p > s.triple.p || p < s.sublimation(s.coldest)) return null;
  return findRoot((T) => Math.log(s.sublimation(T) / p), s.coldest, s.triple.T, 1e-9);
}

/**
 * The phase at (T, p), or null above the pressures the melting fit reaches,
 * where other kinds of ice begin.
 */
export function phaseAt(s: Substance, T: number, p: number): PhaseName | null {
  if (T < s.triple.T) {
    if (p < s.sublimation(Math.max(s.coldest, T))) return 'gas';
    if (s.id === 'water') {
      // The melting line leans back: ice can be melted by squeezing it.
      const [lo] = s.meltingRange;
      if (T >= lo) return p < s.melting(T) ? 'solid' : p <= s.melting(lo) ? 'liquid' : null;
      return p <= s.melting(lo) ? 'solid' : null;
    }
    return 'solid';
  }
  if (s.id === 'water') {
    if (p > s.melting(s.meltingRange[0])) return T > s.critical.T ? 'supercritical' : T < 355 ? null : 'liquid';
  } else if (T <= s.meltingRange[1] ? p > s.melting(T) : p > s.melting(s.meltingRange[1])) {
    return T <= s.meltingRange[1] ? 'solid' : null;
  }
  if (T > s.critical.T) return p > s.critical.p ? 'supercritical' : 'gas';
  return p > s.vapour(T) ? 'liquid' : 'gas';
}

/* --------------------------------------------------------------- Melting by squeezing */

const G = 9.80665;

/**
 * Slope of water's melting line at 0 °C from Clausius and Clapeyron, in K/Pa:
 * T ΔV/L with L = 333.55 kJ/kg, ice at 916.7 kg/m³ and water at 999.8.
 */
export const ICE_SLOPE = (ZERO_C * (1 / 999.8 - 1 / 916.7)) / 333_550;

/** A skater's pressure (above the air's) on a given area of ice, and what it does to the melting point. */
export function underTheBlade(massKg: number, areaMm2: number): { pressure: number; shift: number | null } {
  const pressure = (massKg * G) / (areaMm2 * 1e-6);
  const melts = meltingPoint(WATER, ATM + pressure);
  return { pressure, shift: melts === null ? null : melts - meltingPoint(WATER, ATM)! };
}

/** Pressure above the air's needed to melt ice at a temperature below 0 °C; null beyond the reach of ice I. */
export function pressureToMelt(celsius: number): number | null {
  const T = ZERO_C + celsius;
  if (T < WATER.meltingRange[0]) return null;
  return Math.max(0, WATER.melting(T) - ATM);
}

/* ------------------------------------------------------------------------ The air */

/** Pressure at a height, for the international standard atmosphere below 11 km. */
export function standardAir(metres: number): number {
  return ATM * (1 - (0.0065 * metres) / 288.15) ** ((G * 0.0289644) / (8.314462618 * 0.0065));
}
