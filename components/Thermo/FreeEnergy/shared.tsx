'use client';

import { K_B } from '@/lib/thermo/constants';
import { INK, label } from '../shared/canvas';

/** Small pieces shared by the three "Free Energy" demos. */

/** kT in pN nm at a temperature in kelvin. */
export const kTpN = (kelvin: number): number => K_B * kelvin * 1e21;

/** A vertical bar from a baseline, up for positive and down for negative heights, with its name below or above. */
export function signedBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  base: number,
  height: number,
  width: number,
  colour: string,
  name: string,
  value: string,
): void {
  ctx.save();
  ctx.globalAlpha = 0.75;
  ctx.fillStyle = colour;
  ctx.fillRect(x - width / 2, Math.min(base, base - height), width, Math.abs(height));
  ctx.restore();
  const up = height >= 0;
  label(ctx, value, x, base - height + (up ? -9 : 10), colour, 'center');
  label(ctx, name, x, base + (up ? 11 : -11), INK.dim, 'center');
}
