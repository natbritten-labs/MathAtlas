'use client';

import { fixed } from '@/components/QFT/Vacuum/plot';
import { type System, pendulumSystem } from '@/lib/mechanics/hamiltonian';
import { G_EARTH } from '@/lib/mechanics/integrators';
import { INK, type makePlot } from '../shared/canvas';

/** Small pieces shared by the three "Phase Space" demos. */

export const DEG = Math.PI / 180;
export const TWO_PI = 2 * Math.PI;

type Plot = ReturnType<typeof makePlot>;

/** The pendulum of every demo in the lesson: 1 kg on a 2 m massless rod. */
export const PENDULUM_LENGTH = 2;
export const PENDULUM: System = pendulumSystem(1, PENDULUM_LENGTH);
export const PENDULUM_OMEGA = Math.sqrt(G_EARTH / PENDULUM_LENGTH);
export const PENDULUM_TOP = 2 * G_EARTH * PENDULUM_LENGTH;

/** The value on a plot's vertical axis at a pixel, the inverse of plot.y. */
export function yInv(plot: Plot, py: number): number {
  const y0 = plot.y(0);
  const y1 = plot.y(1);
  return (py - y0) / (y1 - y0);
}

export const degrees = (v: number) => `${fixed(v / DEG, 0)}°`;

/** Run `draw` clipped to the plot's frame. */
export function clipped(ctx: CanvasRenderingContext2D, plot: Plot, draw: () => void): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(plot.left, plot.top, plot.width, plot.height);
  ctx.clip();
  draw();
  ctx.restore();
}

/** Stroke polylines (x₀, y₀, x₁, y₁, …) given in plot coordinates. */
export function strokeCurves(
  ctx: CanvasRenderingContext2D,
  plot: Plot,
  curves: readonly (readonly number[])[],
  colour: string,
  width = 1,
  dash: number[] = [],
): void {
  clipped(ctx, plot, () => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.beginPath();
    for (const c of curves) {
      ctx.moveTo(plot.x(c[0]), plot.y(c[1]));
      for (let i = 2; i < c.length; i += 2) ctx.lineTo(plot.x(c[i]), plot.y(c[i + 1]));
    }
    ctx.stroke();
  });
}

/** A cross, the mark of a saddle. */
export function cross(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, colour: string, width = 2): void {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x - r, y - r);
  ctx.lineTo(x + r, y + r);
  ctx.moveTo(x + r, y - r);
  ctx.lineTo(x - r, y + r);
  ctx.stroke();
  ctx.restore();
}

/** A faint contour colour for the level curves of the energy. */
export const CONTOUR = 'rgba(52, 211, 153, 0.28)';
export const SEPARATRIX = INK.text;
