/**
 * Multi-armed bandits: Bernoulli environments, the classic learners (greedy,
 * ε-greedy, UCB1, Thompson sampling, gradient bandit), a chunkable experiment
 * runner that averages regret curves over many runs, and the Lai–Robbins
 * lower bound.
 *
 * Regret throughout is the *pseudo-regret*: after t pulls it is
 * t·p* − Σ p(aₛ), the expected reward lost by the arms actually chosen,
 * computed from the true rates. It does not depend on the luck of the draws,
 * only on the choices, so averaged curves are smooth.
 */

import { type Rng, argmax, mulberry32, randInt, sampleBeta, softmax, sampleCategorical, shuffle } from './random';

// ---------------------------------------------------------------------------
// Environments

/** A row of Bernoulli arms: arm i pays 1 with probability probs[i], else 0. */
export class BernoulliBandit {
  readonly probs: number[];
  readonly best: number;
  readonly bestArm: number;

  constructor(probs: readonly number[]) {
    if (!probs.length) throw new Error('a bandit needs at least one arm');
    this.probs = [...probs];
    this.bestArm = argmax(this.probs);
    this.best = this.probs[this.bestArm];
  }

  get k(): number {
    return this.probs.length;
  }

  /** Pull an arm: 1 with probability probs[arm], else 0. */
  pull(arm: number, rng: Rng): number {
    return rng() < this.probs[arm] ? 1 : 0;
  }

  /** Gap Δᵢ = p* − pᵢ, the expected regret of one pull of arm i. */
  gap(arm: number): number {
    return this.best - this.probs[arm];
  }
}

export type Difficulty = 'easy' | 'medium' | 'hard';

/**
 * Draw k payout rates with a unique best arm.
 *  - easy:   rates spread evenly over [0.1, 0.9] (gaps of at least 0.8 / (k − 1));
 *  - medium: best in [0.6, 0.8], the rest 0.05–0.35 below it;
 *  - hard:   best in [0.45, 0.65], the rest 0.02–0.12 below it.
 * Rates are rounded to two decimals, and the best arm's position is random.
 */
export function makeArms(k: number, difficulty: Difficulty, rng: Rng): number[] {
  const r2 = (x: number) => Math.round(x * 100) / 100;
  if (difficulty === 'easy') {
    const rates = Array.from({ length: k }, (_, i) => r2(k === 1 ? 0.5 : 0.1 + (0.8 * i) / (k - 1)));
    return shuffle(rng, rates);
  }
  const [lo, hi, gapLo, gapHi] = difficulty === 'medium' ? [0.6, 0.8, 0.05, 0.35] : [0.45, 0.65, 0.02, 0.12];
  const best = r2(lo + rng() * (hi - lo));
  const rates = [best];
  for (let i = 1; i < k; i++) rates.push(r2(best - gapLo - rng() * (gapHi - gapLo)));
  return shuffle(rng, rates);
}

// ---------------------------------------------------------------------------
// Agents

/** What every bandit learner exposes: choose, learn, and inspectable state. */
export interface BanditAgent {
  readonly kind: AgentKind;
  readonly k: number;
  /** Pulls of each arm so far. */
  readonly counts: Float64Array;
  /** Total reward from each arm so far. */
  readonly sums: Float64Array;
  /** Total pulls so far. */
  t: number;
  select(rng: Rng): number;
  update(arm: number, reward: number): void;
  reset(): void;
}

type AgentKind = 'greedy' | 'epsilonGreedy' | 'ucb' | 'thompson' | 'gradient';

abstract class CountingAgent implements BanditAgent {
  abstract readonly kind: AgentKind;
  readonly k: number;
  readonly counts: Float64Array;
  readonly sums: Float64Array;
  t = 0;

  constructor(k: number) {
    this.k = k;
    this.counts = new Float64Array(k);
    this.sums = new Float64Array(k);
  }

  abstract select(rng: Rng): number;

  update(arm: number, reward: number): void {
    this.counts[arm] += 1;
    this.sums[arm] += reward;
    this.t += 1;
  }

  reset(): void {
    this.counts.fill(0);
    this.sums.fill(0);
    this.t = 0;
  }

  /** Sample mean of each arm (0 for arms never pulled). */
  means(): number[] {
    return Array.from(this.counts, (n, i) => (n > 0 ? this.sums[i] / n : 0));
  }

  /** An arm not yet pulled, chosen at random, or −1 if every arm has been tried. */
  protected untried(rng: Rng): number {
    let pick = -1;
    let seen = 0;
    for (let i = 0; i < this.k; i++) {
      if (this.counts[i] === 0) {
        seen++;
        if (rng() * seen < 1) pick = i;
      }
    }
    return pick;
  }

  protected greedyArm(rng: Rng): number {
    return argmax(this.means(), rng);
  }
}

/** Pure greedy: try each arm once, then always pull the best-looking arm. */
export class GreedyAgent extends CountingAgent {
  readonly kind = 'greedy' as const;

  select(rng: Rng): number {
    const u = this.untried(rng);
    return u >= 0 ? u : this.greedyArm(rng);
  }
}

/**
 * ε-greedy: try each arm once, then with probability ε pull a uniformly random
 * arm and otherwise the best-looking one. With `decay`, ε at pull t is
 * min(ε, decay / t), so exploration fades.
 */
export class EpsilonGreedyAgent extends CountingAgent {
  readonly kind = 'epsilonGreedy' as const;
  epsilon: number;
  decay: number | null;

  constructor(k: number, epsilon = 0.1, decay: number | null = null) {
    super(k);
    this.epsilon = epsilon;
    this.decay = decay;
  }

  currentEpsilon(): number {
    return this.decay === null ? this.epsilon : Math.min(this.epsilon, this.decay / Math.max(1, this.t));
  }

  select(rng: Rng): number {
    const u = this.untried(rng);
    if (u >= 0) return u;
    if (rng() < this.currentEpsilon()) return randInt(rng, this.k);
    return this.greedyArm(rng);
  }
}

/** UCB1 (Auer, Cesa-Bianchi and Fischer 2002): pull the arm maximising x̄ᵢ + c·√(2 ln t / nᵢ). */
export class UCBAgent extends CountingAgent {
  readonly kind = 'ucb' as const;
  c: number;

  constructor(k: number, c = 1) {
    super(k);
    this.c = c;
  }

  /** Exploration bonus c·√(2 ln t / nᵢ) (∞ for an untried arm). */
  bonus(arm: number): number {
    const n = this.counts[arm];
    if (n === 0) return Infinity;
    return this.c * Math.sqrt((2 * Math.log(Math.max(1, this.t))) / n);
  }

  /** The UCB index of every arm. */
  indices(): number[] {
    const m = this.means();
    return m.map((x, i) => x + this.bonus(i));
  }

  select(rng: Rng): number {
    const u = this.untried(rng);
    return u >= 0 ? u : argmax(this.indices(), rng);
  }
}

/**
 * Thompson sampling with a Beta(1, 1) prior on each Bernoulli rate: draw one
 * rate from each posterior Beta(1 + wins, 1 + losses) and pull the largest.
 */
export class ThompsonAgent extends CountingAgent {
  readonly kind = 'thompson' as const;
  readonly priorA: number;
  readonly priorB: number;
  /** The samples drawn at the last select(), for display. */
  readonly lastSamples: Float64Array;

  constructor(k: number, priorA = 1, priorB = 1) {
    super(k);
    this.priorA = priorA;
    this.priorB = priorB;
    this.lastSamples = new Float64Array(k);
  }

  /** Posterior α for each arm: prior + wins. */
  alpha(arm: number): number {
    return this.priorA + this.sums[arm];
  }

  /** Posterior β for each arm: prior + losses. */
  beta(arm: number): number {
    return this.priorB + this.counts[arm] - this.sums[arm];
  }

  posteriors(): { a: number; b: number }[] {
    return Array.from({ length: this.k }, (_, i) => ({ a: this.alpha(i), b: this.beta(i) }));
  }

  select(rng: Rng): number {
    for (let i = 0; i < this.k; i++) this.lastSamples[i] = sampleBeta(rng, this.alpha(i), this.beta(i));
    return argmax(this.lastSamples, rng);
  }
}

/**
 * Gradient bandit (Sutton and Barto §2.8): softmax over preferences Hᵢ,
 * updated by Hᵢ ← Hᵢ + α(r − r̄)(1[i = a] − πᵢ) with a running-average baseline r̄.
 */
export class GradientBanditAgent extends CountingAgent {
  readonly kind = 'gradient' as const;
  readonly prefs: Float64Array;
  stepSize: number;
  baseline = 0;

  constructor(k: number, stepSize = 0.1) {
    super(k);
    this.prefs = new Float64Array(k);
    this.stepSize = stepSize;
  }

  policy(): number[] {
    return softmax(this.prefs);
  }

  select(rng: Rng): number {
    return sampleCategorical(rng, this.policy());
  }

  update(arm: number, reward: number): void {
    const pi = this.policy();
    super.update(arm, reward);
    this.baseline += (reward - this.baseline) / this.t;
    const adv = reward - this.baseline;
    for (let i = 0; i < this.k; i++) this.prefs[i] += this.stepSize * adv * ((i === arm ? 1 : 0) - pi[i]);
  }

  reset(): void {
    super.reset();
    this.prefs.fill(0);
    this.baseline = 0;
  }
}

/** A serialisable description of a learner, for experiments and UI. */
export type MethodSpec =
  | { kind: 'greedy' }
  | { kind: 'epsilonGreedy'; epsilon: number; decay?: number | null }
  | { kind: 'ucb'; c?: number }
  | { kind: 'thompson' }
  | { kind: 'gradient'; stepSize?: number };

export function createAgent(spec: MethodSpec, k: number): BanditAgent {
  switch (spec.kind) {
    case 'greedy':
      return new GreedyAgent(k);
    case 'epsilonGreedy':
      return new EpsilonGreedyAgent(k, spec.epsilon, spec.decay ?? null);
    case 'ucb':
      return new UCBAgent(k, spec.c ?? 1);
    case 'thompson':
      return new ThompsonAgent(k);
    case 'gradient':
      return new GradientBanditAgent(k, spec.stepSize ?? 0.1);
  }
}

// ---------------------------------------------------------------------------
// Running

/** Play `steps` pulls, returning the cumulative pseudo-regret after each pull. */
export function runAgent(agent: BanditAgent, bandit: BernoulliBandit, steps: number, rng: Rng): Float64Array {
  const regret = new Float64Array(steps);
  let total = 0;
  for (let s = 0; s < steps; s++) {
    const arm = agent.select(rng);
    agent.update(arm, bandit.pull(arm, rng));
    total += bandit.gap(arm);
    regret[s] = total;
  }
  return regret;
}

/** Mix two integers into a 32-bit seed. */
function mixSeed(a: number, b: number): number {
  let h = (Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be59b, 0xc2b2ae35)) >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d) >>> 0;
  h ^= h >>> 15;
  return h >>> 0;
}

export interface ExperimentConfig {
  /** The fixed true rates, shared by every run. */
  probs: number[];
  horizon: number;
  runs: number;
  methods: MethodSpec[];
  seed: number;
}

/**
 * Average regret curves over many independent runs, resumable in time slices.
 * Every run plays the same fixed arms (config.probs) with fresh random seeds,
 * and each method gets its own random stream per run. Call step(budgetMs)
 * repeatedly until it returns false.
 */
export class RegretExperiment {
  readonly config: ExperimentConfig;
  readonly bandit: BernoulliBandit;
  /** Per method: Σ over completed runs of cumulative regret after t + 1 pulls. */
  readonly regretSum: Float64Array[];
  /** Per method: number of completed runs whose pull t + 1 was the best arm. */
  readonly bestSum: Float64Array[];
  /** Completed runs (all methods). */
  runsDone = 0;

  constructor(config: ExperimentConfig) {
    this.config = config;
    this.bandit = new BernoulliBandit(config.probs);
    this.regretSum = config.methods.map(() => new Float64Array(config.horizon));
    this.bestSum = config.methods.map(() => new Float64Array(config.horizon));
  }

  get finished(): boolean {
    return this.runsDone >= this.config.runs;
  }

  /** Complete one more run of every method. */
  runOnce(): void {
    if (this.finished) return;
    const { horizon, methods, seed } = this.config;
    const { bandit } = this;
    const k = bandit.k;
    const r = this.runsDone;
    for (let m = 0; m < methods.length; m++) {
      const rng = mulberry32(mixSeed(mixSeed(seed, r), m));
      const agent = createAgent(methods[m], k);
      const reg = this.regretSum[m];
      const best = this.bestSum[m];
      let total = 0;
      for (let s = 0; s < horizon; s++) {
        const arm = agent.select(rng);
        agent.update(arm, bandit.pull(arm, rng));
        total += bandit.gap(arm);
        reg[s] += total;
        if (arm === bandit.bestArm) best[s] += 1;
      }
    }
    this.runsDone++;
  }

  /** Run for about `budgetMs` milliseconds; returns false once every run is done. */
  step(budgetMs: number): boolean {
    const start = performance.now();
    while (!this.finished) {
      this.runOnce();
      if (performance.now() - start >= budgetMs) break;
    }
    return !this.finished;
  }

  /** Mean cumulative regret after t pulls (1-based) for method m, over completed runs. */
  meanRegret(m: number, t: number): number {
    return this.runsDone ? this.regretSum[m][t - 1] / this.runsDone : NaN;
  }

  /** Fraction of runs that pulled the best arm at pull t (1-based) for method m. */
  bestFraction(m: number, t: number): number {
    return this.runsDone ? this.bestSum[m][t - 1] / this.runsDone : NaN;
  }
}

// ---------------------------------------------------------------------------
// Theory

/** Kullback–Leibler divergence KL(Bern(p) ‖ Bern(q)) in nats. */
export function klBernoulli(p: number, q: number): number {
  const eps = 1e-12;
  const qq = Math.min(1 - eps, Math.max(eps, q));
  let kl = 0;
  if (p > 0) kl += p * Math.log(p / qq);
  if (p < 1) kl += (1 - p) * Math.log((1 - p) / (1 - qq));
  return kl;
}

/** The Lai–Robbins constant Σ over suboptimal arms of Δᵢ / KL(pᵢ ‖ p*). */
export function laiRobbinsConstant(probs: readonly number[]): number {
  const best = Math.max(...probs);
  let c = 0;
  for (const p of probs) if (p < best) c += (best - p) / klBernoulli(p, best);
  return c;
}

/** The Lai–Robbins asymptotic lower bound on regret after t pulls: constant · ln t. */
export function laiRobbinsBound(probs: readonly number[], t: number): number {
  return laiRobbinsConstant(probs) * Math.log(Math.max(1, t));
}

/** Regret of choosing uniformly at random for t pulls: t · mean gap (a linear baseline). */
export function uniformRegret(probs: readonly number[], t: number): number {
  const best = Math.max(...probs);
  const meanGap = probs.reduce((s, p) => s + (best - p), 0) / probs.length;
  return t * meanGap;
}

/**
 * Monte Carlo estimate of the probability that Thompson sampling picks each
 * arm next, i.e. the posterior probability that each arm is the best.
 */
export function thompsonPickProbabilities(
  posteriors: readonly { a: number; b: number }[],
  samples: number,
  rng: Rng
): number[] {
  const wins = new Array<number>(posteriors.length).fill(0);
  const draw = new Float64Array(posteriors.length);
  for (let s = 0; s < samples; s++) {
    for (let i = 0; i < posteriors.length; i++) draw[i] = sampleBeta(rng, posteriors[i].a, posteriors[i].b);
    wins[argmax(draw, rng)] += 1;
  }
  return wins.map((w) => w / samples);
}

/** log Γ(x) for x > 0 (Lanczos approximation). */
function logGamma(x: number): number {
  const g = 7;
  const c = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
    12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
  ];
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - logGamma(1 - x);
  x -= 1;
  let a = c[0];
  const t = x + g + 0.5;
  for (let i = 1; i < g + 2; i++) a += c[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}

/** Beta(a, b) probability density at x. */
export function betaPdf(x: number, a: number, b: number): number {
  if (x <= 0 || x >= 1) {
    if (x === 0 && a === 1) return b;
    if (x === 1 && b === 1) return a;
    return 0;
  }
  const logB = logGamma(a) + logGamma(b) - logGamma(a + b);
  return Math.exp((a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x) - logB);
}
