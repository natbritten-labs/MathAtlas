/**
 * Published lattice results used in the Yang–Mills lessons, copied from the papers on 2026-12-18.
 * These are short tables of measured numbers, cited beside every chart that uses them.
 *
 * [AT21] A. Athenodorou and M. Teper, "SU(N) gauge theories in 3+1 dimensions: glueball spectrum,
 *        string tensions and topology", arXiv:2106.00364 (2021), Tables 1, 34, 35 and 37.
 * [AT16] A. Athenodorou and M. Teper, "SU(N) gauge theories in 2+1 dimensions: glueball spectra
 *        and k-string tensions", arXiv:1609.03873 (2016), Table A7 and the continuum fits.
 * [MP99] C. Morningstar and M. Peardon, "The glueball spectrum from an anisotropic lattice study",
 *        Phys. Rev. D 60, 034509 (1999), arXiv:hep-lat/9901004.
 * [C06]  Y. Chen et al., "Glueball spectrum and matrix elements on anisotropic lattices",
 *        Phys. Rev. D 73, 014516 (2006), arXiv:hep-lat/0510074.
 * [W90]  U. Wolff, "Asymptotic freedom and mass generation in the O(3) nonlinear σ-model",
 *        Nucl. Phys. B 334, 581 (1990), correlation lengths as quoted in arXiv:1806.11460.
 */

/** A value with its statistical uncertainty. */
export type Measured = readonly [value: number, error: number];

export interface ScalingRow {
  beta: number;
  /** Average of (1/N) Re Tr of the plaquette. */
  plaquette: number;
  /** Square root of the string tension, and mass of the lightest glueball, in units of 1/a. */
  sqrtSigma: Measured;
  mass: Measured;
}

/** SU(2) in 3+1 dimensions, [AT21] Table 1. */
export const SU2_4D: readonly ScalingRow[] = [
  { beta: 2.2986, plaquette: 0.6018259, sqrtSigma: [0.36778, 0.00069], mass: [1.224, 0.016] },
  { beta: 2.3714, plaquette: 0.6226998, sqrtSigma: [0.29023, 0.0005], mass: [1.025, 0.012] },
  { beta: 2.427, plaquette: 0.6364293, sqrtSigma: [0.24013, 0.00041], mass: [0.8469, 0.0076] },
  { beta: 2.509, plaquette: 0.6537214, sqrtSigma: [0.18011, 0.00022], mass: [0.6563, 0.0056] },
  { beta: 2.6, plaquette: 0.6700089, sqrtSigma: [0.13283, 0.0003], mass: [0.5001, 0.0041] },
  { beta: 2.7, plaquette: 0.6855713, sqrtSigma: [0.09737, 0.00023], mass: [0.3652, 0.0035] },
];

/** SU(3) in 3+1 dimensions, [AT21] Table 2, the first six couplings. */
export const SU3_4D: readonly ScalingRow[] = [
  { beta: 5.6924, plaquette: 0.5475112, sqrtSigma: [0.3999, 0.0058], mass: [0.987, 0.009] },
  { beta: 5.8, plaquette: 0.5676412, sqrtSigma: [0.31666, 0.00066], mass: [0.908, 0.012] },
  { beta: 5.8941, plaquette: 0.5810697, sqrtSigma: [0.26118, 0.00037], mass: [0.7991, 0.0092] },
  { beta: 5.99, plaquette: 0.5925636, sqrtSigma: [0.21982, 0.00077], mass: [0.7045, 0.0065] },
  { beta: 6.0625, plaquette: 0.6003336, sqrtSigma: [0.19472, 0.00054], mass: [0.6365, 0.0043] },
  { beta: 6.235, plaquette: 0.6167723, sqrtSigma: [0.15003, 0.0003], mass: [0.4969, 0.0029] },
];

/** SU(2) in 2+1 dimensions, [AT16] Table A7, where β = 4/(g²a). */
export const SU2_3D: readonly ScalingRow[] = [
  { beta: 4.5, plaquette: 0.7608386, sqrtSigma: [0.3557, 0.0017], mass: [1.665, 0.006] },
  { beta: 5, plaquette: 0.7868676, sqrtSigma: [0.3134, 0.0011], mass: [1.4689, 0.006] },
  { beta: 6, plaquette: 0.82477909, sqrtSigma: [0.25098, 0.0005], mass: [1.1908, 0.0026] },
  { beta: 7, plaquette: 0.85112757, sqrtSigma: [0.21217, 0.00045], mass: [1.0012, 0.0022] },
  { beta: 9, plaquette: 0.88544949, sqrtSigma: [0.16075, 0.00016], mass: [0.7624, 0.0015] },
  { beta: 12, plaquette: 0.91482126, sqrtSigma: [0.11847, 0.00014], mass: [0.5594, 0.0014] },
  { beta: 16, plaquette: 0.93649723, sqrtSigma: [0.0876, 0.00011], mass: [0.4112, 0.0012] },
  { beta: 20, plaquette: 0.94937113, sqrtSigma: [0.06929, 0.00007], mass: [0.3272, 0.001] },
  { beta: 23.5, plaquette: 0.95699656, sqrtSigma: [0.05869, 0.00008], mass: [0.2775, 0.0006] },
  { beta: 26.5, plaquette: 0.96191273, sqrtSigma: [0.05194, 0.00007], mass: [0.2459, 0.0006] },
  { beta: 30, plaquette: 0.96639434, sqrtSigma: [0.04579, 0.00007], mass: [0.2167, 0.0005] },
];

/** Continuum limits for SU(2) in 2+1 dimensions quoted in [AT16], in units of g²N. */
export const SU2_3D_CONTINUUM = { sqrtSigma: [0.16745, 0.00011] as Measured, mass: [0.793, 0.0011] as Measured };

export type Channel = '0++' | '2++' | '0-+' | '0++*' | '2-+' | '1+-';

/** Continuum glueball masses divided by √σ, [AT21] Tables 34 and 35. */
export const GLUEBALLS_BY_N: readonly { n: number; masses: Partial<Record<Channel, Measured>> }[] = [
  { n: 2, masses: { '0++': [3.781, 0.023], '2++': [5.349, 0.02], '0-+': [6.017, 0.061], '0++*': [6.126, 0.038], '2-+': [7.017, 0.05] } },
  { n: 3, masses: { '0++': [3.405, 0.021], '2++': [4.894, 0.022], '0-+': [5.276, 0.045], '0++*': [5.855, 0.041], '2-+': [6.32, 0.09], '1+-': [6.065, 0.04] } },
  { n: 4, masses: { '0++': [3.271, 0.027], '2++': [4.742, 0.015], '0-+': [5.02, 0.046], '0++*': [5.827, 0.062], '2-+': [6.182, 0.033], '1+-': [5.956, 0.042] } },
  { n: 5, masses: { '0++': [3.156, 0.031], '2++': [4.69, 0.02], '0-+': [4.832, 0.04], '0++*': [5.689, 0.053], '2-+': [6.187, 0.05], '1+-': [5.915, 0.045] } },
  { n: 6, masses: { '0++': [3.102, 0.032], '2++': [4.678, 0.03], '0-+': [4.967, 0.043], '0++*': [6.02, 0.057], '2-+': [6.148, 0.05], '1+-': [5.847, 0.043] } },
  { n: 8, masses: { '0++': [3.099, 0.026], '2++': [4.66, 0.02], '0-+': [4.755, 0.058], '0++*': [5.87, 0.07], '2-+': [6.043, 0.055], '1+-': [5.801, 0.038] } },
  { n: 10, masses: { '0++': [3.102, 0.037], '2++': [4.594, 0.025], '0-+': [4.835, 0.06], '0++*': [5.99, 0.13], '2-+': [6.01, 0.08], '1+-': [5.776, 0.041] } },
  { n: 12, masses: { '0++': [3.151, 0.033], '2++': [4.646, 0.03], '0-+': [4.696, 0.065], '0++*': [5.914, 0.082], '2-+': [6.05, 0.07], '1+-': [5.741, 0.06] } },
];

/** The paper's own extrapolations to infinitely many colours, [AT21]. */
export const GLUEBALLS_LARGE_N: Partial<Record<Channel, Measured>> = { '0++': [3.072, 0.014], '2++': [4.599, 0.014], '0-+': [4.711, 0.026] };

export interface SpectrumState {
  /** Spin J, parity P and charge conjugation C. */
  j: number;
  pc: '++' | '-+' | '+-' | '--';
  excited?: boolean;
  mev: number;
  /** Statistical error, and the error of the overall scale where the paper separates it. */
  error: number;
  scale?: number;
}

export interface SpectrumSet {
  id: string;
  label: string;
  cite: string;
  states: readonly SpectrumState[];
}

/** SU(3) glueball masses in MeV. The papers fix the scale differently, so compare ratios first. */
export const SPECTRA: readonly SpectrumSet[] = [
  {
    id: 'mp99',
    label: 'Morningstar and Peardon 1999',
    cite: 'Phys. Rev. D 60, 034509',
    states: [
      { j: 0, pc: '++', mev: 1730, error: 50, scale: 80 },
      { j: 2, pc: '++', mev: 2400, error: 25, scale: 120 },
      { j: 0, pc: '-+', mev: 2590, error: 40, scale: 130 },
      { j: 1, pc: '+-', mev: 2940, error: 30, scale: 140 },
      { j: 2, pc: '-+', mev: 3100, error: 30, scale: 150 },
      { j: 3, pc: '+-', mev: 3550, error: 40, scale: 170 },
      { j: 3, pc: '++', mev: 3690, error: 40, scale: 180 },
      { j: 1, pc: '--', mev: 3850, error: 50, scale: 190 },
      { j: 2, pc: '--', mev: 3930, error: 40, scale: 190 },
    ],
  },
  {
    id: 'c06',
    label: 'Chen and others 2006',
    cite: 'Phys. Rev. D 73, 014516',
    states: [
      { j: 0, pc: '++', mev: 1710, error: 50, scale: 80 },
      { j: 2, pc: '++', mev: 2390, error: 30, scale: 120 },
      { j: 0, pc: '-+', mev: 2560, error: 35, scale: 120 },
      { j: 1, pc: '+-', mev: 2980, error: 30, scale: 140 },
      { j: 2, pc: '-+', mev: 3040, error: 40, scale: 150 },
    ],
  },
  {
    id: 'at21',
    label: 'Athenodorou and Teper 2021',
    cite: 'arXiv:2106.00364',
    states: [
      { j: 0, pc: '++', mev: 1653, error: 26 },
      { j: 2, pc: '++', mev: 2376, error: 32 },
      { j: 0, pc: '-+', mev: 2561, error: 40 },
      { j: 0, pc: '++', excited: true, mev: 2842, error: 40 },
      { j: 1, pc: '+-', mev: 2944, error: 42 },
      { j: 2, pc: '-+', mev: 3070, error: 60 },
      { j: 3, pc: '+-', mev: 3530, error: 80 },
      { j: 4, pc: '++', mev: 3690, error: 80 },
      { j: 3, pc: '++', mev: 3740, error: 70 },
      { j: 2, pc: '--', mev: 3920, error: 90 },
      { j: 1, pc: '--', mev: 4030, error: 70 },
    ],
  },
];

/** Correlation lengths of the O(3) model on the square lattice, [W90]. */
export const O3_LENGTHS: readonly { beta: number; xi: Measured }[] = [
  { beta: 1.4, xi: [6.9, 0.01] },
  { beta: 1.5, xi: [11.09, 0.02] },
  { beta: 1.6, xi: [19.07, 0.06] },
  { beta: 1.7, xi: [34.57, 0.07] },
  { beta: 1.8, xi: [64.78, 0.15] },
];

// --- Fitting ---------------------------------------------------------------------------------------------------

/** m/√σ and its error, adding the two relative errors in quadrature. */
export function massRatio(row: ScalingRow): Measured {
  const r = row.mass[0] / row.sqrtSigma[0];
  return [r, r * Math.hypot(row.mass[1] / row.mass[0], row.sqrtSigma[1] / row.sqrtSigma[0])];
}

export interface LineFit {
  intercept: Measured;
  slope: number;
  chi2: number;
  dof: number;
}

/** Weighted least squares for y = intercept + slope·x. Needs at least two distinct x. */
export function fitLine(points: readonly { x: number; y: Measured }[]): LineFit | null {
  if (points.length < 2) return null;
  let s = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
  for (const { x, y } of points) {
    const w = 1 / y[1] ** 2;
    s += w;
    sx += w * x;
    sy += w * y[0];
    sxx += w * x * x;
    sxy += w * x * y[0];
  }
  const d = s * sxx - sx * sx;
  if (Math.abs(d) < 1e-12 * s * sxx) return null;
  const slope = (s * sxy - sx * sy) / d;
  const intercept = (sxx * sy - sx * sxy) / d;
  const chi2 = points.reduce((t, { x, y }) => t + ((y[0] - intercept - slope * x) / y[1]) ** 2, 0);
  return { intercept: [intercept, Math.sqrt(sxx / d)], slope, chi2, dof: points.length - 2 };
}
