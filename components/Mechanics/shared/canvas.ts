'use client';

/**
 * Canvas helpers and the colour code for the Classical Mechanics demos.
 *
 * The same things keep the same colours in every lesson:
 *  - the body itself, its path and its position:      INK.body (orange)
 *  - velocity (arrows, v–t curves):                   INK.velocity (sky)
 *  - acceleration:                                    INK.acceleration (violet)
 *  - a force (arrows; the net force is drawn thicker): INK.force (rose)
 *  - momentum and angular momentum:                   INK.momentum (fuchsia)
 *  - kinetic energy:                                  INK.kinetic (amber)
 *  - potential energy:                                INK.potential (cyan)
 *  - total energy, and any conserved quantity:        INK.conserved (emerald)
 *  - energy lost to friction or drag (heat):          INK.heat (red)
 *  - an exact formula or analytic prediction:         INK.exact (teal), usually dashed
 *  - a second body or a comparison run:               INK.other (lime)
 *  - the module accent, selection, highlights:        INK.accent (orange)
 * Vectors are drawn with `arrow`. SERIES is for comparing several runs.
 */
import {
  FONT,
  INK as BASE_INK,
  MONO,
  useCanvas,
  useAnimationLoop,
  pointerPos,
  makePlot,
  drawAxes,
  drawCurve,
  disc,
  label as baseLabel,
} from '@/components/Complexity/shared/canvas';

export { MONO, useCanvas, useAnimationLoop, pointerPos, makePlot, drawAxes, drawCurve, disc };
export { useTrainingLoop as useChunkedLoop } from '@/components/ReinforcementLearning/shared/canvas';

export const INK = {
  background: BASE_INK.background,
  panel: BASE_INK.panel,
  grid: BASE_INK.grid,
  axis: BASE_INK.axis,
  muted: BASE_INK.muted,
  text: BASE_INK.text,
  dim: BASE_INK.dim,
  body: '#fb923c',
  bodySoft: 'rgba(251, 146, 60, 0.25)',
  velocity: '#38bdf8',
  acceleration: '#a78bfa',
  force: '#fb7185',
  forceSoft: 'rgba(251, 113, 133, 0.25)',
  momentum: '#e879f9',
  kinetic: '#fbbf24',
  potential: '#22d3ee',
  conserved: '#34d399',
  conservedSoft: 'rgba(52, 211, 153, 0.25)',
  heat: '#ef4444',
  exact: '#2dd4bf',
  other: '#a3e635',
  accent: '#fb923c',
  accentSoft: 'rgba(251, 146, 60, 0.3)',
};

/** Colours for comparing several runs or bodies on one chart. */
export const SERIES = ['#fb923c', '#38bdf8', '#a3e635', '#e879f9', '#fbbf24', '#2dd4bf', '#a78bfa'];

/**
 * Draw an arrow from (x, y) with screen-space components (dx, dy), in CSS
 * pixels. Very short arrows are drawn as a dot so a vanishing vector is still
 * visible.
 */
export function arrow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dx: number,
  dy: number,
  colour: string,
  width = 2,
): void {
  const length = Math.hypot(dx, dy);
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  if (length < 3) {
    ctx.beginPath();
    ctx.arc(x, y, width, 0, 2 * Math.PI);
    ctx.fill();
    ctx.restore();
    return;
  }
  const head = Math.min(10, 4 + width * 2, length * 0.5);
  const ux = dx / length;
  const uy = dy / length;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + dx - ux * head * 0.6, y + dy - uy * head * 0.6);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + dx, y + dy);
  ctx.lineTo(x + dx - ux * head - uy * head * 0.5, y + dy - uy * head + ux * head * 0.5);
  ctx.lineTo(x + dx - ux * head + uy * head * 0.5, y + dy - uy * head - ux * head * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Text with a dark halo, kept inside the canvas: a label anchored on the
 * picture is slid back in if it would run off an edge, and shrunk if it is
 * wider than the whole canvas (phones). Labels anchored off the picture, such
 * as ruler marks that have scrolled away, are left alone, and so is rotated text.
 */
export function label(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string = INK.text,
  align: CanvasTextAlign = 'left',
  font = FONT,
): void {
  const m = ctx.getTransform();
  if (m.b !== 0 || m.c !== 0 || m.a <= 0 || m.d <= 0) {
    baseLabel(ctx, text, x, y, color, align, font);
    return;
  }
  const left = -m.e / m.a;
  const right = (ctx.canvas.width - m.e) / m.a;
  const top = -m.f / m.d;
  const bottom = (ctx.canvas.height - m.f) / m.d;
  if (x < left || x > right || y < top || y > bottom) {
    baseLabel(ctx, text, x, y, color, align, font);
    return;
  }
  ctx.save();
  ctx.font = font;
  // Script markers take no room of their own; scripts are set smaller, so this is a slight overestimate.
  const measured = ctx.measureText(text.replace(/[_^{}]/g, '')).width;
  ctx.restore();
  const room = right - left - 8;
  const size = Number(/(\d+(?:\.\d+)?)px/.exec(font)?.[1] ?? 12);
  const shrink = Math.min(1, room / Math.max(1, measured));
  const fitted = shrink < 1 ? font.replace(/\d+(?:\.\d+)?px/, `${Math.max(8, size * shrink)}px`) : font;
  const width = measured * shrink;
  const start = align === 'center' ? x - width / 2 : align === 'right' || align === 'end' ? x - width : x;
  const slid = Math.min(Math.max(start, left + 4), Math.max(left + 4, right - 4 - width));
  const half = size / 2 + 1;
  const ySlid = Math.min(Math.max(y, top + half), bottom - half);
  baseLabel(ctx, text, x + slid - start, ySlid, color, align, fitted);
}
