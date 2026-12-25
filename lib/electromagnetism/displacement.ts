/**
 * Maxwell's extra term, in a capacitor of two round plates being charged by a straight wire. A
 * surface bounded by one circle can be pulled like a soap film from the wire to the gap; what
 * crosses it changes from current to changing field, and the sum does not.
 */
import { MU0 } from './constants';

export interface Film {
  /** Radius of the rim and where the film's middle has been pulled to, m, along the axis. */
  rim: number;
  bulge: number;
}
/** Where the plates stand, m along the axis: wire up to `near`, gap, wire from `far`. */
export interface Capacitor {
  near: number;
  far: number;
  plate: number;
}
/** Shape of the film: distance along the axis at radius r. Flat-topped so that it can take in a whole plate. */
export const filmDepth = (f: Film, r: number) => f.bulge * (1 - Math.min(1, r / f.rim) ** 8);

/**
 * Conduction and displacement current through the film, in units of the current I in the wire, with
 * the field between the plates even and none outside them. The charging current spreads over the
 * plate so that the charge is even: at radius r inside the plate, I(1 − r²/R²) still flows outwards.
 */
export function crossing(c: Capacitor, f: Film): { conduction: number; displacement: number } {
  const n = 4000;
  let flux = 0;
  let metal = 0;
  const top = Math.min(f.rim, c.plate);
  // Displacement: the part of the film, seen along the axis, that lies between the plates.
  for (let i = 0; i < n; i++) {
    const r = ((i + 0.5) / n) * top;
    const z = filmDepth(f, r);
    if (z > c.near && z < c.far) flux += (2 * r * (top / n)) / c.plate ** 2;
  }
  // Conduction: the wire on the axis, or the sheet of the plate where the film cuts it.
  const middle = filmDepth(f, 0);
  if (middle <= c.near || middle >= c.far) metal += 1;
  for (const at of [c.near, c.far]) {
    if ((middle - at) * (0 - at) >= 0 && !(middle > at)) continue;
    if (middle > at) {
      // The film passes through this plate at the radius where its depth equals `at`.
      const r = f.rim * (1 - at / f.bulge) ** (1 / 8);
      const share = r < c.plate ? 1 - (r / c.plate) ** 2 : 0;
      // Into the near plate it flows outwards past r; into the far one it flows back in.
      metal += at === c.near ? share : -share;
    }
  }
  return { conduction: metal, displacement: flux };
}
/** Field round the axis at radius r in the gap, T, for a current I. */
export const gapField = (I: number, r: number, plate: number) => (MU0 * I * (r < plate ? (r * r) / (plate * plate) : 1)) / (2 * Math.PI * r);

/* ---- The speed of light from a bench ---- */
/** Pull between two square plates of side s, a distance d apart, at `volts`, N. Edge effects are left out. */
export const plateForce = (eps: number, s: number, d: number, volts: number) => (eps * s * s * volts * volts) / (2 * d * d);
/** Push between two long wires of length L, a distance d apart, carrying I each, N. */
export const wireForce = (mu: number, L: number, d: number, I: number) => (mu * I * I * L) / (2 * Math.PI * d);
export const LIGHT_HISTORY = [
  { year: 1849, who: 'Fizeau', how: 'a toothed wheel and a mirror 8.6 km away', value: 3.15e8, light: true },
  { year: 1856, who: 'Weber and Kohlrausch', how: 'charge measured two ways, no light involved', value: 3.107e8, light: false },
  { year: 1862, who: 'Foucault', how: 'a spinning mirror', value: 2.98e8, light: true },
] as const;
