'use client';

import { useCallback, useState } from 'react';
import { INK, arrow, disc, heatColour, useAnimationLoop } from '../shared/canvas';
import type { Contact, ParticleEngine } from '@/lib/thermo/cycles';

/** Small pieces shared by the three "Engines" demos. */

/** Returns a counter that changes when `redraw` is called, for readouts driven by a simulation held in refs. */
export function useRedraw(): [number, () => void] {
  const [tick, setTick] = useState(0);
  const redraw = useCallback(() => setTick((t) => (t + 1) % 1_000_000), []);
  return [tick, redraw];
}

/**
 * The animation loop, never running backwards: a frame's timestamp can be a
 * little earlier than the moment the loop was started, making the first dt negative.
 */
export function useFrames(frame: (dt: number) => void, running: boolean): void {
  useAnimationLoop((dt) => frame(Math.max(0, dt)), running);
}

/** A straight line in screen pixels. */
export function line(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  colour: string,
  width = 1.5,
  pattern: number[] = [],
): void {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.setLineDash(pattern);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.restore();
}

/** A filled polygon in screen pixels. */
export function fillPath(ctx: CanvasRenderingContext2D, points: readonly [number, number][], colour: string): void {
  if (points.length < 3) return;
  ctx.fillStyle = colour;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.fill();
}

/**
 * A straight flow between two points whose thickness shows its size, with an
 * arrowhead, and dashes that march with `phase` (0 to 1).
 */
export function flow(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  thickness: number,
  colour: string,
  phase: number,
): void {
  if (!(thickness > 0.4)) return;
  const length = Math.hypot(x1 - x0, y1 - y0);
  if (length < 4) return;
  const ux = (x1 - x0) / length;
  const uy = (y1 - y0) / length;
  const head = Math.min(length * 0.5, Math.max(7, thickness * 0.8));
  const half = thickness / 2;
  const ex = x1 - ux * head;
  const ey = y1 - uy * head;
  ctx.save();
  ctx.fillStyle = colour;
  ctx.globalAlpha = 0.45;
  fillPath(
    ctx,
    [
      [x0 - uy * half, y0 + ux * half],
      [ex - uy * half, ey + ux * half],
      [ex + uy * half, ey - ux * half],
      [x0 + uy * half, y0 - ux * half],
    ],
    colour,
  );
  ctx.globalAlpha = 0.9;
  fillPath(
    ctx,
    [
      [x1, y1],
      [ex - uy * (half + 4), ey + ux * (half + 4)],
      [ex + uy * (half + 4), ey - ux * (half + 4)],
    ],
    colour,
  );
  const gap = 22;
  for (let s = (phase % 1) * gap; s < length - head; s += gap) disc(ctx, x0 + ux * s, y0 + uy * s, 2, colour);
  ctx.restore();
}

/** The colour of a wall touching the hot reservoir, the cold one, or neither. */
export const engineWallColour = (contact: Contact): string =>
  contact === 'hot' ? INK.hot : contact === 'cold' ? INK.cold : '#334155';

/** Screen layout of the particle engine's cylinder: the gas starts at `x0` and one unit is `scale` pixels. */
export interface CylinderLayout {
  x0: number;
  y0: number;
  scale: number;
}

export function cylinderLayout(width: number, height: number, longest: number): CylinderLayout {
  const scale = Math.min((width - 76) / longest, height - 62);
  return { x0: 26, y0: (height - scale) / 2 + 4, scale };
}

/** The gas, its three fixed walls (glowing with whatever they touch) and the piston. */
export function drawCylinder(
  ctx: CanvasRenderingContext2D,
  engine: ParticleEngine,
  { x0, y0, scale }: CylinderLayout,
  thermal: number,
  longest: number,
): void {
  const { gas, contact } = engine;
  const wall = engineWallColour(contact);
  const right = x0 + gas.width * scale;
  const far = x0 + longest * scale;
  // The cylinder behind the piston, and the gas.
  ctx.fillStyle = 'rgba(148, 163, 184, 0.06)';
  ctx.fillRect(x0, y0, far - x0, scale);
  ctx.fillStyle = INK.panel;
  ctx.fillRect(x0, y0, gas.width * scale, scale);
  ctx.save();
  if (contact !== 'insulated') {
    ctx.shadowColor = wall;
    ctx.shadowBlur = 14;
  }
  ctx.fillStyle = wall;
  ctx.fillRect(x0 - 10, y0 - 10, 10, scale + 20);
  ctx.fillRect(x0, y0 - 10, far - x0, 10);
  ctx.fillRect(x0, y0 + scale, far - x0, 10);
  ctx.restore();
  const r = Math.max(1.6, gas.r[0] * scale);
  for (let i = 0; i < gas.n; i++) {
    const speed = Math.hypot(gas.vx[i], gas.vy[i]);
    disc(ctx, x0 + gas.x[i] * scale, y0 + scale - gas.y[i] * scale, r, heatColour(speed / (2.2 * thermal)));
  }
  // The piston and its handle.
  ctx.fillStyle = '#64748b';
  ctx.fillRect(right, y0 + 1, 12, scale - 2);
  ctx.fillRect(right + 12, y0 + scale / 2 - 4, 22, 8);
  ctx.fillStyle = INK.work;
  ctx.fillRect(right + 34, y0 + scale / 2 - 16, 8, 32);
  if (Math.abs(gas.piston.v) > 0.01) arrow(ctx, right + 6, y0 + scale + 2, Math.sign(gas.piston.v) * 18, 0, INK.work, 2);
}

/** Horizontal bars growing either way from a zero line, each with its name and value. */
export function drawAccountBars(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  rows: { name: string; value: number; text: string; colour: string }[],
  scale: number,
  rowHeight = 24,
): void {
  const zero = x + w * 0.36;
  const room = w * 0.5;
  ctx.save();
  ctx.font = '12px ui-sans-serif, system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  rows.forEach((row, i) => {
    const cy = y + (i + 0.5) * rowHeight;
    const length = Math.max(-w * 0.1, Math.min(room, (row.value / scale) * room));
    ctx.fillStyle = row.colour;
    ctx.globalAlpha = 0.8;
    ctx.fillRect(Math.min(zero, zero + length), cy - 6, Math.abs(length), 12);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
    ctx.fillStyle = INK.text;
    ctx.fillText(row.name, x, cy);
    ctx.fillStyle = row.colour;
    ctx.fillText(row.text, Math.max(zero + length, zero) + 6, cy);
  });
  line(ctx, zero, y, zero, y + rows.length * rowHeight, INK.axis, 1);
  ctx.restore();
}
