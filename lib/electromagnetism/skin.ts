/** Alternating fields soaking into metal: skin depth and the heat made in a sheet, for induction cooking. SI. */
import { MU0 } from './constants';

export interface Metal {
  name: string;
  /** Resistivity, Ω·m, and relative permeability. */
  rho: number;
  mu: number;
}
/** Handbook resistivities; the permeabilities of the magnetic metals vary a great deal and are round working values. */
export const PANS: Record<string, Metal> = {
  iron: { name: 'cast iron', rho: 8e-7, mu: 150 },
  magnetic: { name: 'magnetic stainless steel', rho: 6e-7, mu: 200 },
  stainless: { name: '18/8 stainless steel', rho: 7.2e-7, mu: 1 },
  aluminium: { name: 'aluminium', rho: 2.65e-8, mu: 1 },
  copper: { name: 'copper', rho: 1.68e-8, mu: 1 },
};

export const skinDepth = (m: Metal, hertz: number) => Math.sqrt(m.rho / (Math.PI * hertz * MU0 * m.mu));

type Z = [number, number];
const mul = (a: Z, b: Z): Z => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const div = (a: Z, b: Z): Z => {
  const d = b[0] * b[0] + b[1] * b[1];
  return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
};
/** e^z scaled by e^{-scale}. */
const exp = (z: Z, scale: number): Z => {
  const e = Math.exp(z[0] - scale);
  return [e * Math.cos(z[1]), e * Math.sin(z[1])];
};

/** Complex amplitudes of the magnetising field and the current density at depth z in a sheet of thickness d, for a field H0 (A/m, peak) on one face and none on the other. */
export function inSheet(m: Metal, hertz: number, d: number, H0: number, z: number): { H: Z; J: Z } {
  const s = skinDepth(m, hertz);
  const g: Z = [1 / s, 1 / s];
  const at = (x: number): Z => [g[0] * x, g[1] * x];
  const big = d / s;
  const e = (x: number, sign: number) => exp(at(sign * x), big);
  const sinh = (x: number): Z => [(e(x, 1)[0] - e(x, -1)[0]) / 2, (e(x, 1)[1] - e(x, -1)[1]) / 2];
  const cosh = (x: number): Z => [(e(x, 1)[0] + e(x, -1)[0]) / 2, (e(x, 1)[1] + e(x, -1)[1]) / 2];
  const den = sinh(d);
  const H = div(sinh(d - z), den);
  const J = mul(g, div(cosh(d - z), den));
  return { H: [H[0] * H0, H[1] * H0], J: [J[0] * H0, J[1] * H0] };
}

/** Heat per square metre of the sheet, W/m². */
export function sheetHeat(m: Metal, hertz: number, d: number, H0: number): number {
  const s = skinDepth(m, hertz);
  const x = (2 * d) / s;
  // ½ H0² (ρ/δ) (sinh x + sin x)/(cosh x − cos x)
  const f = x > 60 ? 1 : (Math.sinh(x) + Math.sin(x)) / (Math.cosh(x) - Math.cos(x));
  return 0.5 * H0 * H0 * (m.rho / s) * f;
}

/**
 * Heat per square metre in the base of a pan of size `reach`, W/m². The sheet formula takes for
 * granted that the currents keep the field out of the space above. When the metal is too thin or the
 * frequency too low for that, the field passes through and less is caught: the factor p²/(1+p²),
 * with p = μ₀ω·(conducting depth)·reach/2ρ, is the one for a thin sheet in a field of that size.
 */
export function panHeat(m: Metal, hertz: number, d: number, H0: number, reach: number): number {
  const p = (MU0 * 2 * Math.PI * hertz * Math.min(d, skinDepth(m, hertz)) * reach) / (2 * m.rho);
  return (sheetHeat(m, hertz, d, H0) * p * p) / (1 + p * p);
}
