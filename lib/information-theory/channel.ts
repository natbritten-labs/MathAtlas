/**
 * Discrete memoryless channel models for Shannon's noisy-channel coding theorem.
 *
 * For a binary symmetric channel (BSC) with crossover probability p,
 * each bit is independently flipped with probability p; the capacity is
 *   C(p) = 1 − H(p)   bits per channel use,
 * where H is the binary entropy function. Capacity drops to 0 only at
 * p = 1/2 (perfectly noisy), is symmetric around 1/2, and is achieved by
 * a uniform input distribution.
 *
 * For a binary erasure channel (BEC) with erasure probability ε,
 * each bit either arrives intact (probability 1 − ε) or is erased — replaced
 * with a known "?" symbol (probability ε). The capacity is
 *   C(ε) = 1 − ε     bits per channel use,
 * a clean linear drop. Erasures are gentler than flips because the receiver
 * knows which bits are missing.
 *
 * General formulation: capacity is the maximum mutual information between
 * input X and output Y over choices of input distribution P(X):
 *   C = max_{P(X)} I(X;Y).
 */
import { binaryEntropy, type EntropyUnit, unitBase } from './entropy';

/**
 * Capacity of the binary symmetric channel: C = 1 − H(p).
 * Symmetric around p = 1/2, where it dips to 0. At p = 0 or p = 1 the
 * channel is noiseless (the receiver can invert at p = 1) and C = 1.
 */
export function bscCapacity(p: number, unit: EntropyUnit = 'bits'): number {
  const clamped = Math.max(0, Math.min(1, p));
  // Maximum entropy in the chosen units is log_b(2) = 1 bit, log(2) nats, etc.
  const max = Math.log(2) / Math.log(unitBase(unit));
  return Math.max(0, max - binaryEntropy(clamped, unit));
}

/**
 * Capacity of the binary erasure channel: C = 1 − ε.
 * A linear, geometric drop: half the bits gone means half the capacity left.
 */
export function becCapacity(eps: number, unit: EntropyUnit = 'bits'): number {
  const clamped = Math.max(0, Math.min(1, eps));
  const max = Math.log(2) / Math.log(unitBase(unit));
  return max * (1 - clamped);
}

/**
 * Mulberry32 — a tiny seedable 32-bit PRNG.
 * Returns a function that yields pseudo-random floats in [0, 1).
 * Used to make channel simulations reproducible across renders.
 */
function makeRng(seed: number): () => number {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type BscBit = 0 | 1;
type BecSymbol = 0 | 1 | -1; // -1 represents an erasure '?'

/**
 * Generate a deterministic input bit stream from a seed.
 * Uses a uniform Bernoulli(1/2) source, which is the capacity-achieving input
 * distribution for both BSC and BEC.
 */
export function generateBitStream(n: number, seed: number): BscBit[] {
  const rng = makeRng(seed);
  const out = new Array(n) as BscBit[];
  for (let i = 0; i < n; i++) out[i] = rng() < 0.5 ? 0 : 1;
  return out;
}

/**
 * Simulate transmission through a binary symmetric channel.
 * Returns the noise pattern (1 = flip occurred) and the received bits.
 */
export function simulateBSC(
  input: BscBit[],
  p: number,
  seed: number
): { noise: BscBit[]; output: BscBit[]; flips: number } {
  const rng = makeRng(seed);
  const n = input.length;
  const noise = new Array(n) as BscBit[];
  const output = new Array(n) as BscBit[];
  let flips = 0;
  for (let i = 0; i < n; i++) {
    const flip = rng() < p ? 1 : 0;
    noise[i] = flip as BscBit;
    output[i] = (input[i] ^ flip) as BscBit;
    if (flip) flips++;
  }
  return { noise, output, flips };
}

/**
 * Simulate transmission through a binary erasure channel.
 * Returns the erasure mask (1 = erased) and the output stream
 * with -1 for any erased symbol.
 */
export function simulateBEC(
  input: BscBit[],
  eps: number,
  seed: number
): { erasures: BscBit[]; output: BecSymbol[]; erased: number } {
  const rng = makeRng(seed);
  const n = input.length;
  const erasures = new Array(n) as BscBit[];
  const output = new Array(n) as BecSymbol[];
  let erased = 0;
  for (let i = 0; i < n; i++) {
    const isErased = rng() < eps ? 1 : 0;
    erasures[i] = isErased as BscBit;
    output[i] = isErased ? -1 : input[i];
    if (isErased) erased++;
  }
  return { erasures, output, erased };
}
