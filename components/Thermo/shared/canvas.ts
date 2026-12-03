'use client';

/**
 * Canvas helpers and the colour code for the Thermodynamics demos.
 *
 * The same things keep the same colours in every lesson:
 *  - hot, and heat flowing in:                         INK.hot (rose-red)
 *  - cold, and heat flowing out:                       INK.cold (sky)
 *  - internal energy:                                  INK.energy (orange)
 *  - work:                                             INK.work (amber)
 *  - entropy, and counts of arrangements:              INK.entropy (violet)
 *  - free energy:                                      INK.free (emerald)
 *  - pressure, and anything pushing on a wall:         INK.pressure (fuchsia)
 *  - a measured value or histogram:                    INK.measured (slate-white)
 *  - an exact formula or prediction:                   INK.exact (teal), usually dashed
 *  - a second system or a comparison run:              INK.other (lime)
 *  - the module accent, selection, highlights:         INK.accent (rose)
 * Particles are coloured by speed with `heatColour`, from slow (blue) to fast (red).
 * Labels are kept inside their canvas, and curves leave their chart's frame alone.
 */
import { INK as MECHANICS_INK, useAnimationLoop as baseAnimationLoop } from '@/components/Mechanics/shared/canvas';

export {
  MONO,
  arrow,
  disc,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  pointerPos,
  useCanvas,
  useChunkedLoop,
} from '@/components/Mechanics/shared/canvas';

/** The shared animation loop, with the first frame's time step kept from being negative. */
export function useAnimationLoop(frame: (dt: number) => void, running: boolean): void {
  baseAnimationLoop((dt) => frame(Math.max(0, dt)), running);
}

export const INK = {
  background: MECHANICS_INK.background,
  panel: MECHANICS_INK.panel,
  grid: MECHANICS_INK.grid,
  axis: MECHANICS_INK.axis,
  muted: MECHANICS_INK.muted,
  text: MECHANICS_INK.text,
  dim: MECHANICS_INK.dim,
  hot: '#fb7185',
  hotSoft: 'rgba(251, 113, 133, 0.25)',
  cold: '#38bdf8',
  coldSoft: 'rgba(56, 189, 248, 0.25)',
  energy: '#fb923c',
  work: '#fbbf24',
  workSoft: 'rgba(251, 191, 36, 0.25)',
  entropy: '#a78bfa',
  entropySoft: 'rgba(167, 139, 250, 0.25)',
  free: '#34d399',
  pressure: '#e879f9',
  measured: '#cbd5e1',
  exact: '#2dd4bf',
  other: '#a3e635',
  accent: '#fb7185',
  accentSoft: 'rgba(251, 113, 133, 0.3)',
};

/** Colours for comparing several runs or temperatures on one chart, cold to hot. */
export const SERIES = ['#38bdf8', '#2dd4bf', '#a3e635', '#fbbf24', '#fb923c', '#fb7185', '#e879f9'];

const RAMP: [number, number, number][] = [
  [37, 99, 235],
  [56, 189, 248],
  [203, 213, 225],
  [251, 191, 36],
  [249, 115, 22],
  [239, 68, 68],
];

/** Blue (0) through pale (about 0.4) to red (1 and beyond). Use speed ÷ (about 2.2 × the thermal speed). */
export function heatColour(t: number): string {
  const s = Math.min(0.9999, Math.max(0, Number.isFinite(t) ? t : 0)) * (RAMP.length - 1);
  const i = Math.floor(s);
  const f = s - i;
  const [a, b] = [RAMP[i], RAMP[i + 1]];
  return `rgb(${a.map((c, k) => Math.round(c + (b[k] - c) * f)).join(', ')})`;
}
