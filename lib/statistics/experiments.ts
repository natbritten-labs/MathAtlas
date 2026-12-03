/**
 * Designing experiments: the decisions made before any data exist.
 *
 *  1. A field of plots with a hidden fertility pattern, and three ways to decide
 *     which plots get the fertiliser: a fixed (systematic or hand-drawn) layout,
 *     complete randomisation, and randomised blocks.
 *  2. A model of the two designs of the 1954 polio vaccine field trial, in which
 *     the children whose parents consent are at a different risk from the rest.
 *  3. Sequential testing: looking at accumulating data more than once, the
 *     false-positive rate that produces, and the group-sequential boundaries
 *     (Pocock; O'Brien and Fleming) that repair it.
 */

import { normalCdf, normalPdf, normalQuantile } from './distributions';
import { mulberry32, poisson, randInt, randn, type Rng } from './random';

// ---------------------------------------------------------------------------
// 1. The field trial
// ---------------------------------------------------------------------------

export const FIELD_ROWS = 6;
export const FIELD_COLS = 8;
export const FIELD_PLOTS = FIELD_ROWS * FIELD_COLS;
/** Change in fertility from one plot to the next along the gradient (yield units). */
export const FIELD_SLOPE = 1;
/** Typical height of a fertile or poor patch (yield units). */
const FIELD_PATCH = 1.2;
/** Standard deviation of the season-to-season noise on one plot. */
export const FIELD_NOISE = 1;
/** Yield of an average untreated plot. */
export const FIELD_BASE = 30;

/** A layout: for each plot (row by row, west to east), 0 = control and 1 = treated. */
export type Layout = Uint8Array;

/**
 * The fertility of each plot, as a departure from the field's average: a
 * straight gradient plus three seeded patches. `angleDeg` is the compass-free
 * direction in which fertility rises: 0 = towards the east (higher column),
 * 90 = towards the south (higher row).
 */
export function fieldFertility(angleDeg: number, patchSeed: number, slope = FIELD_SLOPE, patch = FIELD_PATCH): Float64Array {
  const out = new Float64Array(FIELD_PLOTS);
  const theta = (angleDeg * Math.PI) / 180;
  const gx = Math.cos(theta);
  const gy = Math.sin(theta);
  const rng = mulberry32(patchSeed);
  const bumps: { c: number; r: number; height: number }[] = [];
  for (let b = 0; b < 3; b++) {
    bumps.push({
      c: rng() * (FIELD_COLS - 1),
      r: rng() * (FIELD_ROWS - 1),
      height: (b % 2 === 0 ? 1 : -1) * patch * (1 + rng()),
    });
  }
  const patches = new Float64Array(FIELD_PLOTS);
  let patchMean = 0;
  for (let i = 0; i < FIELD_PLOTS; i++) {
    const c = i % FIELD_COLS;
    const r = Math.floor(i / FIELD_COLS);
    for (const bump of bumps) {
      const d2 = (c - bump.c) ** 2 + (r - bump.r) ** 2;
      patches[i] += bump.height * Math.exp(-d2 / (2 * 1.3 * 1.3));
    }
    patchMean += patches[i] / FIELD_PLOTS;
  }
  for (let i = 0; i < FIELD_PLOTS; i++) {
    const c = i % FIELD_COLS;
    const r = Math.floor(i / FIELD_COLS);
    const along = (c - (FIELD_COLS - 1) / 2) * gx + (r - (FIELD_ROWS - 1) / 2) * gy;
    out[i] = slope * along + patches[i] - patchMean;
  }
  return out;
}

export const SYSTEMATIC_LAYOUTS = ['halves', 'strips', 'checkerboard'] as const;
export type SystematicLayout = (typeof SYSTEMATIC_LAYOUTS)[number];

/**
 * Layouts chosen by rule instead of by chance: control on the west half and
 * treatment on the east; alternate north–south strips; a checkerboard.
 */
export function systematicLayout(kind: SystematicLayout): Layout {
  const out = new Uint8Array(FIELD_PLOTS);
  for (let i = 0; i < FIELD_PLOTS; i++) {
    const c = i % FIELD_COLS;
    const r = Math.floor(i / FIELD_COLS);
    if (kind === 'halves') out[i] = c >= FIELD_COLS / 2 ? 1 : 0;
    else if (kind === 'strips') out[i] = c % 2;
    else out[i] = (c + r) % 2;
  }
  return out;
}

/** Shuffle a stretch of a layout in place (Fisher–Yates). */
function shuffleSlice(rng: Rng, values: Uint8Array, indices: readonly number[]): void {
  for (let i = indices.length - 1; i > 0; i--) {
    const j = randInt(rng, i + 1);
    const a = indices[i];
    const b = indices[j];
    const t = values[a];
    values[a] = values[b];
    values[b] = t;
  }
}

const ALL_PLOTS: readonly number[] = Array.from({ length: FIELD_PLOTS }, (_, i) => i);

/** Complete randomisation: half the plots, chosen by lot from the whole field, are treated. */
export function randomisedLayout(rng: Rng, out: Layout = new Uint8Array(FIELD_PLOTS)): Layout {
  for (let i = 0; i < FIELD_PLOTS; i++) out[i] = i < FIELD_PLOTS / 2 ? 1 : 0;
  shuffleSlice(rng, out, ALL_PLOTS);
  return out;
}

export type BlockDirection = 'columns' | 'rows';

/** The plots of each block: north–south strips (columns) or west–east strips (rows). */
export function fieldBlocks(direction: BlockDirection): number[][] {
  const count = direction === 'columns' ? FIELD_COLS : FIELD_ROWS;
  const blocks: number[][] = Array.from({ length: count }, () => []);
  for (let i = 0; i < FIELD_PLOTS; i++) {
    blocks[direction === 'columns' ? i % FIELD_COLS : Math.floor(i / FIELD_COLS)].push(i);
  }
  return blocks;
}

const BLOCKS: Record<BlockDirection, number[][]> = { columns: fieldBlocks('columns'), rows: fieldBlocks('rows') };

/** Randomised blocks: within every block, half the plots, chosen by lot, are treated. */
export function blockedLayout(rng: Rng, direction: BlockDirection, out: Layout = new Uint8Array(FIELD_PLOTS)): Layout {
  for (const block of BLOCKS[direction]) {
    block.forEach((plot, k) => (out[plot] = k < block.length / 2 ? 1 : 0));
    shuffleSlice(rng, out, block);
  }
  return out;
}

/** One season's yields: base + fertility + the treatment effect on treated plots + noise. */
export function harvest(
  rng: Rng,
  fertility: ArrayLike<number>,
  layout: Layout,
  effect: number,
  noise = FIELD_NOISE,
  out: Float64Array = new Float64Array(FIELD_PLOTS),
): Float64Array {
  for (let i = 0; i < FIELD_PLOTS; i++) {
    out[i] = FIELD_BASE + fertility[i] + (layout[i] ? effect : 0) + noise * randn(rng);
  }
  return out;
}

/** The estimate of the treatment effect: mean of the treated plots minus mean of the controls. */
export function treatmentEstimate(values: ArrayLike<number>, layout: Layout): number {
  let treated = 0;
  let control = 0;
  let nTreated = 0;
  for (let i = 0; i < layout.length; i++) {
    if (layout[i]) {
      treated += values[i];
      nTreated++;
    } else control += values[i];
  }
  const nControl = layout.length - nTreated;
  if (!nTreated || !nControl) return NaN;
  return treated / nTreated - control / nControl;
}

const SEASON_SCRATCH = new Float64Array(FIELD_PLOTS);

/** The estimate from one fresh season on a given layout, without keeping the yields. */
export function seasonEstimate(rng: Rng, fertility: ArrayLike<number>, layout: Layout, effect: number, noise = FIELD_NOISE): number {
  return treatmentEstimate(harvest(rng, fertility, layout, effect, noise, SEASON_SCRATCH), layout);
}

/** What theory says about a design's estimate over many seasons: its bias and standard deviation. */
export interface DesignTheory {
  bias: number;
  sd: number;
}

/**
 * A fixed layout repeated season after season. Its bias is the difference in
 * average fertility between the treated and the control plots, and never
 * averages away; only the plot noise varies.
 */
export function fixedLayoutTheory(fertility: ArrayLike<number>, layout: Layout, noise = FIELD_NOISE): DesignTheory {
  let nTreated = 0;
  for (let i = 0; i < layout.length; i++) nTreated += layout[i];
  const nControl = layout.length - nTreated;
  return {
    bias: treatmentEstimate(fertility, layout),
    sd: nTreated && nControl ? noise * Math.sqrt(1 / nTreated + 1 / nControl) : NaN,
  };
}

/** Variance (divisor n − 1) of the fertility of the listed plots. */
function plotVariance(fertility: ArrayLike<number>, plots: readonly number[]): number {
  let m = 0;
  for (const p of plots) m += fertility[p] / plots.length;
  let ss = 0;
  for (const p of plots) ss += (fertility[p] - m) ** 2;
  return ss / (plots.length - 1);
}

/**
 * Complete randomisation, half the plots treated. Unbiased whatever the field
 * looks like; the fertility pattern becomes variance S²·N/(n₁n₀) = 4S²/N,
 * where S² is the variance of fertility over the whole field.
 */
export function randomisedTheory(fertility: ArrayLike<number>, noise = FIELD_NOISE): DesignTheory {
  const s2 = plotVariance(fertility, ALL_PLOTS);
  return { bias: 0, sd: Math.sqrt((4 * s2) / FIELD_PLOTS + (4 * noise * noise) / FIELD_PLOTS) };
}

/**
 * Randomised blocks, half of each block treated. Unbiased, and only the
 * variation of fertility *within* blocks reaches the estimate.
 */
export function blockedTheory(fertility: ArrayLike<number>, direction: BlockDirection, noise = FIELD_NOISE): DesignTheory {
  let v = 0;
  for (const block of BLOCKS[direction]) {
    const share = block.length / FIELD_PLOTS;
    v += share * share * ((4 * plotVariance(fertility, block)) / block.length);
  }
  return { bias: 0, sd: Math.sqrt(v + (4 * noise * noise) / FIELD_PLOTS) };
}

/** A running histogram, mean and standard deviation of simulated estimates. */
export interface EstimateTally {
  n: number;
  sum: number;
  sumSq: number;
  lo: number;
  hi: number;
  counts: Uint32Array;
}

export function newEstimateTally(lo: number, hi: number, bins: number): EstimateTally {
  return { n: 0, sum: 0, sumSq: 0, lo, hi, counts: new Uint32Array(bins) };
}

/** Add one estimate; values outside [lo, hi] are counted in the end bins. */
export function addEstimate(tally: EstimateTally, value: number): void {
  if (!Number.isFinite(value)) return;
  tally.n++;
  tally.sum += value;
  tally.sumSq += value * value;
  const bins = tally.counts.length;
  const k = Math.floor(((value - tally.lo) / (tally.hi - tally.lo)) * bins);
  tally.counts[Math.min(bins - 1, Math.max(0, k))]++;
}

export function tallyMean(tally: EstimateTally): number {
  return tally.n ? tally.sum / tally.n : NaN;
}

export function tallySd(tally: EstimateTally): number {
  if (tally.n < 2) return NaN;
  const m = tally.sum / tally.n;
  return Math.sqrt(Math.max(0, (tally.sumSq - tally.n * m * m) / (tally.n - 1)));
}

// ---------------------------------------------------------------------------
// 2. The 1954 polio vaccine field trial
// ---------------------------------------------------------------------------

/**
 * The published results, as tabulated in Freedman, Pisani and Purves,
 * "Statistics", from the Francis report: group sizes rounded, and rates of
 * polio per 100,000 children rounded to whole numbers.
 */
export const POLIO_1954 = {
  randomised: {
    vaccine: { size: 200_000, rate: 28 },
    control: { size: 200_000, rate: 71 },
    noConsent: { size: 350_000, rate: 46 },
  },
  observed: {
    vaccine: { size: 225_000, rate: 25 },
    control: { size: 725_000, rate: 54 },
    noConsent: { size: 125_000, rate: 44 },
  },
} as const;

/** The world behind the simulated trial. */
export interface PolioModel {
  /** Share of parents who consent. */
  consentRate: number;
  /** Polio risk of consenting families' children relative to the rest (1 = unrelated). */
  riskRatio: number;
  /** True efficacy: the share of cases the vaccine prevents. */
  efficacy: number;
  /** Polio rate per 100,000 among unvaccinated children of non-consenting families. */
  baseRate: number;
  /** False if the doctors diagnosing cases in the randomised trial know who was vaccinated. */
  blind: boolean;
  /**
   * With blinding removed: the share by which borderline diagnoses move, down
   * for children known to be vaccinated and up for those known not to be.
   */
  diagnosticShift: number;
}

export const POLIO_DEFAULTS: PolioModel = {
  consentRate: 0.6,
  riskRatio: 1.5,
  efficacy: 0.6,
  baseRate: 46,
  blind: true,
  diagnosticShift: 0.15,
};

/** Children in the simulated randomised areas, and in grade 2 and grades 1 and 3 of the observed-control areas. */
export const POLIO_SIZES = { randomised: 750_000, gradeTwo: 350_000, gradesOneAndThree: 725_000 };

interface PolioGroup {
  size: number;
  /** Reported cases (expected, or simulated). */
  cases: number;
  /** Reported cases per 100,000. */
  rate: number;
}

export interface PolioDesign {
  vaccine: PolioGroup;
  /** Placebo in the randomised design; grades 1 and 3 in the observed-control design. */
  control: PolioGroup;
  noConsent: PolioGroup;
}

export interface PolioTrial {
  randomised: PolioDesign;
  observed: PolioDesign;
}

function group(size: number, ratePer100k: number): PolioGroup {
  return { size, cases: (size * ratePer100k) / 100_000, rate: ratePer100k };
}

/** The expected reported rates in each group of both designs. */
export function polioExpected(model: PolioModel): PolioTrial {
  const { consentRate: c, riskRatio, efficacy, baseRate } = model;
  const refuser = baseRate;
  const consenter = baseRate * riskRatio;
  const shift = model.blind ? 0 : model.diagnosticShift;
  const consenting = POLIO_SIZES.randomised * c;
  return {
    randomised: {
      vaccine: group(consenting / 2, consenter * (1 - efficacy) * (1 - shift)),
      control: group(consenting / 2, consenter * (1 + shift)),
      noConsent: group(POLIO_SIZES.randomised - consenting, refuser * (1 + shift)),
    },
    observed: {
      vaccine: group(POLIO_SIZES.gradeTwo * c, consenter * (1 - efficacy)),
      // every first- and third-grader, whether or not their parents would have consented
      control: group(POLIO_SIZES.gradesOneAndThree, c * consenter + (1 - c) * refuser),
      noConsent: group(POLIO_SIZES.gradeTwo * (1 - c), refuser),
    },
  };
}

/** One simulated trial: Poisson case counts around the expected numbers. */
export function polioSimulate(rng: Rng, model: PolioModel): PolioTrial {
  const expected = polioExpected(model);
  const draw = (g: PolioGroup): PolioGroup => {
    const size = Math.round(g.size);
    const cases = g.cases > 0 ? poisson(rng, g.cases) : 0;
    return { size, cases, rate: size ? (cases / size) * 100_000 : NaN };
  };
  const design = (d: PolioDesign): PolioDesign => ({
    vaccine: draw(d.vaccine),
    control: draw(d.control),
    noConsent: draw(d.noConsent),
  });
  return { randomised: design(expected.randomised), observed: design(expected.observed) };
}

/** Estimated efficacy from a comparison of two rates: 1 − (vaccinated rate ÷ comparison rate). */
export function efficacyEstimate(design: PolioDesign): number {
  return design.control.rate > 0 ? 1 - design.vaccine.rate / design.control.rate : NaN;
}

// ---------------------------------------------------------------------------
// 3. Sequential testing
// ---------------------------------------------------------------------------

/** Numbers of equally spaced looks offered in the demo. */
export const LOOK_OPTIONS = [1, 2, 5, 10, 20, 50] as const;

/**
 * Overall false-positive rate of repeated two-sided 5% tests on accumulating
 * normal data, as tabulated by Armitage, McPherson and Rowe (1969).
 */
export const ARMITAGE_1969: Readonly<Record<number, number>> = { 1: 0.05, 2: 0.083, 5: 0.142, 10: 0.193, 20: 0.248, 50: 0.32 };

export const STOPPING_RULES = ['naive', 'pocock', 'obrienFleming'] as const;
export type StoppingRule = (typeof STOPPING_RULES)[number];

/** The usual two-sided 5% critical value, 1.96. */
export const NAIVE_Z = normalQuantile(0.975);

/**
 * Pocock's constant critical value for K equally spaced looks and an overall
 * two-sided 5% level. The values for 2, 5, 10 and 20 looks agree with the
 * published tables; the value for 50 comes from solveBoundaryConstant below.
 * All are checked against exact integration in the tests.
 */
export const POCOCK_Z: Readonly<Record<number, number>> = { 1: NAIVE_Z, 2: 2.178, 5: 2.413, 10: 2.555, 20: 2.672, 50: 2.797 };

/**
 * O'Brien and Fleming's critical value at the *final* look; at look k of K the
 * value is this times √(K/k).
 */
export const OBRIEN_FLEMING_Z: Readonly<Record<number, number>> = { 1: NAIVE_Z, 2: 1.977, 5: 2.04, 10: 2.087, 20: 2.126, 50: 2.165 };

/** The critical value for |z| at look k (1-based) of `looks` equally spaced looks. */
export function criticalValue(rule: StoppingRule, looks: number, k: number): number {
  if (rule === 'naive') return NAIVE_Z;
  const table = rule === 'pocock' ? POCOCK_Z : OBRIEN_FLEMING_Z;
  const c = table[looks];
  if (c === undefined) throw new Error(`no ${rule} boundary tabulated for ${looks} looks`);
  return rule === 'pocock' ? c : c * Math.sqrt(looks / k);
}

/** The critical values at every look. */
export function boundary(rule: StoppingRule, looks: number): number[] {
  return Array.from({ length: looks }, (_, i) => criticalValue(rule, looks, i + 1));
}

/**
 * The sub-densities of the score S_k = z_k·√k among experiments still running
 * after look k, under the null hypothesis, on a Simpson grid for each look
 * (the recursive numerical integration of Armitage, McPherson and Rowe).
 * `weights[k][i]` already includes the Simpson weight.
 */
interface ContinuationGrid {
  s: Float64Array;
  weights: Float64Array;
}

function continuationGrids(bounds: readonly number[]): ContinuationGrid[] {
  const grids: ContinuationGrid[] = [];
  const STEP = 0.1;
  const REACH = 8.5;
  let prev: ContinuationGrid | null = null;
  for (let k = 1; k <= bounds.length; k++) {
    const b = bounds[k - 1] * Math.sqrt(k);
    const m = 2 * Math.max(8, Math.ceil(b / STEP));
    const h = (2 * b) / m;
    const s = new Float64Array(m + 1);
    const weights = new Float64Array(m + 1);
    for (let i = 0; i <= m; i++) {
      const x = -b + i * h;
      s[i] = x;
      let density = 0;
      if (!prev) density = normalPdf(x);
      else {
        const ps = prev.s;
        const pw = prev.weights;
        for (let j = 0; j < ps.length; j++) {
          const d = x - ps[j];
          if (d > REACH) continue;
          if (d < -REACH) break;
          density += pw[j] * Math.exp(-0.5 * d * d);
        }
        density *= 0.3989422804014327;
      }
      const simpson = i === 0 || i === m ? 1 : i % 2 === 1 ? 4 : 2;
      weights[i] = (density * simpson * h) / 3;
    }
    prev = { s, weights };
    grids.push(prev);
  }
  return grids;
}

/** What a sequential design does in the long run. */
export interface OperatingCharacteristics {
  /** Probability of stopping with a rejection at some look: the Type I error if there is no effect, the power otherwise. */
  reject: number;
  /** Probability of first crossing the boundary at each look. */
  stopAt: number[];
  /** Expected number of looks made before the experiment ends. */
  expectedLooks: number;
}

/**
 * Exact (numerically integrated) behaviour of a test that stops the first time
 * |z_k| reaches `bounds[k − 1]`, with looks equally spaced in information.
 * `drift` is the expected value of z at the final look (0 under the null).
 */
export function operatingCharacteristics(bounds: readonly number[], drift = 0): OperatingCharacteristics {
  const looks = bounds.length;
  const grids = cachedGrids(bounds);
  const theta = drift / Math.sqrt(looks);
  const stopAt: number[] = [];
  let before = 1;
  let expectedLooks = 0;
  for (let k = 1; k <= looks; k++) {
    expectedLooks += before;
    const { s, weights } = grids[k - 1];
    let running = 0;
    // change of measure from the null: multiply by exp(θs − kθ²/2)
    for (let i = 0; i < s.length; i++) running += weights[i] * Math.exp(theta * s[i] - 0.5 * k * theta * theta);
    stopAt.push(Math.max(0, before - running));
    before = running;
  }
  return { reject: 1 - before, stopAt, expectedLooks };
}

const GRID_CACHE = new Map<string, ContinuationGrid[]>();

function cachedGrids(bounds: readonly number[]): ContinuationGrid[] {
  const key = bounds.map((b) => b.toFixed(6)).join(',');
  let grids = GRID_CACHE.get(key);
  if (!grids) {
    grids = continuationGrids(bounds);
    if (GRID_CACHE.size > 40) GRID_CACHE.clear();
    GRID_CACHE.set(key, grids);
  }
  return grids;
}

/**
 * Solve for the constant that gives a boundary of the stated shape an overall
 * two-sided level `alpha`: Pocock's constant, or O'Brien and Fleming's final
 * critical value. Slow for many looks; the demos use the tables above.
 */
export function solveBoundaryConstant(rule: 'pocock' | 'obrienFleming', looks: number, alpha = 0.05): number {
  let lo = 1;
  let hi = 5;
  for (let iter = 0; iter < 40; iter++) {
    const mid = (lo + hi) / 2;
    const bounds = Array.from({ length: looks }, (_, i) => (rule === 'pocock' ? mid : mid * Math.sqrt(looks / (i + 1))));
    if (continuationReject(bounds) > alpha) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

function continuationReject(bounds: readonly number[]): number {
  const last = continuationGrids(bounds)[bounds.length - 1];
  let running = 0;
  for (let i = 0; i < last.weights.length; i++) running += last.weights[i];
  return 1 - running;
}

/** A two-arm experiment watched as it runs. */
export interface SequentialDesign {
  /** Number of equally spaced looks; equal to `maxN` for a look after every pair of visitors. */
  looks: number;
  /** Visitors per arm at which the experiment ends if it has not stopped. */
  maxN: number;
  rule: StoppingRule;
}

/** Expected z at the final look when the arms differ by `effect` standard deviations. */
export function finalDrift(effect: number, maxN: number): number {
  return effect * Math.sqrt(maxN / 2);
}

/** The exact long-run behaviour of a design, or null when it has too many looks to integrate quickly. */
export function designCharacteristics(
  design: SequentialDesign,
  effect: number,
): (OperatingCharacteristics & { expectedN: number }) | null {
  if (design.looks > 50) return null;
  const oc = operatingCharacteristics(boundary(design.rule, design.looks), finalDrift(effect, design.maxN));
  return { ...oc, expectedN: (oc.expectedLooks * design.maxN) / design.looks };
}

export interface TrialOutcome {
  /** Whether |z| reached the boundary at some look. */
  rejected: boolean;
  /** The look (1-based) at which the experiment ended. */
  look: number;
  /** Visitors per arm when it ended. */
  stoppedAt: number;
  /** The z statistic when it ended. */
  z: number;
}

/**
 * Simulate one experiment. Outcomes are normal with standard deviation 1 in
 * both arms and means differing by `effect`; after n visitors per arm,
 * z = (difference of the two means)·√(n/2). The experiment stops the first
 * time |z| reaches the boundary at a look.
 *
 * If `path` is given (length steps + 1, where steps and `looks` divide one
 * another), z is recorded at equally spaced sample sizes all the way to maxN,
 * including what would have happened after the stop. Without it the
 * simulation jumps from look to look, which is exact because sums of normals
 * are normal.
 */
export function runTrial(rng: Rng, design: SequentialDesign, effect: number, path?: Float32Array): TrialOutcome {
  const { looks, maxN, rule } = design;
  const recorded = path ? path.length - 1 : 0;
  const steps = Math.max(looks, recorded);
  const perLook = steps / looks;
  const perRecord = recorded ? steps / recorded : 0;
  if (!Number.isInteger(perLook) || !Number.isInteger(perRecord)) {
    throw new Error('the path length and the number of looks must divide one another');
  }
  const stepDrift = finalDrift(effect, maxN) / Math.sqrt(steps);
  const naive = rule === 'naive';
  let score = 0;
  let outcome: TrialOutcome | null = null;
  let z = 0;
  if (path) path[0] = 0;
  for (let i = 1; i <= steps; i++) {
    score += stepDrift + randn(rng);
    z = score / Math.sqrt(i);
    if (path && i % perRecord === 0) path[i / perRecord] = z;
    if (!outcome && i % perLook === 0) {
      const k = i / perLook;
      if (Math.abs(z) >= (naive ? NAIVE_Z : criticalValue(rule, looks, k))) {
        outcome = { rejected: true, look: k, stoppedAt: (maxN * k) / looks, z };
        if (!path) return outcome;
      }
    }
  }
  return outcome ?? { rejected: false, look: looks, stoppedAt: maxN, z };
}

/** Running totals over many simulated experiments. */
export interface SequentialTally {
  trials: number;
  rejected: number;
  totalN: number;
}

export function newSequentialTally(): SequentialTally {
  return { trials: 0, rejected: 0, totalN: 0 };
}

export function addTrial(tally: SequentialTally, outcome: TrialOutcome): void {
  tally.trials++;
  if (outcome.rejected) tally.rejected++;
  tally.totalN += outcome.stoppedAt;
}

/** A two-sided p-value for a z statistic. */
export function pFromZ(z: number): number {
  return 2 * (1 - normalCdf(Math.abs(z)));
}
