'use client';

/**
 * Canvas helpers and the colour code for the Diophantine Approximation demos.
 *
 * The same things keep the same colours in every lesson:
 *  - the number being approximated, α:        INK.target (near-white)
 *  - convergents pₙ/qₙ:                        INK.convergent (teal, the module accent)
 *  - semiconvergents:                          INK.semi (amber)
 *  - other fractions:                          INK.muted
 *  - a threshold such as 1/q² or q^(−μ):       INK.bound (rose)
 *  - published data (OEIS, records):           INK.data (orange)
 *  - effective results, certified answers:     INK.effective (emerald)
 *  - ineffective results:                      INK.ineffective (violet)
 *  - claims not yet checked:                   INK.claim (sky)
 */
import { INK as BASE_INK } from '@/components/Complexity/shared/canvas';

export {
  disc,
  drawAxes,
  drawCurve,
  FONT,
  label,
  makePlot,
  MONO,
  pointerPos,
  superscript,
  useCanvas,
} from '@/components/Complexity/shared/canvas';
export { useTrainingLoop as useChunkedLoop } from '@/components/ReinforcementLearning/shared/canvas';

export const INK = {
  background: BASE_INK.background,
  grid: BASE_INK.grid,
  axis: BASE_INK.axis,
  muted: BASE_INK.muted,
  text: BASE_INK.text,
  dim: BASE_INK.dim,
  target: '#f1f5f9',
  convergent: '#2dd4bf',
  convergentSoft: 'rgba(45, 212, 191, 0.25)',
  semi: '#fbbf24',
  bound: '#fb7185',
  boundSoft: 'rgba(251, 113, 133, 0.2)',
  data: '#fb923c',
  effective: '#34d399',
  ineffective: '#a78bfa',
  claim: '#38bdf8',
};

/** Ticks at the integers in [lo, hi], thinned to at most `max` of them. */
export function intTicks(lo: number, hi: number, max = 8): number[] {
  const a = Math.ceil(lo);
  const b = Math.floor(hi);
  if (!(b >= a)) return [];
  const step = Math.max(1, Math.ceil((b - a + 1) / max));
  const out: number[] = [];
  for (let t = a; t <= b; t += step) out.push(t);
  return out;
}

/** Evenly spaced ticks across [lo, hi] at a round step. */
export function niceTicks(lo: number, hi: number, count = 5): number[] {
  if (!(hi > lo) || !Number.isFinite(lo) || !Number.isFinite(hi)) return [];
  const raw = (hi - lo) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const out: number[] = [];
  for (let t = Math.ceil(lo / step) * step; t <= hi + 1e-12; t += step) out.push(Number(t.toPrecision(12)));
  return out;
}
