/**
 * Tools for the partial-regularity and blow-up-criterion lessons.
 *
 * - Parabolic box counting: space-time is measured with cylinders Q_r of radius r in space and
 *   duration r² in time, the shape Navier–Stokes scaling respects. A segment in space has
 *   parabolic dimension 1, a segment in time has dimension 2 (it takes r⁻² cylinders to cover it).
 *   Caffarelli, Kohn and Nirenberg (1982) proved that the possible singular set has zero
 *   one-dimensional parabolic Hausdorff measure.
 * - The Beale–Kato–Majda integral ∫₀ᵀ ‖ω(t)‖_∞ dt for model growth rates ‖ω‖_∞ = (T − t)^{−β}.
 * - The CKN scaled dissipation r⁻¹ ∫∫_{Q_r} |∇u|² for model self-similar concentrations.
 */

export interface SpaceTimePoint {
  x: number;
  t: number;
}

export type CandidateSet = 'point' | 'time-segment' | 'space-segment' | 'parabola' | 'cantor-time' | 'cantor-space';

/** Sample a candidate singular set in (x, t) ∈ [0, 1]² with many points. */
export function candidateSet(kind: CandidateSet, depth = 12): SpaceTimePoint[] {
  const pts: SpaceTimePoint[] = [];
  const M = 20_000;
  switch (kind) {
    case 'point':
      pts.push({ x: 0.5, t: 0.5 });
      break;
    case 'time-segment':
      for (let i = 0; i <= M; i++) pts.push({ x: 0.5, t: 0.2 + (0.6 * i) / M });
      break;
    case 'space-segment':
      for (let i = 0; i <= M; i++) pts.push({ x: 0.2 + (0.6 * i) / M, t: 0.5 });
      break;
    case 'parabola':
      // A curve x = √t: a singularity that moves, slowing down.
      for (let i = 0; i <= M; i++) {
        const t = 0.05 + (0.9 * i) / M;
        pts.push({ x: Math.sqrt(t) * 0.9, t });
      }
      break;
    case 'cantor-time':
    case 'cantor-space': {
      // Middle-thirds Cantor set, to `depth` levels, placed along one axis.
      let ends = [0];
      let len = 1;
      for (let k = 0; k < depth; k++) {
        len /= 3;
        ends = ends.flatMap((a) => [a, a + 2 * len]);
      }
      for (const a of ends) {
        const v = 0.1 + 0.8 * (a + len / 2);
        pts.push(kind === 'cantor-time' ? { x: 0.5, t: v } : { x: v, t: 0.5 });
      }
      break;
    }
  }
  return pts;
}

/**
 * Count the parabolic boxes of side r in x and r² in t that meet the set, for each r.
 * Boxes, not cylinders, but the counts differ only by a constant factor.
 */
export function parabolicCounts(points: readonly SpaceTimePoint[], radii: readonly number[]): number[] {
  return radii.map((r) => {
    const seen = new Set<string>();
    const dt = r * r;
    for (const p of points) seen.add(`${Math.floor(p.x / r)},${Math.floor(p.t / dt)}`);
    return seen.size;
  });
}

/** The box-counting dimension: the slope of log N(r) against log(1/r), fitted by least squares. */
export function boxDimension(radii: readonly number[], counts: readonly number[]): number {
  const xs = radii.map((r) => Math.log(1 / r));
  const ys = counts.map((c) => Math.log(c));
  const m = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / m;
  const my = ys.reduce((a, b) => a + b, 0) / m;
  let num = 0;
  let den = 0;
  for (let i = 0; i < m; i++) {
    num += (xs[i] - mx) * (ys[i] - my);
    den += (xs[i] - mx) ** 2;
  }
  return den > 0 ? num / den : NaN;
}

/** Radii 2⁻ᵏ for k = from..to, the scales used for box counting. */
export function dyadicRadii(from = 2, to = 7): number[] {
  return Array.from({ length: to - from + 1 }, (_, i) => 2 ** -(from + i));
}

/**
 * The BKM integral ∫₀^{t} (T − s)^{−β} ds of a model vorticity growth ‖ω‖_∞ = (T − s)^{−β}. It stays
 * bounded as t → T when β < 1 (so BKM rules that rate out as a blow-up) and diverges when β ≥ 1.
 */
export function bkmIntegral(beta: number, T: number, t: number): number {
  const s = Math.min(t, T);
  if (s >= T) return beta >= 1 ? Infinity : T ** (1 - beta) / (1 - beta);
  if (Math.abs(beta - 1) < 1e-12) return Math.log(T / (T - s));
  return (T ** (1 - beta) - (T - s) ** (1 - beta)) / (1 - beta);
}

/** The trapezoid-rule integral of samples (t, value): the BKM integral of a measured history. */
export function trapezoid(samples: readonly { t: number; value: number }[]): number {
  let s = 0;
  for (let i = 1; i < samples.length; i++) s += ((samples[i].t - samples[i - 1].t) * (samples[i].value + samples[i - 1].value)) / 2;
  return s;
}

/**
 * The CKN quantity r⁻¹ ∫∫_{Q_r} |∇u|² dx dt, with Q_r = {|x| < r, T − r² < t < T}, for the model
 * concentration u(x, t) = λ(t) U(λ(t) x) in 3D with λ = (T − t)^{−γ} and U a fixed profile whose
 * gradient energy inside radius ρ is G(ρ) = G∞(1 − e^{−ρ²}) (a smooth profile, normalised to G∞ = 1).
 * Then ∫_{|x|<r} |∇u|² dx = λ G(λr), and the time integral is done by quadrature in s = T − t.
 *
 * γ = ½ is the Navier–Stokes scaling: the quantity is the same at every r. γ < ½ makes it vanish as
 * r → 0 (no singularity); γ > ½ makes it grow.
 */
export function scaledDissipation(gamma: number, r: number, steps = 4000): number {
  const G = (rho: number) => 1 - Math.exp(-rho * rho);
  // ∫₀^{r²} s^{−γ} G(s^{−γ} r) ds, with s = r² σ^{1/(1−γ)} to tame the endpoint (γ < 1).
  const g = Math.min(0.95, Math.max(0, gamma));
  const p = 1 / (1 - g);
  let sum = 0;
  for (let i = 0; i < steps; i++) {
    const sigma = (i + 0.5) / steps;
    const s = r * r * sigma ** p;
    const ds = r * r * p * sigma ** (p - 1) / steps;
    sum += s ** -g * G(s ** -g * r) * ds;
  }
  return sum / r;
}
