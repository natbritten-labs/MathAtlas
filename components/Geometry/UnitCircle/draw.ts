'use client';

import { toDegrees } from '@/lib/geometry/core';
import { formatDegrees, formatPiMultiple } from '@/lib/geometry/trig';

/** Small drawing helpers shared by the unit-circle demos. */

/** A dashed straight line in screen pixels. */
export function dashedLine(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, colour: string, width = 1.25) {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.globalAlpha = 0.75;
  ctx.lineWidth = width;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.restore();
}

/** Labels for a tick at θ radians: in degrees ("90°") and as a multiple of π ("π/2"). */
export function piTickLabel(radians: number): [string, string] {
  const deg = formatDegrees(Math.round(toDegrees(radians)), 0);
  return [deg, formatPiMultiple(radians) ?? deg];
}
