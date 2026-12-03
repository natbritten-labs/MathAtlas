'use client';

/**
 * Canvas helpers and the colour code for the Quantum Field Theory demos.
 *
 * The same things keep the same colours in every lesson:
 *  - a field's value: positive INK.positive (amber), negative INK.negative (sky),
 *    zero is the background; use `fieldColour(value, scale)` for heat maps
 *  - a particle / matter:                          INK.particle (amber)
 *  - an antiparticle:                              INK.antiparticle (sky)
 *  - a gauge field, a photon or gluon, a phase:    INK.gauge (violet);
 *    a phase angle as a hue uses `phaseColour(angle)`
 *  - an interaction vertex, a coupling:            INK.vertex (rose)
 *  - an exact or analytic result, the theory curve: INK.exact (emerald)
 *  - Monte Carlo data, a sample, a measurement:    INK.sampled (lime), with error bars
 *  - short distance / high energy / the cutoff:    INK.uv (fuchsia)
 *  - long distance / low energy:                   INK.ir (teal)
 *  - the module accent, selection, highlights:     INK.accent (violet)
 *  - unknown, conjectured, unproved:               INK.open (slate, dashed)
 * SERIES is for comparing several orders, couplings or theories on one chart.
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
  positive: '#fbbf24',
  negative: '#38bdf8',
  particle: '#fbbf24',
  particleSoft: 'rgba(251, 191, 36, 0.25)',
  antiparticle: '#38bdf8',
  antiparticleSoft: 'rgba(56, 189, 248, 0.25)',
  gauge: '#a78bfa',
  gaugeSoft: 'rgba(167, 139, 250, 0.25)',
  vertex: '#fb7185',
  vertexSoft: 'rgba(251, 113, 133, 0.25)',
  exact: '#34d399',
  exactSoft: 'rgba(52, 211, 153, 0.25)',
  sampled: '#a3e635',
  sampledSoft: 'rgba(163, 230, 53, 0.25)',
  uv: '#e879f9',
  ir: '#2dd4bf',
  accent: '#a78bfa',
  accentSoft: 'rgba(167, 139, 250, 0.3)',
  open: 'rgba(148, 163, 184, 0.8)',
};

/** Colours for comparing several orders, couplings or theories on one chart. */
export const SERIES = ['#38bdf8', '#fbbf24', '#f472b6', '#a3e635', '#2dd4bf', '#fb923c', '#a78bfa'];

/**
 * Heat-map colour for a field value: amber for positive, sky for negative,
 * fading to the background at zero. `scale` is the value drawn at full strength.
 */
export function fieldColour(value: number, scale = 1): string {
  const t = Math.max(-1, Math.min(1, value / scale));
  const a = Math.abs(t);
  const [r, g, b] = t >= 0 ? [251, 191, 36] : [56, 189, 248];
  const mix = (c: number, bg: number) => Math.round(bg + (c - bg) * a);
  return `rgb(${mix(r, 10)}, ${mix(g, 10)}, ${mix(b, 26)})`;
}

/** A phase angle as a hue: 0 is red, 2π/3 green, 4π/3 blue. */
export function phaseColour(angle: number, lightness = 60): string {
  const deg = ((((angle * 180) / Math.PI) % 360) + 360) % 360;
  return `hsl(${deg.toFixed(1)}, 85%, ${lightness}%)`;
}
