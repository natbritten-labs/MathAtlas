/** Two coils on one iron core, and a power line between two of them. */

export interface Transformer {
  n1: number;
  n2: number;
  /** Volts per turn sets the flux in the core. */
  volts: number;
  hertz: number;
  /** Load on the second coil, Ω. */
  ohms: number;
  /** Share of the flux that links both coils, 0 to 1. */
  link: number;
  /** Reluctance of the core seen by one turn, as an inductance per turn squared, H. */
  perTurn: number;
}
export interface TransformerState {
  v2: number;
  i1: number;
  i2: number;
  /** Power taken in and given out, W. */
  pin: number;
  pout: number;
  /** Peak flux in the core, Wb. */
  flux: number;
  /** How far the second voltage lags the first, radians. */
  lag: number;
}
/** Steady alternating state from the two coupled-coil equations. Voltages and currents are RMS. */
export function runTransformer(t: Transformer): TransformerState {
  const w = 2 * Math.PI * t.hertz;
  const L1 = t.perTurn * t.n1 * t.n1;
  const L2 = t.perTurn * t.n2 * t.n2;
  const M = t.link * t.perTurn * t.n1 * t.n2;
  // V = jωL1 I1 − jωM I2 ;  0 = (R + jωL2) I2 − jωM I1
  const X1 = w * L1;
  const X2 = w * L2;
  const XM = w * M;
  const R = Math.max(1e-6, t.ohms);
  // Input impedance jX1 + XM²/(R + jX2)
  const d = R * R + X2 * X2;
  const zr = (XM * XM * R) / d;
  const zi = X1 - (XM * XM * X2) / d;
  const z2 = zr * zr + zi * zi;
  const i1r = (t.volts * zr) / z2;
  const i1i = (-t.volts * zi) / z2;
  // I2 = jXM I1 / (R + jX2)
  const ar = -XM * i1i;
  const ai = XM * i1r;
  const i2r = (ar * R + ai * X2) / d;
  const i2i = (ai * R - ar * X2) / d;
  const i2 = Math.hypot(i2r, i2i);
  return { v2: i2 * R, i1: Math.hypot(i1r, i1i), i2, pin: t.volts * i1r, pout: i2 * i2 * R, flux: (t.volts * Math.SQRT2) / (w * t.n1), lag: -Math.atan2(i2i, i2r) };
}

/** A line of total resistance `ohms` feeding a town that must have `watts` at `volts`. */
export function powerLine(watts: number, volts: number, ohms: number): { amps: number; lost: number; share: number; drop: number } {
  const amps = watts / volts;
  const lost = amps * amps * ohms;
  return { amps, lost, share: lost / (lost + watts), drop: amps * ohms };
}
/** Resistance of a there-and-back copper line of the given length and conductor area. */
export const lineOhms = (metres: number, area: number, rho = 1.68e-8) => (2 * metres * rho) / area;
