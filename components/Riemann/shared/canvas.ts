'use client';

/**
 * Canvas helpers and the colour code for the Riemann Hypothesis demos.
 *
 * The same things keep the same colours in every lesson:
 *  - primes, and anything counted exactly (π(x), ψ(x), a true staircase):  INK.prime (amber)
 *  - a smooth approximation or prediction (li(x), x, a main term):         INK.smooth (sky)
 *  - a zero of zeta, and a wave contributed by a zero:                     INK.zero (fuchsia)
 *  - the critical line Re s = ½:                                           INK.line (emerald)
 *  - the critical strip 0 < Re s < 1 (a shaded band):                      INK.strip
 *  - an error term, a discrepancy, a bound being tested:                   INK.error (rose)
 *  - a quantity computed here by the reader's browser:                     INK.computed (lime)
 *  - a proved bound or theorem:                                            INK.proved (teal)
 *  - conjectured, unproved, or what would follow from the hypothesis:      INK.open (slate, dashed)
 *  - the module accent, selection, highlights:                             INK.accent (fuchsia)
 * A complex value is drawn by domain colouring with `domainColour(re, im)`:
 * hue is the argument (positive real is red), brightness the size, so zeros
 * are dark points where every colour meets and poles are bright ones.
 * SERIES is for comparing several curves or family members on one chart.
 */
import {
  INK as BASE_INK,
  MONO,
  useCanvas,
  useAnimationLoop,
  pointerPos,
  makePlot,
  drawAxes,
  drawCurve,
  disc,
  label,
} from '@/components/Complexity/shared/canvas';

export { MONO, useCanvas, useAnimationLoop, pointerPos, makePlot, drawAxes, drawCurve, disc, label };
export { useTrainingLoop as useChunkedLoop } from '@/components/ReinforcementLearning/shared/canvas';

export const INK = {
  background: BASE_INK.background,
  panel: BASE_INK.panel,
  grid: BASE_INK.grid,
  axis: BASE_INK.axis,
  muted: BASE_INK.muted,
  text: BASE_INK.text,
  dim: BASE_INK.dim,
  prime: '#fbbf24',
  primeSoft: 'rgba(251, 191, 36, 0.25)',
  smooth: '#38bdf8',
  smoothSoft: 'rgba(56, 189, 248, 0.25)',
  zero: '#e879f9',
  zeroSoft: 'rgba(232, 121, 249, 0.25)',
  line: '#34d399',
  lineSoft: 'rgba(52, 211, 153, 0.25)',
  strip: 'rgba(52, 211, 153, 0.08)',
  error: '#fb7185',
  errorSoft: 'rgba(251, 113, 133, 0.25)',
  computed: '#a3e635',
  computedSoft: 'rgba(163, 230, 53, 0.25)',
  proved: '#2dd4bf',
  provedSoft: 'rgba(45, 212, 191, 0.25)',
  accent: '#e879f9',
  accentSoft: 'rgba(232, 121, 249, 0.3)',
  open: 'rgba(148, 163, 184, 0.8)',
};

/** Colours for comparing several curves or family members on one chart. */
export const SERIES = ['#38bdf8', '#fbbf24', '#a3e635', '#fb7185', '#2dd4bf', '#fb923c', '#a78bfa'];

/**
 * Domain colouring of a complex value as [r, g, b] (0–255): hue from the
 * argument, brightness rising with the modulus (dark at zeros, bright at
 * poles), with faint contour rings at each doubling of the modulus.
 */
export function domainColour(re: number, im: number, contours = true): [number, number, number] {
  const modulus = Math.hypot(re, im);
  if (!Number.isFinite(modulus)) return [255, 255, 255];
  const hue = ((Math.atan2(im, re) / (2 * Math.PI)) + 1) % 1;
  let lightness = 0.12 + 0.76 * (Math.atan(Math.log1p(modulus) * 1.2) / (Math.PI / 2));
  if (contours && modulus > 0) {
    const ring = Math.log2(modulus);
    const frac = ring - Math.floor(ring);
    lightness *= 0.86 + 0.14 * frac;
  }
  // HSL to RGB with saturation 0.85.
  const s = 0.85;
  const c = (1 - Math.abs(2 * lightness - 1)) * s;
  const h6 = hue * 6;
  const x = c * (1 - Math.abs((h6 % 2) - 1));
  const m = lightness - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h6 < 1) [r, g, b] = [c, x, 0];
  else if (h6 < 2) [r, g, b] = [x, c, 0];
  else if (h6 < 3) [r, g, b] = [0, c, x];
  else if (h6 < 4) [r, g, b] = [0, x, c];
  else if (h6 < 5) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}
