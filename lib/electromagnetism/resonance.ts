/** Two tuned circuits that share some of their flux: energy crossing a gap between coils. */

export interface Pair {
  /** Natural angular frequencies, loss rates (R/L) and coupling k = M/√(L₁L₂). */
  w1: number;
  w2: number;
  g1: number;
  g2: number;
  k: number;
}
/** q₁, i₁, q₂, i₂ scaled so that energy = ½(i₁² + i₂² + 2k i₁ i₂ + ω₁²q₁² + ω₂²q₂²). */
export type PairState = [number, number, number, number];

function slope(p: Pair, s: PairState, drive: number): PairState {
  const f1 = -p.w1 * p.w1 * s[0] - p.g1 * s[1] + drive;
  const f2 = -p.w2 * p.w2 * s[2] - p.g2 * s[3];
  const d = 1 - p.k * p.k;
  return [s[1], (f1 - p.k * f2) / d, s[3], (f2 - p.k * f1) / d];
}
export function stepPair(p: Pair, s: PairState, dt: number, drive: (t: number) => number, t: number): PairState {
  const go = (a: PairState, h: number): PairState => [s[0] + h * a[0], s[1] + h * a[1], s[2] + h * a[2], s[3] + h * a[3]];
  const k1 = slope(p, s, drive(t));
  const k2 = slope(p, go(k1, dt / 2), drive(t + dt / 2));
  const k3 = slope(p, go(k2, dt / 2), drive(t + dt / 2));
  const k4 = slope(p, go(k3, dt), drive(t + dt));
  return [0, 1, 2, 3].map((i) => s[i] + (dt * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])) / 6) as PairState;
}
export const pairEnergy = (p: Pair, s: PairState): [number, number] => [0.5 * (s[1] * s[1] + p.w1 * p.w1 * s[0] * s[0]), 0.5 * (s[3] * s[3] + p.w2 * p.w2 * s[2] * s[2])];

/** Share of the power fed into the first circuit that reaches the second's load, when `load` of g2 is the load and the rest is loss. */
export function linkEfficiency(p: Pair, w: number, load: number): number {
  // Second circuit reflects a loss (ωk)²ω²... into the first; only the ratio of the two losses matters.
  const x2 = w - (p.w2 * p.w2) / w;
  const reflected = (w * w * p.k * p.k * p.g2) / (p.g2 * p.g2 + x2 * x2);
  const share = reflected / (reflected + p.g1);
  return Number.isFinite(share) ? share * load : 0;
}
/** The two frequencies of a matched lossless pair: ω/√(1 ± k). */
export const splitPair = (w: number, k: number): [number, number] => [w / Math.sqrt(1 + k), w / Math.sqrt(1 - k)];
