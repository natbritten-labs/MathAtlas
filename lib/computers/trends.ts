/**
 * The arithmetic behind the Moore's law lesson: an exponential fitted by least squares to
 * transistor counts or clock speeds, Dennard's scaling rules, and Amdahl's law.
 */

export interface ExponentialFit {
  /** Fitted log2(value) = intercept + slope × year. */
  slope: number;
  intercept: number;
  /** Years for the fitted value to double (1 / slope); Infinity when flat, negative when falling. */
  doublingYears: number;
  /** Coefficient of determination of the fit in log space. */
  r2: number;
  n: number;
}

/**
 * Least-squares straight line through (year, log2 value): an exponential trend. Points with a
 * non-positive or non-finite value are ignored. Null with fewer than two distinct years.
 */
export function fitExponential(points: readonly (readonly [number, number])[]): ExponentialFit | null {
  const pts = points.filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y) && y > 0).map(([x, y]) => [x, Math.log2(y)] as const);
  const n = pts.length;
  if (n < 2) return null;
  const mx = pts.reduce((s, [x]) => s + x, 0) / n;
  const my = pts.reduce((s, [, y]) => s + y, 0) / n;
  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (const [x, y] of pts) {
    sxx += (x - mx) ** 2;
    sxy += (x - mx) * (y - my);
    syy += (y - my) ** 2;
  }
  if (sxx === 0) return null;
  const slope = sxy / sxx;
  const intercept = my - slope * mx;
  const r2 = syy === 0 ? 1 : (sxy * sxy) / (sxx * syy);
  return {
    slope,
    intercept,
    doublingYears: slope === 0 ? Infinity : 1 / slope,
    r2,
    n,
  };
}

/** The fitted value in a given year. */
export const fitValue = (fit: ExponentialFit, year: number) => 2 ** (fit.intercept + fit.slope * year);

/**
 * Amdahl's law (G. M. Amdahl, "Validity of the single processor approach to achieving large scale
 * computing capabilities", AFIPS Spring Joint Computer Conference, 1967): if a fraction p of the
 * work can be spread over n processors and the rest cannot, the speedup is 1 / ((1 − p) + p / n).
 */
export function amdahl(p: number, n: number): number {
  const q = Math.min(1, Math.max(0, p));
  const cores = Math.max(1, n);
  return 1 / (1 - q + q / cores);
}

/** The most Amdahl's law allows with unlimited processors: 1 / (1 − p). */
export const amdahlLimit = (p: number) => (p >= 1 ? Infinity : 1 / (1 - Math.max(0, p)));

export interface ScalingStep {
  /** Linear dimensions of a transistor (length, width, oxide thickness). */
  dimension: number;
  voltage: number;
  /** Gate capacitance, proportional to dimension. */
  capacitance: number;
  /** Switching frequency: delay scales with dimension, so frequency with 1 / dimension. */
  frequency: number;
  /** Dynamic power per transistor, C V² f. */
  powerPerTransistor: number;
  /** Transistors per unit area. */
  density: number;
  /** Power per unit area: density × power per transistor. */
  powerDensity: number;
}

/**
 * Constant-field scaling (R. H. Dennard et al., "Design of ion-implanted MOSFET's with very small
 * physical dimensions", IEEE Journal of Solid-State Circuits, October 1974): shrink every
 * dimension by k and the voltage with it, and the chip gets k² as many transistors, each k times
 * faster, at the same power per area. If the voltage can no longer be lowered (`voltageScales`
 * false, as happened in the mid-2000s when leakage current set a floor), power density grows as k².
 * Relative to the starting chip, all quantities 1.
 */
export function dennardScaling(k: number, voltageScales: boolean): ScalingStep {
  const s = Math.max(1, k);
  const dimension = 1 / s;
  const voltage = voltageScales ? 1 / s : 1;
  const capacitance = 1 / s;
  const frequency = s;
  const powerPerTransistor = capacitance * voltage * voltage * frequency;
  const density = s * s;
  return {
    dimension,
    voltage,
    capacitance,
    frequency,
    powerPerTransistor,
    density,
    powerDensity: density * powerPerTransistor,
  };
}
