/**
 * The force a prescribed flow needs. Given any smooth velocity field u(x, t), setting
 * f = ∂u/∂t + (u·∇)u − νΔu + ∇p makes u a solution of the forced equations, so a theorem about
 * forced blow-up is a theorem about how well-behaved f can be kept. This computes the force for the
 * simplest concentrating flow: a 2D Gaussian vortex whose core shrinks, ω(x, t) = (λ²/π) e^{−λ²|x|²}
 * with λ(t) = (T − t)^{−γ}. A radial vortex has (u·∇)ω = 0, so in vorticity form the force must
 * supply g = curl f = ∂ω/∂t − νΔω, which is computed exactly below.
 */

/** λ(t) = (T − t)^{−γ} and its derivative. */
function scale(gamma: number, T: number, t: number): { lambda: number; rate: number } {
  const s = Math.max(1e-300, T - t);
  return { lambda: s ** -gamma, rate: gamma * s ** (-gamma - 1) };
}

/** g(r, t) = ∂ω/∂t − νΔω for the shrinking Gaussian vortex. */
export function forcingCurl(r: number, t: number, gamma: number, nu: number, T = 1): number {
  const { lambda: L, rate } = scale(gamma, T, t);
  const e = Math.exp(-L * L * r * r);
  const dOmegaDLambda = ((2 * L) / Math.PI) * (1 - L * L * r * r) * e;
  const lap = ((L * L) / Math.PI) * (4 * L ** 4 * r * r - 4 * L * L) * e;
  return rate * dOmegaDLambda - nu * lap;
}

/** The size of the required curl of the force at time t: max |g| and the L² norm (∫g² dA)^{1/2}. */
export function forcingNorms(t: number, gamma: number, nu: number, T = 1): { max: number; l2: number; peakVorticity: number } {
  const { lambda } = scale(gamma, T, t);
  const R = 6 / lambda;
  const steps = 2000;
  let max = 0;
  let l2 = 0;
  for (let i = 0; i < steps; i++) {
    const r = ((i + 0.5) * R) / steps;
    const g = forcingCurl(r, t, gamma, nu, T);
    max = Math.max(max, Math.abs(g));
    l2 += g * g * 2 * Math.PI * r * (R / steps);
  }
  return { max, l2: Math.sqrt(l2), peakVorticity: (lambda * lambda) / Math.PI };
}
