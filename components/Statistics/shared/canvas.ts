'use client';

/**
 * Canvas helpers and the colour code for the Statistics demos.
 *
 * Statistics is about the gap between what is true and what a sample shows,
 * so every demo keeps the same things in the same colours:
 *  - the population, the true parameter, the exact theory curve: INK.truth
 *    (slate-white, usually dashed). The reader is told the truth; the
 *    statistician in the demo is not.
 *  - the data in hand, one sample:               INK.data (teal, the module accent)
 *  - an estimate or statistic computed from data: INK.estimate (amber)
 *  - the null hypothesis and its distribution:    INK.null (sky)
 *  - the alternative hypothesis:                  INK.alt (violet)
 *  - a hit — an interval that covers, a correct decision: INK.good (emerald)
 *  - a miss — an interval that fails, a false alarm, a rejected null: INK.bad (rose)
 *  - comparing groups, methods or models:         SERIES[0..5], and GROUP for
 *    a fixed pair (control = GROUP.a sky, treatment = GROUP.b orange)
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
  type Plot,
} from '@/components/Complexity/shared/canvas';

export { MONO, useCanvas, useAnimationLoop, pointerPos, makePlot, drawAxes, drawCurve, disc, label };
export type { Plot };
export { useTrainingLoop as useChunkedLoop } from '@/components/ReinforcementLearning/shared/canvas';

export const INK = {
  background: BASE_INK.background,
  panel: BASE_INK.panel,
  grid: BASE_INK.grid,
  axis: BASE_INK.axis,
  muted: BASE_INK.muted,
  text: BASE_INK.text,
  dim: BASE_INK.dim,
  truth: '#e2e8f0',
  data: '#2dd4bf',
  dataSoft: 'rgba(45, 212, 191, 0.25)',
  estimate: '#fbbf24',
  estimateSoft: 'rgba(251, 191, 36, 0.25)',
  null: '#38bdf8',
  nullSoft: 'rgba(56, 189, 248, 0.22)',
  alt: '#a78bfa',
  altSoft: 'rgba(167, 139, 250, 0.22)',
  good: '#34d399',
  goodSoft: 'rgba(52, 211, 153, 0.25)',
  bad: '#fb7185',
  badSoft: 'rgba(251, 113, 133, 0.28)',
};

/** Colours for comparing several groups, methods or models on one chart. */
export const SERIES = ['#38bdf8', '#fb923c', '#a78bfa', '#f472b6', '#a3e635', '#fbbf24'];

/** A fixed pair: control or first group, and treatment or second group. */
export const GROUP = { a: '#38bdf8', b: '#fb923c' };

/** Bars of a histogram on a plot, given bin edges and heights (counts or densities). */
export function drawBars(
  ctx: CanvasRenderingContext2D,
  plot: Plot,
  edges: readonly number[],
  heights: readonly number[],
  fill: string,
  stroke?: string,
) {
  const y0 = plot.y(0);
  for (let i = 0; i < heights.length; i++) {
    if (heights[i] === 0) continue;
    const x0 = plot.x(edges[i]);
    const x1 = plot.x(edges[i + 1]);
    const y1 = plot.y(heights[i]);
    ctx.fillStyle = fill;
    ctx.fillRect(x0 + 0.5, y1, Math.max(1, x1 - x0 - 1), y0 - y1);
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;
      ctx.strokeRect(x0 + 0.5, y1, Math.max(1, x1 - x0 - 1), y0 - y1);
    }
  }
}

/** Shade the area under a function between a and b (for tail areas and p-values). */
export function shadeUnder(
  ctx: CanvasRenderingContext2D,
  plot: Plot,
  f: (x: number) => number,
  a: number,
  b: number,
  fill: string,
  steps = 80,
) {
  if (!(b > a)) return;
  ctx.beginPath();
  ctx.moveTo(plot.x(a), plot.y(0));
  for (let i = 0; i <= steps; i++) {
    const x = a + ((b - a) * i) / steps;
    ctx.lineTo(plot.x(x), plot.y(f(x)));
  }
  ctx.lineTo(plot.x(b), plot.y(0));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

/** A function sampled as plot points, for drawCurve. */
export function curvePoints(f: (x: number) => number, a: number, b: number, steps = 160): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const x = a + ((b - a) * i) / steps;
    pts.push([x, f(x)]);
  }
  return pts;
}
