/**
 * Superpositions that leak. A wave made of two packets, or a spin in two states at once in the sense
 * of a sum, keeps its interference only while nothing else records which one it is.
 */

/** Two packets of spread σ at ±a (nm), added with relative phase φ. */
export interface Cat {
  a: number;
  sigma: number;
  phase: number;
}

/** Norm of the sum of the two packets, each of which is normalised. */
const catNorm = ({ a, sigma, phase }: Cat) => 2 * (1 + Math.cos(phase) * Math.exp((-a * a) / (2 * sigma * sigma)));

/**
 * ρ(x, x′) for the cat after scattering has carried off information: each entry is multiplied by
 * exp(−D(x − x′)²), where D = Λt (E. Joos and H. D. Zeh, 1985). Returned as [re, im].
 */
export function catMatrix(c: Cat, D: number, x: number, y: number): [number, number] {
  const g = (u: number, s: number) => Math.exp(-((u - s * c.a) ** 2) / (4 * c.sigma ** 2)) / ((2 * Math.PI) ** 0.25 * Math.sqrt(c.sigma));
  const f = Math.exp(-D * (x - y) ** 2) / catNorm(c);
  const [px, mx, py, my] = [g(x, 1), g(x, -1), g(y, 1), g(y, -1)];
  // ψ = g₋ + e^{iφ} g₊
  return [f * (px * py + mx * my + Math.cos(c.phase) * (px * my + mx * py)), f * Math.sin(c.phase) * (px * my - mx * py)];
}

/**
 * Wigner's function of the same state, W(x, k) = (1/2π)∫ρ(x + y/2, x − y/2)e^(−iky)dy, in closed form.
 * It is negative somewhere only while the superposition can still interfere.
 */
export function catWigner(c: Cat, D: number, x: number, k: number): number {
  const s2 = c.sigma * c.sigma;
  const A = 1 / (8 * s2) + D;
  const front = Math.sqrt(Math.PI / A) / (2 * Math.PI) / (Math.sqrt(2 * Math.PI) * c.sigma) / catNorm(c);
  const lobe = (m: number) => Math.exp(-((x - m) ** 2) / (2 * s2) - (k * k) / (4 * A));
  // Cross terms: centre 0, half separation d = a. Exponent of ∫: B²/4A − d²/2σ² with B = d/2σ² − ik.
  const cross = 2 * Math.exp(-(x * x) / (2 * s2) + ((c.a * c.a) / (4 * s2 * s2) - k * k) / (4 * A) - (c.a * c.a) / (2 * s2)) * Math.cos((k * c.a) / (4 * A * s2) - c.phase);
  return front * (lobe(c.a) + lobe(-c.a) + cross);
}

/** How strongly the two packets still interfere, 1 at first: exp(−D(2a)²). */
export const catContrast = (c: Cat, D: number) => Math.exp(-4 * D * c.a * c.a);

/** Distribution of wave number k: two packets make fringes under one Gaussian. */
export function catMomentum(c: Cat, D: number, k: number): number {
  // ∫W dx in closed form.
  const s2 = c.sigma * c.sigma;
  const A = 1 / (8 * s2) + D;
  const front = Math.sqrt(Math.PI / A) / (2 * Math.PI) / catNorm(c);
  return front * 2 * Math.exp((-k * k) / (4 * A)) * (1 + Math.exp((c.a * c.a) / (16 * s2 * s2 * A) - (c.a * c.a) / (2 * s2)) * Math.cos((k * c.a) / (4 * A * s2) - c.phase));
}

/**
 * Rates Λ for a dust particle 10⁻³ cm across, one of 10⁻⁵ cm and a molecule of 10⁻⁶ cm, at which surroundings carry off the position of an object (cm⁻² s⁻¹): the interference between
 * places Δx apart dies as exp(−ΛtΔx²). Estimates by E. Joos and H. D. Zeh, Z. Phys. B 59, 223 (1985), as
 * reprinted in E. Joos, quant-ph/9908008, and C. Kiefer, gr-qc/9906100.
 */
export const LOCALISATION: { place: string; dust: number; speck: number; molecule: number }[] = [
  { place: 'Cosmic background radiation', dust: 1e6, speck: 1e-6, molecule: 1e-12 },
  { place: 'Heat radiation at 300 K', dust: 1e19, speck: 1e12, molecule: 1e6 },
  { place: 'Sunlight on Earth', dust: 1e21, speck: 1e17, molecule: 1e13 },
  { place: 'Air', dust: 1e36, speck: 1e32, molecule: 1e30 },
  { place: 'Laboratory vacuum', dust: 1e23, speck: 1e19, molecule: 1e17 },
];

/** Time (s) for the interference between places `separation` nm apart to fall by a factor e. */
export const decoherenceTime = (rate: number, separation: number) => 1 / (rate * (separation * 1e-7) ** 2);

/**
 * One spin watched by many (W. H. Zurek, 1982). Each surrounding spin starts sideways and turns one
 * way if the first is up, the other way if it is down, at its own rate g. The interference left is
 * the overlap of the two records: Π cos(2gₖt).
 */
export function recordOverlap(rates: ArrayLike<number>, t: number): number {
  let r = 1;
  for (let i = 0; i < rates.length; i++) r *= Math.cos(2 * rates[i] * t);
  return r;
}

/**
 * The same from the full state of 2^(N+1) amplitudes, with the surroundings traced out: twice the
 * off-diagonal entry of the first spin's density matrix, for a first spin prepared sideways.
 */
export function overlapFromState(rates: ArrayLike<number>, t: number): number {
  const N = rates.length;
  const size = 2 ** N;
  let re = 0;
  let im = 0;
  for (let s = 0; s < size; s++) {
    let angle = 0;
    for (let k = 0; k < N; k++) angle += (s >> k) & 1 ? -rates[k] * t : rates[k] * t;
    // Amplitude of up is e^(−iθ)/√(2·2^N), of down e^(+iθ)/√(2·2^N).
    const u: [number, number] = [Math.cos(angle), -Math.sin(angle)];
    const d: [number, number] = [Math.cos(angle), Math.sin(angle)];
    re += u[0] * d[0] + u[1] * d[1];
    im += u[1] * d[0] - u[0] * d[1];
  }
  return Math.hypot(re, im) / size * Math.sign(re || 1);
}
