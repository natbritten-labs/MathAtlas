/**
 * Scaling laws: the loss of a language model as a function of its size and its training data.
 * Hoffmann et al. ("Training Compute-Optimal Large Language Models", 2022, the Chinchilla paper)
 * fitted L(N, D) = E + A/N^α + B/D^β, with N parameters and D training tokens. Besiroglu, Erdil,
 * Barnett and You ("Chinchilla Scaling: A Replication Attempt", Epoch AI, 2024) refitted the
 * same form to data reconstructed from the paper's figures and found different constants.
 * Losses are in nats per token on the authors' own text data; they are not comparable across
 * datasets or tokenisers.
 */

export interface ScalingFit {
  label: string;
  E: number;
  A: number;
  B: number;
  alpha: number;
  beta: number;
}

/** Hoffmann et al. 2022, approach 3, as rounded in the paper. */
export const HOFFMANN_2022: ScalingFit = { label: 'Hoffmann et al. 2022', E: 1.69, A: 406.4, B: 410.7, alpha: 0.34, beta: 0.28 };

/** Besiroglu et al. 2024, table 1. */
export const BESIROGLU_2024: ScalingFit = { label: 'Besiroglu et al. 2024', E: 1.8172, A: 482.01, B: 2085.43, alpha: 0.3478, beta: 0.3658 };

export function scalingLoss(f: ScalingFit, N: number, D: number): number {
  return f.E + f.A / Math.pow(N, f.alpha) + f.B / Math.pow(D, f.beta);
}

/**
 * The split of a compute budget C ≈ 6ND floating-point operations (the usual estimate for
 * training a transformer) between parameters and tokens that minimises the fitted loss:
 * N = G (C/6)^(β/(α+β)), D = (C/6)/N, with G = (αA / βB)^(1/(α+β)).
 */
export function computeOptimal(f: ScalingFit, C: number): { N: number; D: number; loss: number } {
  const G = Math.pow((f.alpha * f.A) / (f.beta * f.B), 1 / (f.alpha + f.beta));
  const N = G * Math.pow(C / 6, f.beta / (f.alpha + f.beta));
  const D = C / 6 / N;
  return { N, D, loss: scalingLoss(f, N, D) };
}
