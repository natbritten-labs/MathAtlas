'use client';

import React from 'react';
import type { TrainWorld } from '@/lib/mechanics/frames';
import { INK, label } from '../shared/canvas';

/** Small pieces shared by the three "Moving and Spinning Frames" demos. */

/** A fictitious force: drawn dashed, because nothing exerts it. Components in screen pixels. */
export function dashedArrow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dx: number,
  dy: number,
  colour: string,
  text = '',
  width = 2,
): void {
  const length = Math.hypot(dx, dy);
  if (length < 3) return;
  const ux = dx / length;
  const uy = dy / length;
  const head = Math.min(10, 4 + width * 2, length * 0.5);
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = width;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + dx - ux * head, y + dy - uy * head);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(x + dx, y + dy);
  ctx.lineTo(x + dx - ux * head - uy * head * 0.5, y + dy - uy * head + ux * head * 0.5);
  ctx.lineTo(x + dx - ux * head + uy * head * 0.5, y + dy - uy * head - ux * head * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  if (text) {
    const align: CanvasTextAlign = ux > 0.4 ? 'left' : ux < -0.4 ? 'right' : 'center';
    label(ctx, text, x + dx + ux * 7, y + dy + uy * 11, colour, align);
  }
}

/** Stroke a list of screen points. */
export function polyline(ctx: CanvasRenderingContext2D, points: readonly (readonly [number, number])[], colour: string, width = 2, pattern: number[] = []): void {
  if (points.length < 2) return;
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.setLineDash(pattern);
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
  ctx.restore();
}

const FLOOR = 34; // pixels from the bottom of a view to the carriage floor
const CEILING = 2.7; // m

/** A view of the train from one frame of reference. */
export interface View {
  /** Pixels per metre. */
  scale: number;
  /** Coordinate, in this frame, of the left edge of the picture, m. */
  left: number;
  /** Where this frame's origin is on the platform just now, m. */
  origin: number;
}

/** Largest scale that fits a carriage in a view of the given height. */
export const heightScale = (height: number) => (height - FLOOR - 26) / CEILING;

/**
 * Draw the platform and the carriage as one observer sees them. Returns a
 * function from platform coordinates (x along the track, y above the carriage
 * floor) to pixels.
 */
export function drawTrain(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  view: View,
  train: TrainWorld['train'],
  back: number,
  front: number,
  title: string,
): (x: number, y: number) => [number, number] {
  const floor = height - FLOOR;
  const px = (x: number, y: number): [number, number] => [(x - view.origin - view.left) * view.scale, floor - y * view.scale];
  // The platform and its lamp posts, 4 m apart.
  ctx.fillStyle = 'rgba(148, 163, 184, 0.12)';
  ctx.fillRect(0, floor + 16, width, height - floor - 16);
  const first = Math.floor((view.left + view.origin) / 4) - 1;
  const count = Math.ceil(width / (4 * view.scale)) + 3;
  for (let i = first; i < first + count; i++) {
    const [x] = px(i * 4, 0);
    const [, lamp] = px(0, 2.35);
    ctx.fillStyle = 'rgba(148, 163, 184, 0.4)';
    ctx.fillRect(x - 1.5, lamp, 3, floor + 16 - lamp);
    ctx.fillRect(x - 7, lamp, 14, 3);
    label(ctx, `${i * 4} m`.replace('-', '−'), x + 4, height - 7, INK.muted);
  }
  // The carriage.
  const [x0] = px(train.x + back, 0);
  const [x1, roof] = px(train.x + front, CEILING);
  ctx.fillStyle = 'rgba(51, 65, 85, 0.45)';
  ctx.fillRect(x0, roof, x1 - x0, floor - roof);
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.7)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x0, roof, x1 - x0, floor - roof);
  ctx.fillStyle = 'rgba(203, 213, 225, 0.55)';
  ctx.fillRect(x0, floor, x1 - x0, 5);
  for (const at of [back + 0.8, back + 1.7, front - 1.7, front - 0.8]) {
    const [wx] = px(train.x + at, 0);
    ctx.beginPath();
    ctx.arc(wx, floor + 10, 6, 0, 2 * Math.PI);
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.7)';
    ctx.stroke();
    // A spoke that turns as the wheel rolls.
    const turn = (train.x * view.scale) / 6;
    ctx.beginPath();
    ctx.moveTo(wx, floor + 10);
    ctx.lineTo(wx + 6 * Math.cos(turn), floor + 10 + 6 * Math.sin(turn));
    ctx.stroke();
  }
  label(ctx, title, 10, 12, INK.text);
  return px;
}

/** A strap hanging from the carriage ceiling at `at` metres from the thrower. Returns the bob's position in pixels. */
export function drawStrap(
  ctx: CanvasRenderingContext2D,
  px: (x: number, y: number) => [number, number],
  world: TrainWorld,
  at: number,
  length: number,
): [number, number] {
  const [x0, y0] = px(world.train.x + at, CEILING);
  const [x1, y1] = px(world.train.x + at + length * Math.sin(world.strap.angle), CEILING - length * Math.cos(world.strap.angle));
  ctx.save();
  ctx.strokeStyle = INK.other;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x1, y1, 5, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.restore();
  return [x1, y1];
}

/** A little standing figure with feet at (x, y), `size` pixels tall. */
export function figure(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, colour: string): void {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x, y - size * 0.87, size * 0.12, 0, 2 * Math.PI);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, y - size * 0.75);
  ctx.lineTo(x, y - size * 0.38);
  ctx.moveTo(x - size * 0.14, y);
  ctx.lineTo(x, y - size * 0.38);
  ctx.lineTo(x + size * 0.14, y);
  ctx.stroke();
  ctx.restore();
}

/** A compact table of one row per quantity and one column per observer. */
export function ObserverTable({ head, rows }: { head: React.ReactNode[]; rows: { name: React.ReactNode; cells: React.ReactNode[]; className?: string }[] }) {
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full min-w-[16rem] text-xs">
        <thead>
          <tr className="border-b text-left text-muted-foreground">
            <th className="py-1.5 pr-2 font-medium" scope="col">
              <span className="sr-only">Quantity</span>
            </th>
            {head.map((h, i) => (
              <th key={i} className="py-1.5 pl-2 text-right font-medium" scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r} className="border-b last:border-0">
              <th className="py-1.5 pr-2 text-left font-normal text-muted-foreground" scope="row">
                {row.name}
              </th>
              {row.cells.map((cell, i) => (
                <td key={i} className={`whitespace-nowrap py-1.5 pl-2 text-right font-mono tabular-nums ${row.className ?? ''}`}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
