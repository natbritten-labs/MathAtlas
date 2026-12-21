'use client';

import type { RefObject } from 'react';
import { disc, line, useSimLoop as useSharedSimLoop } from '@/components/WavesAndOptics/shared/kit';

export {
  CanvasBox,
  DEG,
  Key,
  Legend,
  PlayButtons,
  clamp,
  cssPoint,
  disc,
  drawAxes,
  drawCurve,
  fmt,
  label,
  line,
  makePlot,
  polyline,
  useCanvas,
  useDemoSound,
  useRedraw,
} from '@/components/WavesAndOptics/shared/kit';

/**
 * Shared pieces for the Black Holes demos.
 *
 * Colour code, the same in every lesson:
 *  - matter, orbits, general relativity:     INK.gr (teal, the module accent)
 *  - Newton's answer, for comparison:        INK.newton (sky)
 *  - light rays and photons:                 INK.light (amber)
 *  - an exact formula or closed form:        INK.exact (fuchsia), usually dashed
 *  - real measurements:                      INK.data (rose)
 *  - energy and anything conserved:          INK.energy (lime)
 *  - light or matter that is captured:       INK.captured (orange)
 *  - the horizon is black with a slate edge; the photon sphere is dashed amber; the ISCO dashed teal.
 */
export const INK = {
  background: '#0a0a1a',
  grid: 'rgba(148, 163, 184, 0.14)',
  axis: 'rgba(148, 163, 184, 0.5)',
  muted: 'rgba(148, 163, 184, 0.55)',
  text: 'rgba(226, 232, 240, 0.9)',
  dim: 'rgba(226, 232, 240, 0.55)',
  gr: '#2dd4bf',
  grSoft: 'rgba(45, 212, 191, 0.25)',
  newton: '#38bdf8',
  newtonSoft: 'rgba(56, 189, 248, 0.25)',
  light: '#fbbf24',
  lightSoft: 'rgba(251, 191, 36, 0.25)',
  exact: '#e879f9',
  data: '#fb7185',
  dataSoft: 'rgba(251, 113, 133, 0.3)',
  energy: '#a3e635',
  captured: '#f97316',
  horizon: '#000000',
  horizonEdge: '#94a3b8',
};

/**
 * An animation loop that runs only while `ref` is on screen. The first frame's timestamp can come
 * before the loop's start time, so the step is clamped at zero: a negative step once ran a
 * simulation backwards past its first sample.
 */
export function useSimLoop(frame: (dt: number) => void, running: boolean, ref: RefObject<Element | null>) {
  useSharedSimLoop((dt) => frame(Math.max(0, dt)), running, ref);
}

/** The hole drawn to scale at (x, y): a black disc of radius `r` pixels with a slate edge. */
export function drawHole(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  disc(ctx, x, y, r, INK.horizon);
  ctx.save();
  ctx.strokeStyle = INK.horizonEdge;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

/** A dashed circle, for the photon sphere and the ISCO. */
export function ring(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, colour: string, dash: number[] = [4, 4], width = 1.2) {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

/** A vertical marker line across a plot, e.g. at the horizon or the ISCO. */
export function vmark(ctx: CanvasRenderingContext2D, x: number, top: number, bottom: number, colour: string, dash: number[] = [4, 4]) {
  line(ctx, x, top, x, bottom, colour, 1.2, dash);
}

/** Log-scale ticks (powers of ten) between lo and hi, both > 0. */
export function decades(lo: number, hi: number, every = 1): number[] {
  const out: number[] = [];
  for (let e = Math.ceil(Math.log10(lo)); e <= Math.floor(Math.log10(hi)); e += every) out.push(e);
  return out;
}

/** "10^k" for an axis label. */
export const pow10 = (k: number) => (k === 0 ? '1' : k === 1 ? '10' : `10^{${k}}`);
