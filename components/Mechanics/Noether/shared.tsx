'use client';

import React from 'react';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { INK, label } from '../shared/canvas';

/** Small pieces shared by the three "Symmetry and Conservation" demos. */

export {
  DEG,
  Key,
  Legend,
  SimButtons,
  clamp,
  drawSun,
  line,
  namedArrow,
  ring,
  strokePath,
  toX,
  toY,
  useRedraw,
} from '../Orbits/shared';

/** A tick or a cross with words beside it, for the tables. */
export function Mark({ yes, children }: { yes: boolean; children: React.ReactNode }) {
  return (
    <span className="whitespace-nowrap text-module" data-accent={yes ? 'emerald' : 'rose'}>
      {yes ? '✓' : '✗'} {children}
    </span>
  );
}

export interface Strip {
  name: string;
  unit: string;
  /** Values at even intervals over the whole run. */
  values: ArrayLike<number>;
  colour: string;
  /** Smallest half-height of the chart, so that a constant is drawn flat rather than magnified. */
  halfRange: number;
}

/**
 * One chart strip: the values up to `progress` (0 to 1) drawn bright, a dashed
 * line at the starting value, and the current value printed in the corner.
 */
export function drawStrip(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  strip: Strip,
  progress: number,
): void {
  const n = strip.values.length;
  if (n < 2) return;
  const start = strip.values[0];
  let half = strip.halfRange;
  for (let i = 0; i < n; i++) half = Math.max(half, 1.1 * Math.abs(strip.values[i] - start));
  const top = y + 18;
  const h = height - 22;
  const px = (i: number) => x + (i / (n - 1)) * width;
  const py = (v: number) => top + h / 2 - ((v - start) / half) * (h / 2);
  ctx.save();
  ctx.fillStyle = INK.panel;
  ctx.fillRect(x, top, width, h);
  ctx.strokeStyle = INK.muted;
  ctx.setLineDash([3, 4]);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, py(start));
  ctx.lineTo(x + width, py(start));
  ctx.stroke();
  ctx.setLineDash([]);
  const last = Math.round(progress * (n - 1));
  ctx.strokeStyle = strip.colour;
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(px(0), py(start));
  for (let i = 1; i <= last; i++) ctx.lineTo(px(i), py(strip.values[i]));
  ctx.stroke();
  ctx.fillStyle = strip.colour;
  ctx.beginPath();
  ctx.arc(px(last), py(strip.values[last]), 3, 0, 2 * Math.PI);
  ctx.fill();
  ctx.restore();
  label(ctx, strip.name, x, y + 8, strip.colour);
  label(ctx, `${fixed(strip.values[last], 4)} ${strip.unit}`, x + width, y + 8, strip.colour, 'right');
}

