'use client';

import { type LJ, type LocalOrder, isHexagon } from '@/lib/thermo/lennard-jones';
import { INK, disc, heatColour, label, type makePlot } from '../shared/canvas';
import { type Frame, line } from '../Gas/shared';
import { SMALL } from '../SecondLaw/shared';

/** Small pieces shared by the three "Phase Changes" demos. */

type Plot = ReturnType<typeof makePlot>;

/** The three phases keep these colours through the lesson. */
export const PHASE = { solid: '#818cf8', liquid: '#22d3ee', gas: '#fde68a' };
export const PHASE_SOFT = { solid: 'rgba(129, 140, 248, 0.22)', liquid: 'rgba(34, 211, 238, 0.2)', gas: 'rgba(253, 230, 138, 0.16)' };

export type Colouring = 'speed' | 'neighbours';

/** Colour of a particle by its company: few neighbours, many, or six in a good hexagon. */
function companyColour(o: LocalOrder, i: number): string {
  if (isHexagon(o, i)) return PHASE.solid;
  return o.neighbours[i] >= 3 ? PHASE.liquid : PHASE.gas;
}

/** The particles of a simulation; in a periodic box, those crossing an edge are drawn at both sides of it. */
export function drawLJ(ctx: CanvasRenderingContext2D, sim: LJ, frame: Frame, colouring: Colouring, order: LocalOrder | null, temperature: number): void {
  const r = Math.max(1.5, 0.5 * frame.scale);
  const reference = 2.5 * Math.sqrt(2 * Math.max(0.05, temperature));
  ctx.save();
  ctx.beginPath();
  ctx.rect(frame.x, frame.y - sim.height * frame.scale, sim.width * frame.scale, sim.height * frame.scale);
  ctx.clip();
  for (let i = 0; i < sim.n; i++) {
    const colour = colouring === 'neighbours' && order ? companyColour(order, i) : heatColour(Math.hypot(sim.vx[i], sim.vy[i]) / reference);
    const { x, y } = wrapped(sim, i);
    disc(ctx, frame.x + x * frame.scale, frame.y - y * frame.scale, r, colour);
    if (!sim.periodic) continue;
    const ox = x < 0.5 ? sim.width : x > sim.width - 0.5 ? -sim.width : 0;
    const oy = y < 0.5 ? sim.height : y > sim.height - 0.5 ? -sim.height : 0;
    if (ox) disc(ctx, frame.x + (x + ox) * frame.scale, frame.y - y * frame.scale, r, colour);
    if (oy) disc(ctx, frame.x + x * frame.scale, frame.y - (y + oy) * frame.scale, r, colour);
    if (ox && oy) disc(ctx, frame.x + (x + ox) * frame.scale, frame.y - (y + oy) * frame.scale, r, colour);
  }
  ctx.restore();
}

function wrapped(sim: LJ, i: number): { x: number; y: number } {
  if (!sim.periodic) return { x: sim.x[i], y: sim.y[i] };
  return { x: sim.x[i] - sim.width * Math.floor(sim.x[i] / sim.width), y: sim.y[i] - sim.height * Math.floor(sim.y[i] / sim.height) };
}

/** A filled polygon given in plot coordinates, kept inside the plot. */
export function fillPolygon(ctx: CanvasRenderingContext2D, plot: Plot, points: readonly [number, number][], colour: string): void {
  if (points.length < 3) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(plot.left, plot.top, plot.width, plot.height);
  ctx.clip();
  ctx.beginPath();
  points.forEach(([x, y], i) => {
    if (i) ctx.lineTo(plot.x(x), plot.y(y));
    else ctx.moveTo(plot.x(x), plot.y(y));
  });
  ctx.closePath();
  ctx.fillStyle = colour;
  ctx.fill();
  ctx.restore();
}

/** A small heading above a plot. */
export function heading(ctx: CanvasRenderingContext2D, plot: Plot, text: string): void {
  label(ctx, text, plot.left + 2, plot.top - 10, INK.dim, 'left', SMALL);
}

/** A dashed vertical line across a plot. */
export function upright(ctx: CanvasRenderingContext2D, plot: Plot, x: number, colour: string, dash: number[] = [5, 4], width = 1.25): void {
  const px = plot.x(x);
  if (px < plot.left - 0.5 || px > plot.left + plot.width + 0.5) return;
  line(ctx, px, plot.top, px, plot.top + plot.height, colour, width, dash);
}
