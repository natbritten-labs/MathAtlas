/**
 * Logistic regression: a linear score turned into a probability by the sigmoid, trained by
 * gradient descent on cross-entropy (log loss). Also the measures that separate a classifier's
 * accuracy from its calibration: reliability bins, expected calibration error, and temperature
 * scaling (Guo, Pleiss, Sun and Weinberger, "On Calibration of Modern Neural Networks", 2017).
 */

import { mulberry32, randn } from '@/lib/rl/random';
import type { LabeledPoint } from './datasets';

export const sigmoid = (z: number) => (z >= 0 ? 1 / (1 + Math.exp(-z)) : Math.exp(z) / (1 + Math.exp(z)));

/** −log σ(z) computed without overflow: log(1 + e^(−z)). */
export function softplusNeg(z: number): number {
  return z > 0 ? Math.log1p(Math.exp(-z)) : -z + Math.log1p(Math.exp(z));
}

export interface LogisticModel {
  w1: number;
  w2: number;
  b: number;
}

export const logit = (m: LogisticModel, x: number, y: number) => m.w1 * x + m.w2 * y + m.b;

/** Mean cross-entropy (in nats) plus (λ/2)|w|², with labels 0/1. */
export function logisticLoss(m: LogisticModel, data: readonly LabeledPoint[], lambda = 0): number {
  if (data.length === 0) return 0;
  let s = 0;
  for (const p of data) {
    const z = logit(m, p.x, p.y);
    s += p.label === 1 ? softplusNeg(z) : softplusNeg(-z);
  }
  return s / data.length + 0.5 * lambda * (m.w1 * m.w1 + m.w2 * m.w2);
}

/** Gradient of logisticLoss. For each point it is (σ(z) − label)·(x, y, 1): prediction minus truth. */
export function logisticGradient(m: LogisticModel, data: readonly LabeledPoint[], lambda = 0): LogisticModel {
  const g = { w1: 0, w2: 0, b: 0 };
  const n = Math.max(1, data.length);
  for (const p of data) {
    const r = sigmoid(logit(m, p.x, p.y)) - (p.label === 1 ? 1 : 0);
    g.w1 += (r * p.x) / n;
    g.w2 += (r * p.y) / n;
    g.b += r / n;
  }
  g.w1 += lambda * m.w1;
  g.w2 += lambda * m.w2;
  return g;
}

export function logisticStep(m: LogisticModel, data: readonly LabeledPoint[], lr: number, lambda = 0): LogisticModel {
  const g = logisticGradient(m, data, lambda);
  return { w1: m.w1 - lr * g.w1, w2: m.w2 - lr * g.w2, b: m.b - lr * g.b };
}

/** The squared-error alternative: loss (σ(z) − y)² and its derivative with respect to z. */
export function squaredOnSigmoid(z: number, label: 0 | 1): { loss: number; dz: number } {
  const s = sigmoid(z);
  return { loss: (s - label) ** 2, dz: 2 * (s - label) * s * (1 - s) };
}

/** Cross-entropy on the sigmoid: loss −log p(label) and its derivative σ(z) − label. */
export function crossEntropyOnSigmoid(z: number, label: 0 | 1): { loss: number; dz: number } {
  return { loss: label === 1 ? softplusNeg(z) : softplusNeg(-z), dz: sigmoid(z) - label };
}

/**
 * A two-class problem whose true probabilities are known exactly: class 1 points come from a
 * Gaussian at (+μ, 0), class 0 from one at (−μ, 0), both with standard deviation σ and equal
 * prior. Then P(class 1 | x, y) = σ(2μx/σ²).
 */
export function gaussianPair(n: number, mu: number, sd: number, seed: number): LabeledPoint[] {
  const rng = mulberry32(seed);
  const out: LabeledPoint[] = [];
  for (let i = 0; i < n; i++) {
    const label = i % 2;
    out.push({ x: (label ? mu : -mu) + sd * randn(rng), y: sd * randn(rng), label });
  }
  return out;
}

export const gaussianPairTruth = (mu: number, sd: number, x: number) => sigmoid((2 * mu * x) / (sd * sd));

export interface ReliabilityBin {
  lo: number;
  hi: number;
  count: number;
  /** Mean predicted probability of class 1 in the bin. */
  confidence: number;
  /** Fraction of class 1 in the bin. */
  frequency: number;
}

/** Group predictions into equal-width probability bins. */
export function reliability(probs: readonly number[], labels: readonly number[], bins = 10): ReliabilityBin[] {
  const out: ReliabilityBin[] = Array.from({ length: bins }, (_, i) => ({ lo: i / bins, hi: (i + 1) / bins, count: 0, confidence: 0, frequency: 0 }));
  probs.forEach((p, i) => {
    const k = Math.min(bins - 1, Math.max(0, Math.floor(p * bins)));
    out[k].count++;
    out[k].confidence += p;
    out[k].frequency += labels[i] === 1 ? 1 : 0;
  });
  for (const b of out) {
    if (b.count) {
      b.confidence /= b.count;
      b.frequency /= b.count;
    }
  }
  return out;
}

/** Expected calibration error: the count-weighted mean gap between confidence and frequency. */
export function expectedCalibrationError(bins: readonly ReliabilityBin[]): number {
  const n = bins.reduce((a, b) => a + b.count, 0);
  if (n === 0) return 0;
  return bins.reduce((a, b) => a + (b.count / n) * Math.abs(b.confidence - b.frequency), 0);
}

/** Mean log loss in bits of probabilities against 0/1 labels. */
export function logLossBits(probs: readonly number[], labels: readonly number[]): number {
  if (probs.length === 0) return 0;
  let s = 0;
  probs.forEach((p, i) => {
    const q = Math.min(1 - 1e-12, Math.max(1e-12, labels[i] === 1 ? p : 1 - p));
    s -= Math.log2(q);
  });
  return s / probs.length;
}
