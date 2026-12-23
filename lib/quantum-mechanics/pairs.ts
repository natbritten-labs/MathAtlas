/**
 * Two particles at once. A pair's wave function has two arguments, ψ(x₁, x₂). For particles that are
 * the same in every respect, swapping the arguments may change nothing but the sign: + for bosons,
 * − for fermions.
 */
import { HBAR_M } from './units';

export type Kind = 'different' | 'bosons' | 'fermions';
export const swapSign = (k: Kind) => (k === 'bosons' ? 1 : k === 'fermions' ? -1 : 0);

/** A free Gaussian packet at time t: centre x₀ + vt, starting spread σ, wave number k. Exact, normalised. */
export function freePacket(x: number, t: number, x0: number, sigma: number, k: number, mass = 1): [number, number] {
  // ψ = (2π)^(−1/4) (σ(1+iτ))^(−1/2) exp(−(u−vt)²/4σ²(1+iτ) + ik(u − vt/2)), τ = ħt/2mσ²
  const v = (HBAR_M * k) / mass;
  const tau = (HBAR_M * t) / (2 * mass * sigma * sigma);
  const d = x - x0 - v * t;
  const g = (d * d) / (4 * sigma * sigma * (1 + tau * tau));
  const amp = Math.exp(-g) / ((2 * Math.PI) ** 0.25 * Math.sqrt(sigma) * (1 + tau * tau) ** 0.25);
  const phase = g * tau - 0.5 * Math.atan(tau) + k * (x - x0) - (k * v * t) / 2;
  return [amp * Math.cos(phase), amp * Math.sin(phase)];
}

/**
 * |ψ(x₁, x₂)|² on a grid, first index x₁, from two one-particle waves given on that grid as
 * [re, im] arrays. Normalised to Σ|ψ|²·h² = 1.
 */
export function pairDensity(a: [Float64Array, Float64Array], b: [Float64Array, Float64Array], kind: Kind, h: number): Float64Array {
  const n = a[0].length;
  const s = swapSign(kind);
  const out = new Float64Array(n * n);
  let sum = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      let re = a[0][i] * b[0][j] - a[1][i] * b[1][j];
      let im = a[0][i] * b[1][j] + a[1][i] * b[0][j];
      if (s !== 0) {
        re += s * (b[0][i] * a[0][j] - b[1][i] * a[1][j]);
        im += s * (b[0][i] * a[1][j] + b[1][i] * a[0][j]);
      }
      const p = re * re + im * im;
      out[i * n + j] = p;
      sum += p;
    }
  }
  const f = sum > 0 ? 1 / (sum * h * h) : 0;
  for (let k = 0; k < out.length; k++) out[k] *= f;
  return out;
}

/** Chance that the two are found within `d` of one another. */
export function chanceClose(p: Float64Array, n: number, h: number, d: number): number {
  let s = 0;
  const w = Math.floor(d / h + 1e-9);
  for (let i = 0; i < n; i++) for (let j = Math.max(0, i - w); j <= Math.min(n - 1, i + w); j++) s += p[i * n + j];
  return s * h * h;
}

/**
 * Two particles meeting at a half-silvered mirror that lets a fraction T through, one from each side.
 * `sameness` is |⟨a|b⟩|², how alike they are in every other way (arrival time included).
 * Returns the chances of one leaving on each side, and of both on the same side.
 */
export function beamSplitter(T: number, kind: Kind, sameness: number): { apart: number; together: number } {
  const R = 1 - T;
  const apart = T * T + R * R - swapSign(kind) * 2 * T * R * sameness;
  return { apart, together: 1 - apart };
}

/** Sameness of two pulses of coherence time τ_c (σ of the amplitude's envelope, fs) arriving `delay` apart. */
export const pulseOverlap = (delay: number, tau: number) => Math.exp((-delay * delay) / (4 * tau * tau));

/** How many of N particles sit in level n = 1, 2, … of a box at the lowest total energy. */
export function fillLevels(N: number, kind: 'bosons' | 'fermions', perLevel: number): number[] {
  if (kind === 'bosons') return N > 0 ? [N] : [];
  const out: number[] = [];
  for (let left = N; left > 0; left -= perLevel) out.push(Math.min(perLevel, left));
  return out;
}

/** Energy of the highest filled level of free electrons in a metal, eV, from their number per nm³. */
export const fermiEnergy = (density: number, h2m: number) => h2m * (3 * Math.PI * Math.PI * density) ** (2 / 3);
