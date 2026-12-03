/**
 * Correlation and causation: the mathematics behind the three demos of the
 * lesson.
 *
 *  1. Stratified tables: pooled and per-stratum rates, standardisation to a
 *     different mix of strata, and the vector picture of Simpson's paradox,
 *     applied to the 1973 Berkeley admissions.
 *  2. A linear-Gaussian structural model on three variables X, Y and Z, with
 *     its exact covariance, the regression slopes an analyst would compute,
 *     and the causal effect that was built in.
 *  3. One population of patients studied twice: once with the patients
 *     choosing their own treatment, once with a coin choosing for them.
 */

import { BERKELEY } from './datasets';
import { correlation, covariance, mean, variance } from './describe';
import { randn, type Rng } from './random';

// ---------------------------------------------------------------------------
// 1. Stratified tables and Simpson's paradox
// ---------------------------------------------------------------------------

export interface Cell {
  successes: number;
  total: number;
}

/** One stratum (a department, say) with the same two groups counted in it. */
export interface Stratum {
  name: string;
  first: Cell;
  second: Cell;
}

export type GroupKey = 'first' | 'second';

/** The Berkeley table with men as the first group and women as the second. */
export const BERKELEY_STRATA: readonly Stratum[] = BERKELEY.map((d) => ({
  name: d.department,
  first: { successes: d.men.admitted, total: d.men.admitted + d.men.rejected },
  second: { successes: d.women.admitted, total: d.women.admitted + d.women.rejected },
}));

export function rate(cell: Cell): number {
  return cell.total > 0 ? cell.successes / cell.total : NaN;
}

/** One group added up over every stratum. */
export function pooledCell(strata: readonly Stratum[], group: GroupKey): Cell {
  let successes = 0;
  let total = 0;
  for (const s of strata) {
    successes += s[group].successes;
    total += s[group].total;
  }
  return { successes, total };
}

/** The share of a group found in each stratum (its "application mix"). */
export function applicationShares(strata: readonly Stratum[], group: GroupKey): number[] {
  const total = pooledCell(strata, group).total;
  return strata.map((s) => (total > 0 ? s[group].total / total : 0));
}

/** A mix part of the way (t from 0 to 1) from one set of shares to another. */
export function blendShares(from: readonly number[], to: readonly number[], t: number): number[] {
  return from.map((f, i) => f + (to[i] - f) * t);
}

/**
 * Direct standardisation: the overall rate a group would have had with its
 * own stratum-by-stratum rates but the given mix of strata.
 */
export function standardisedRate(strata: readonly Stratum[], ratesFrom: GroupKey, shares: readonly number[]): number {
  let total = 0;
  for (let k = 0; k < strata.length; k++) {
    if (shares[k] === 0) continue;
    total += shares[k] * rate(strata[k][ratesFrom]);
  }
  return total;
}

/** Which strata each group leads in. */
export function strataFavouring(strata: readonly Stratum[]): { first: string[]; second: string[]; tied: string[] } {
  const out = { first: [] as string[], second: [] as string[], tied: [] as string[] };
  for (const s of strata) {
    const a = rate(s.first);
    const b = rate(s.second);
    if (a > b) out.first.push(s.name);
    else if (b > a) out.second.push(s.name);
    else out.tied.push(s.name);
  }
  return out;
}

/**
 * A full Simpson reversal: one group has the higher rate in every stratum
 * and the lower rate once the strata are pooled.
 */
export function isReversal(strata: readonly Stratum[]): boolean {
  const lead = strataFavouring(strata);
  const a = rate(pooledCell(strata, 'first'));
  const b = rate(pooledCell(strata, 'second'));
  if (lead.first.length === strata.length) return b > a;
  if (lead.second.length === strata.length) return a > b;
  return false;
}

/**
 * The vector picture: starting from the origin, one step per stratum of
 * (number in the group, number of successes). The slope of each step is that
 * stratum's rate and the slope of the whole chain is the pooled rate. With
 * `shares`, the group keeps its size and its rates but is redistributed over
 * the strata in those proportions.
 */
export function vectorChain(
  strata: readonly Stratum[],
  group: GroupKey,
  shares?: readonly number[],
): [number, number][] {
  const size = pooledCell(strata, group).total;
  const points: [number, number][] = [[0, 0]];
  let x = 0;
  let y = 0;
  strata.forEach((s, k) => {
    const total = shares ? size * shares[k] : s[group].total;
    const successes = shares ? (total > 0 ? total * rate(s[group]) : 0) : s[group].successes;
    x += total;
    y += successes;
    points.push([x, y]);
  });
  return points;
}

// ---------------------------------------------------------------------------
// 2. Three variables and the arrows between them
// ---------------------------------------------------------------------------

/**
 * A linear causal diagram on X, Y and Z. Each field is the strength of one
 * arrow (0 means the arrow is absent): `zx` is Z → X, `xz` is X → Z, and so
 * on. Every variable is the sum of its causes times their strengths, plus
 * independent normal noise with the given standard deviation (1 by default).
 */
export interface Diagram {
  xy: number;
  zx: number;
  zy: number;
  xz: number;
  yz: number;
  noise?: { x: number; y: number; z: number };
}

/** False if the arrows contradict each other or run in a circle. */
export function isAcyclic(d: Diagram): boolean {
  if (d.zx !== 0 && d.xz !== 0) return false;
  if (d.zy !== 0 && d.yz !== 0) return false;
  if (d.xy !== 0 && d.yz !== 0 && d.zx !== 0) return false;
  return true;
}

type Matrix3 = [number[], number[], number[]];

/**
 * Total effects: entry [i][j] is the change in variable i when variable j is
 * moved by one unit from outside (indices: X = 0, Y = 1, Z = 2). With direct
 * effects B and no cycles this is I + B + B².
 */
function totalEffects(d: Diagram): Matrix3 {
  const b: Matrix3 = [
    [0, 0, d.zx],
    [d.xy, 0, d.zy],
    [d.xz, d.yz, 0],
  ];
  const a: Matrix3 = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      a[i][j] += b[i][j];
      for (let k = 0; k < 3; k++) a[i][j] += b[i][k] * b[k][j];
    }
  }
  return a;
}

function noiseSds(d: Diagram): [number, number, number] {
  return d.noise ? [d.noise.x, d.noise.y, d.noise.z] : [1, 1, 1];
}

/** The causal effect of X on Y along every directed path: X → Y and X → Z → Y. */
export function totalEffect(d: Diagram): number {
  return totalEffects(d)[1][0];
}

/** The exact covariance matrix of (X, Y, Z) that the diagram implies. */
export function impliedCovariance(d: Diagram): Matrix3 {
  const a = totalEffects(d);
  const s = noiseSds(d);
  const cov: Matrix3 = [[], [], []];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      let v = 0;
      for (let k = 0; k < 3; k++) v += a[i][k] * a[j][k] * s[k] * s[k];
      cov[i][j] = v;
    }
  }
  return cov;
}

export interface Slopes {
  /** Slope of Y on X alone. */
  raw: number;
  /** Coefficient of X when Y is regressed on X and Z together. */
  adjusted: number;
  /** Correlation of X and Y. */
  correlation: number;
}

/** What the two regressions converge to with unlimited data, from the covariance algebra. */
export function populationSlopes(d: Diagram): Slopes {
  const c = impliedCovariance(d);
  const [xx, xy, xz] = [c[0][0], c[0][1], c[0][2]];
  const [yy, yz, zz] = [c[1][1], c[1][2], c[2][2]];
  return {
    raw: xy / xx,
    adjusted: (xy * zz - xz * yz) / (xx * zz - xz * xz),
    correlation: xy / Math.sqrt(xx * yy),
  };
}

/**
 * A different diagram with the same joint distribution of X and Y: no third
 * variable at work, only an arrow X → Y, with noise levels chosen to match.
 * No amount of data on X and Y alone can tell the two apart.
 */
export function observationalTwin(d: Diagram): Diagram {
  const c = impliedCovariance(d);
  const slope = c[0][1] / c[0][0];
  return {
    xy: slope,
    zx: 0,
    zy: 0,
    xz: 0,
    yz: 0,
    noise: {
      x: Math.sqrt(c[0][0]),
      y: Math.sqrt(c[1][1] - slope * slope * c[0][0]),
      z: Math.sqrt(c[2][2]),
    },
  };
}

export interface CausalSample {
  x: Float64Array;
  y: Float64Array;
  z: Float64Array;
}

/** n independent cases drawn from the diagram. */
export function simulateDiagram(rng: Rng, d: Diagram, n: number): CausalSample {
  const a = totalEffects(d);
  const s = noiseSds(d);
  const out = [new Float64Array(n), new Float64Array(n), new Float64Array(n)];
  for (let i = 0; i < n; i++) {
    const e = [s[0] * randn(rng), s[1] * randn(rng), s[2] * randn(rng)];
    for (let v = 0; v < 3; v++) out[v][i] = a[v][0] * e[0] + a[v][1] * e[1] + a[v][2] * e[2];
  }
  return { x: out[0], y: out[1], z: out[2] };
}

/** Least-squares slope of y on x. */
export function simpleSlope(xs: ArrayLike<number>, ys: ArrayLike<number>): number {
  return covariance(xs, ys) / variance(xs);
}

/** Coefficient of x in the least-squares fit of y on x and z together (with an intercept). */
export function partialSlope(xs: ArrayLike<number>, ys: ArrayLike<number>, zs: ArrayLike<number>): number {
  const n = xs.length;
  const mx = mean(xs);
  const my = mean(ys);
  const mz = mean(zs);
  let sxx = 0;
  let szz = 0;
  let sxz = 0;
  let sxy = 0;
  let szy = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mx;
    const dy = ys[i] - my;
    const dz = zs[i] - mz;
    sxx += dx * dx;
    szz += dz * dz;
    sxz += dx * dz;
    sxy += dx * dy;
    szy += dz * dy;
  }
  return (sxy * szz - sxz * szy) / (sxx * szz - sxz * sxz);
}

/** Indices of the cases whose z lies in [lo, hi]. */
export function selectRange(zs: ArrayLike<number>, lo: number, hi: number): number[] {
  const keep: number[] = [];
  for (let i = 0; i < zs.length; i++) if (zs[i] >= lo && zs[i] <= hi) keep.push(i);
  return keep;
}

export interface SubsetFit {
  n: number;
  slope: number;
  intercept: number;
  r: number;
}

/** The line of y on x fitted to the chosen cases only. */
export function fitAmong(xs: ArrayLike<number>, ys: ArrayLike<number>, indices: readonly number[]): SubsetFit {
  const n = indices.length;
  if (n < 3) return { n, slope: NaN, intercept: NaN, r: NaN };
  const sx = new Float64Array(n);
  const sy = new Float64Array(n);
  for (let k = 0; k < n; k++) {
    sx[k] = xs[indices[k]];
    sy[k] = ys[indices[k]];
  }
  const slope = simpleSlope(sx, sy);
  return { n, slope, intercept: mean(sy) - slope * mean(sx), r: correlation(sx, sy) };
}

// ---------------------------------------------------------------------------
// 3. Self-selected treatment against a coin flip
// ---------------------------------------------------------------------------

/**
 * The simulated illness. A patient's recovery score is
 *   baseline − severityCost × severity + effect × (treated) + noise,
 * with severity standard normal and noise normal with the given sd.
 */
export const TRIAL = { baseline: 50, severityCost: 10, noise: 10 } as const;

export interface TrialSettings {
  /** Patients in the study. */
  n: number;
  /** True effect of the drug on the recovery score. */
  effect: number;
  /** How strongly severity pushes a patient towards the drug (0 = not at all). */
  selection: number;
  /** Noise sd of the analyst's proxy measurement of severity. */
  proxyNoise: number;
}

export interface Patients {
  severity: Float64Array;
  /** Severity as the analyst might measure it: the truth plus noise. */
  proxy: Float64Array;
  noise: Float64Array;
}

export function drawPatients(rng: Rng, n: number, proxyNoise: number): Patients {
  const severity = new Float64Array(n);
  const proxy = new Float64Array(n);
  const noise = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    severity[i] = randn(rng);
    proxy[i] = severity[i] + proxyNoise * randn(rng);
    noise[i] = TRIAL.noise * randn(rng);
  }
  return { severity, proxy, noise };
}

/**
 * Patients decide for themselves: one takes the drug when
 * selection × severity + (a standard normal of private reasons) is positive,
 * so the probability of treatment is Φ(selection × severity).
 */
export function selfSelect(rng: Rng, severity: ArrayLike<number>, selection: number): Uint8Array {
  const treated = new Uint8Array(severity.length);
  for (let i = 0; i < severity.length; i++) treated[i] = selection * severity[i] + randn(rng) > 0 ? 1 : 0;
  return treated;
}

/** A fair coin for each patient, ignoring everything about them. */
export function coinFlip(rng: Rng, n: number): Uint8Array {
  const treated = new Uint8Array(n);
  for (let i = 0; i < n; i++) treated[i] = rng() < 0.5 ? 1 : 0;
  return treated;
}

export function trialOutcomes(patients: Patients, treated: ArrayLike<number>, effect: number): Float64Array {
  const n = patients.severity.length;
  const y = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    y[i] = TRIAL.baseline - TRIAL.severityCost * patients.severity[i] + effect * treated[i] + patients.noise[i];
  }
  return y;
}

/** Mean among the treated minus mean among the untreated. */
export function differenceInMeans(values: ArrayLike<number>, treated: ArrayLike<number>): number {
  let s1 = 0;
  let n1 = 0;
  let s0 = 0;
  let n0 = 0;
  for (let i = 0; i < values.length; i++) {
    if (treated[i]) {
      s1 += values[i];
      n1++;
    } else {
      s0 += values[i];
      n0++;
    }
  }
  return n1 > 0 && n0 > 0 ? s1 / n1 - s0 / n0 : NaN;
}

export type Adjustment = 'none' | 'severity' | 'proxy';

export interface StudyPair {
  /** Observational estimates of the drug's effect under each analysis. */
  observational: Record<Adjustment, number>;
  /** The randomised estimate: a plain difference in means. */
  randomised: number;
  /** Mean severity of the treated minus the untreated, in each study. */
  observationalGap: number;
  randomisedGap: number;
}

/** The same patients studied both ways. */
export function runStudyPair(rng: Rng, settings: TrialSettings): StudyPair {
  const patients = drawPatients(rng, settings.n, settings.proxyNoise);
  const chosen = selfSelect(rng, patients.severity, settings.selection);
  const flipped = coinFlip(rng, settings.n);
  const seen = trialOutcomes(patients, chosen, settings.effect);
  const trial = trialOutcomes(patients, flipped, settings.effect);
  return {
    observational: {
      none: differenceInMeans(seen, chosen),
      severity: partialSlope(chosen, seen, patients.severity),
      proxy: partialSlope(chosen, seen, patients.proxy),
    },
    randomised: differenceInMeans(trial, flipped),
    observationalGap: differenceInMeans(patients.severity, chosen),
    randomisedGap: differenceInMeans(patients.severity, flipped),
  };
}

/**
 * Expected mean severity of the self-selected treated minus the untreated.
 * Treatment is the sign of a normal variable whose correlation with severity
 * is ρ = selection / √(1 + selection²), which gives 2ρ√(2/π).
 */
export function expectedSeverityGap(selection: number): number {
  const rho = selection / Math.sqrt(1 + selection * selection);
  return 2 * rho * Math.sqrt(2 / Math.PI);
}

/**
 * The bias of the observational estimate with unlimited data: what it
 * converges to, minus the true effect. It is −severityCost × θ, where θ is
 * the coefficient of treatment when severity is projected on treatment and
 * whatever the analyst adjusted for.
 */
export function confoundingBias(selection: number, adjustment: Adjustment, proxyNoise: number): number {
  if (adjustment === 'severity') return 0;
  if (adjustment === 'none') return -TRIAL.severityCost * expectedSeverityGap(selection);
  // Cov(treated, severity) = Cov(treated, proxy) = c; Var(treated) = 1/4; Var(proxy) = 1 + proxyNoise².
  const c = expectedSeverityGap(selection) / 4;
  const d2 = proxyNoise * proxyNoise;
  const theta = (c * d2) / ((1 + d2) / 4 - c * c);
  return -TRIAL.severityCost * theta;
}
