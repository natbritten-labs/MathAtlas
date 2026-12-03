import { mulberry32, randomKCnf } from './cnf';
import { dpll } from './dpll';

/**
 * Sampling the random 3-SAT phase transition.
 *
 * For a clause density α, draw random 3-CNFs with n variables and m = round(αn)
 * clauses, solve each with DPLL, and record how many are satisfiable and how
 * many branching nodes the solver needed. Every instance is seeded from
 * (seed, n, α, index) alone, so results do not depend on how the work is split
 * into slices — the UI can run a `PhaseSampler` a few milliseconds at a time
 * and get exactly what `sampleRatio` returns in one go.
 */

export interface RatioSample {
  alpha: number;
  /** Instances solved so far at this ratio. */
  count: number;
  /** Instances DPLL proved satisfiable. */
  satCount: number;
  /** Instances that ran out of node budget (counted as neither sat nor unsat). */
  aborted: number;
  /** satCount / (count − aborted), or NaN if nothing finished. */
  satFraction: number;
  medianNodes: number;
  meanNodes: number;
  /** Branching nodes of every instance, in sampling order. */
  nodes: number[];
}

export interface SampleOptions {
  /** Node budget per instance (default 50 000). */
  maxNodes?: number;
  /** Clause width (default 3). */
  k?: number;
}

const DEFAULT_MAX_NODES = 50_000;

/** α from `min` to `max` inclusive in steps of `step`, without float drift. */
export function alphaGrid(min = 2, max = 7, step = 0.25): number[] {
  const count = Math.round((max - min) / step);
  return Array.from({ length: count + 1 }, (_, i) => Math.round((min + i * step) * 1e6) / 1e6);
}

/** A 32-bit seed for one instance; a small integer hash so neighbouring inputs decorrelate. */
export function instanceSeed(seed: number, n: number, alpha: number, index: number): number {
  let h = 0x811c9dc5 ^ (seed >>> 0);
  for (const v of [n, Math.round(alpha * 1000), index]) {
    h = Math.imul(h ^ (v >>> 0), 0x01000193);
    h ^= h >>> 15;
    h = Math.imul(h, 0x2c1b3c6d);
    h ^= h >>> 12;
  }
  return h >>> 0;
}

export interface InstanceOutcome {
  satisfiable: boolean;
  aborted: boolean;
  nodes: number;
}

/** Generate and solve the `index`-th instance at (n, α). */
export function solveInstance(
  n: number,
  alpha: number,
  seed: number,
  index: number,
  options: SampleOptions = {}
): InstanceOutcome {
  const { maxNodes = DEFAULT_MAX_NODES, k = 3 } = options;
  const formula = randomKCnf(n, Math.round(alpha * n), k, mulberry32(instanceSeed(seed, n, alpha, index)));
  const r = dpll(formula, { maxNodes });
  return { satisfiable: r.satisfiable, aborted: r.aborted, nodes: r.nodes };
}

export function median(values: number[]): number {
  if (values.length === 0) return NaN;
  const s = [...values].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

function emptySample(alpha: number): RatioSample {
  return { alpha, count: 0, satCount: 0, aborted: 0, satFraction: NaN, medianNodes: NaN, meanNodes: NaN, nodes: [] };
}

function record(sample: RatioSample, outcome: InstanceOutcome) {
  sample.count++;
  if (outcome.aborted) sample.aborted++;
  else if (outcome.satisfiable) sample.satCount++;
  sample.nodes.push(outcome.nodes);
  const finished = sample.count - sample.aborted;
  sample.satFraction = finished > 0 ? sample.satCount / finished : NaN;
  sample.medianNodes = median(sample.nodes);
  sample.meanNodes = sample.nodes.reduce((s, v) => s + v, 0) / sample.nodes.length;
}

/** Sample `count` instances at one ratio, all at once. */
export function sampleRatio(
  n: number,
  alpha: number,
  count: number,
  seed: number,
  options: SampleOptions = {}
): RatioSample {
  const sample = emptySample(alpha);
  for (let i = 0; i < count; i++) record(sample, solveInstance(n, alpha, seed, i, options));
  return sample;
}

/**
 * A resumable sweep over many ratios. Instances are visited round-robin —
 * instance 0 at every α, then instance 1 at every α, … — so a partly finished
 * sweep already shows the whole curve, sharpening as it runs.
 */
export class PhaseSampler {
  readonly n: number;
  readonly alphas: number[];
  readonly perRatio: number;
  readonly seed: number;
  readonly options: SampleOptions;
  readonly results: RatioSample[];
  private cursor = 0;

  constructor(n: number, alphas: number[], perRatio: number, seed: number, options: SampleOptions = {}) {
    this.n = n;
    this.alphas = alphas;
    this.perRatio = perRatio;
    this.seed = seed;
    this.options = options;
    this.results = alphas.map(emptySample);
  }

  get total(): number {
    return this.alphas.length * this.perRatio;
  }

  get done(): number {
    return this.cursor;
  }

  get finished(): boolean {
    return this.cursor >= this.total;
  }

  /** Solve one more instance. Returns false if the sweep was already complete. */
  stepOne(): boolean {
    if (this.finished) return false;
    const a = this.cursor % this.alphas.length;
    const i = Math.floor(this.cursor / this.alphas.length);
    record(this.results[a], solveInstance(this.n, this.alphas[a], this.seed, i, this.options));
    this.cursor++;
    return true;
  }

  /**
   * Solve instances until about `budgetMs` has passed (at least one). Returns
   * true once the sweep is complete. `now` is injectable for tests.
   */
  step(budgetMs: number, now: () => number = () => performance.now()): boolean {
    const start = now();
    do {
      if (!this.stepOne()) break;
    } while (now() - start < budgetMs);
    return this.finished;
  }
}

/** The ratio with the largest median node count. */
export function hardestRatio(results: RatioSample[]): number {
  let best = results[0];
  for (const r of results) if (r.medianNodes > best.medianNodes) best = r;
  return best.alpha;
}
