import { sky } from './boltzmann';
import { PLANCK_EE, PLANCK_TE, PLANCK_TT, type Band } from './data/planck';
import type { Recipe } from './recombination';

/**
 * Find the recipe whose sky is closest to Planck's: least squares over five numbers, by the method
 * of Gauss, Newton, Levenberg and Marquardt. Only spots larger than about a quarter of a degree are
 * used. Below that the bending of light by galaxies, which our solver leaves out, blurs the peaks
 * by more than Planck's errors.
 */
export const FIT_TOP = 850;
export const FREE = ['h', 'baryons', 'dark', 'tilt', 'strength'] as const;
const STEP: Record<(typeof FREE)[number], number> = { h: 0.004, baryons: 0.0003, dark: 0.002, tilt: 0.005, strength: 2e-11 };
const LOW: Record<(typeof FREE)[number], number> = { h: 0.4, baryons: 0.008, dark: 0.03, tilt: 0.75, strength: 1e-9 };
const HIGH: Record<(typeof FREE)[number], number> = { h: 1, baryons: 0.05, dark: 0.3, tilt: 1.2, strength: 4e-9 };

export interface SkyFit {
  recipe: Recipe;
  /** Misfit before the step and after it. */
  before: number;
  chi2: number;
  /** One standard error of each free number, near the best fit. */
  errors: Record<(typeof FREE)[number], number>;
}
const used = (bands: readonly Band[]) => bands.filter((b) => b[0] < FIT_TOP);
const at = (s: Float64Array, l: number) => {
  const i = Math.floor(l);
  return s[i] + (s[i + 1] - s[i]) * (l - i);
};
type Spectra = Record<'tt' | 'te' | 'ee', Float64Array>;
/** Model minus data over the error, for every band of temperature, polarisation and both together. */
function compare(s: Spectra): number[] {
  const part = (bands: readonly Band[], c: Float64Array) => used(bands).map(([l, p, e]) => (at(c, l) - p) / e);
  return [...part(PLANCK_TT, s.tt), ...part(PLANCK_TE, s.te), ...part(PLANCK_EE, s.ee)];
}
const residuals = (recipe: Recipe) => compare(sky(recipe, FIT_TOP + 20));
const square = (r: readonly number[]) => r.reduce((s, v) => s + v * v, 0);
export function skyMisfit(s: Spectra): { chi2: number; points: number } {
  const r = compare(s);
  return { chi2: square(r), points: r.length };
}
function invert(m: number[][]): number[][] {
  const n = m.length;
  const a = m.map((row, i) => [...row, ...row.map((_, j) => (i === j ? 1 : 0))]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
    [a[c], a[p]] = [a[p], a[c]];
    const d = a[c][c] || 1e-30;
    for (let j = 0; j < 2 * n; j++) a[c][j] /= d;
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = a[r][c];
      for (let j = 0; j < 2 * n; j++) a[r][j] -= f * a[c][j];
    }
  }
  return a.map((row) => row.slice(n));
}
/** One step towards the best recipe. */
export function improve(recipe: Recipe): SkyFit {
  const r0 = residuals(recipe);
  const c0 = square(r0);
  const slopes = FREE.map((key) => {
    const r = residuals({ ...recipe, [key]: recipe[key] + STEP[key] });
    return r.map((v, i) => v - r0[i]);
  });
  const A = slopes.map((a) => slopes.map((b) => a.reduce((s, v, i) => s + v * b[i], 0)));
  const g = slopes.map((a) => -a.reduce((s, v, i) => s + v * r0[i], 0));
  const cov = invert(A);
  const errors = Object.fromEntries(FREE.map((key, i) => [key, Math.sqrt(Math.max(0, cov[i][i])) * STEP[key]])) as SkyFit['errors'];
  for (const damp of [0, 0.03, 0.5, 5]) {
    const inv = damp ? invert(A.map((row, i) => row.map((v, j) => (i === j ? v * (1 + damp) : v)))) : cov;
    const next = { ...recipe };
    FREE.forEach((key, i) => {
      const d = inv[i].reduce((s, v, j) => s + v * g[j], 0) * STEP[key];
      next[key] = Math.min(HIGH[key], Math.max(LOW[key], recipe[key] + d));
    });
    const c = square(residuals(next));
    if (c < c0) return { recipe: next, before: c0, chi2: c, errors };
  }
  return { recipe, before: c0, chi2: c0, errors };
}
