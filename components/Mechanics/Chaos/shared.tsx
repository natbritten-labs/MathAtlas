'use client';

import { superscript } from '@/components/Complexity/shared/canvas';
import type { makePlot } from '../shared/canvas';

/** Small pieces shared by the three "Chaos" demos. */

export const DEG = Math.PI / 180;

export type Plot = ReturnType<typeof makePlot>;

/** 10 to an integer power as text, for the ticks of a logarithmic axis. */
export function tenTo(power: number): string {
  if (power === 0) return '1';
  if (power === 1) return '10';
  if (power === 2) return '100';
  if (power === 3) return '1000';
  if (power === -1) return '0.1';
  if (power === -2) return '0.01';
  return `10${superscript(power)}`;
}

/** Whole powers of ten between two exponents, at most about `target` of them. */
export function decades(lo: number, hi: number, target = 7): number[] {
  const step = Math.max(1, Math.ceil((hi - lo) / target));
  const out: number[] = [];
  for (let k = Math.ceil(lo / step) * step; k <= hi; k += step) out.push(k);
  return out;
}

/** The value on a plot's vertical axis at a pixel, the inverse of plot.y. */
export function yInv(plot: Plot, py: number): number {
  const y0 = plot.y(0);
  const y1 = plot.y(1);
  return (py - y0) / (y1 - y0);
}

/** A bright colour for the nth orbit on one picture; neighbours are far apart in hue. */
export function orbitColour(i: number, lightness = 65): string {
  return `hsl(${(28 + i * 137.508) % 360}, 85%, ${lightness}%)`;
}

/** A context for painting points that stay put, the size of a plot and at the screen's resolution. */
export class PointLayer {
  readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D | null;
  constructor(
    readonly width: number,
    readonly height: number,
  ) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas = document.createElement('canvas');
    this.canvas.width = Math.max(1, Math.round(width * dpr));
    this.canvas.height = Math.max(1, Math.round(height * dpr));
    this.ctx = this.canvas.getContext('2d');
    this.ctx?.scale(dpr, dpr);
  }
  dot(x: number, y: number, colour: string, size = 1): void {
    if (!this.ctx) return;
    this.ctx.fillStyle = colour;
    this.ctx.fillRect(x - size / 2, y - size / 2, size, size);
  }
}

/** A box the reader is dragging out, in CSS pixels. */
export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Pointer travel, in pixels, beyond which a press counts as a drag. */
export const DRAG_PX = 10;

export function strokeBox(ctx: CanvasRenderingContext2D, box: Box): void {
  ctx.save();
  ctx.strokeStyle = '#f8fafc';
  ctx.fillStyle = 'rgba(248, 250, 252, 0.1)';
  ctx.setLineDash([5, 4]);
  ctx.fillRect(box.x0, box.y0, box.x1 - box.x0, box.y1 - box.y0);
  ctx.strokeRect(box.x0, box.y0, box.x1 - box.x0, box.y1 - box.y0);
  ctx.restore();
}
