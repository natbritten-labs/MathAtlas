'use client';

import React from 'react';
import type { SurfaceLoop } from '@/lib/poincare/loops';
import { GLUE, INK, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';

/** Small 2D companions to "Lasso it": the length of the loop step by step, and the torus cut open into a square. */

const TAU = 2 * Math.PI;

/** Every k-th entry of a long history, so the chart never draws more than about 400 points. */
function thin(values: readonly number[]): [number, number][] {
  const k = Math.max(1, Math.ceil(values.length / 400));
  const out: [number, number][] = [];
  for (let i = 0; i < values.length; i += k) out.push([i, values[i]]);
  if (values.length > 0 && (values.length - 1) % k !== 0) out.push([values.length - 1, values[values.length - 1]]);
  return out;
}

const niceStep = (span: number, target: number) => {
  const raw = span / Math.max(1, target);
  const p = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 5, 10].map((m) => m * p).find((s) => s >= raw) ?? raw;
};

export function LengthChart({ lengths, floor, tone, version }: { lengths: number[]; floor: number | null; tone: string; version: number }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      if (lengths.length === 0) return;
      const steps = Math.max(50, lengths.length - 1);
      const top = Math.max(lengths[0], floor ?? 0) * 1.08 || 1;
      const plot = makePlot(width, height, [0, steps], [0, top], { left: 44, right: 12, top: 12, bottom: 34 });
      const xs = niceStep(steps, 4);
      const ys = niceStep(top, 4);
      const xTicks: number[] = [];
      for (let x = 0; x <= steps + 1e-9; x += xs) xTicks.push(x);
      const yTicks: number[] = [];
      for (let y = 0; y <= top + 1e-9; y += ys) yTicks.push(Math.round(y * 1000) / 1000);
      drawAxes(ctx, plot, xTicks, yTicks, { xLabel: 'steps', fmtY: (v) => String(v) });
      if (floor !== null) {
        drawCurve(ctx, plot, [[0, floor], [steps, floor]], INK.bad, 1.5, [6, 4]);
        label(ctx, 'no loop like this is shorter', plot.left + plot.width - 4, plot.y(floor) - 9, INK.bad, 'right');
      }
      drawCurve(ctx, plot, thin(lengths), tone, 2.2);
      label(ctx, 'length', plot.left + 6, plot.top + 8, INK.dim);
    },
    [version, lengths.length, floor, tone],
  );
  return <canvas ref={ref} className="h-[180px] w-full" aria-label="Length of the loop against the number of steps" />;
}

/**
 * The torus cut open along two circles into a square: u across (round the central hole), v up (round the
 * tube). Opposite sides are glued, so a loop leaving on the right comes back on the left; the number of
 * times it crosses each pair of sides is its winding numbers.
 */
export function TorusSquare({ loop, tone, version }: { loop: SurfaceLoop | null; tone: string; version: number }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const side = Math.min(width - 56, height - 44);
      const x0 = (width - side) / 2 + 8;
      const y0 = 10;
      const sx = (u: number) => x0 + (u / TAU) * side;
      const sy = (v: number) => y0 + side - (v / TAU) * side;
      ctx.fillStyle = INK.surfaceSoft;
      ctx.fillRect(x0, y0, side, side);
      // Glued sides: a (bottom and top), b (left and right), with matching arrows.
      const edge = (ax: number, ay: number, bx: number, by: number, colour: string) => {
        ctx.save();
        ctx.strokeStyle = colour;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
        const mx = (ax + bx) / 2;
        const my = (ay + by) / 2;
        const len = Math.hypot(bx - ax, by - ay);
        const ux = (bx - ax) / len;
        const uy = (by - ay) / len;
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.moveTo(mx + ux * 6, my + uy * 6);
        ctx.lineTo(mx - ux * 5 - uy * 5, my - uy * 5 + ux * 5);
        ctx.lineTo(mx - ux * 5 + uy * 5, my - uy * 5 - ux * 5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };
      edge(sx(0), sy(0), sx(TAU), sy(0), GLUE[0]);
      edge(sx(0), sy(TAU), sx(TAU), sy(TAU), GLUE[0]);
      edge(sx(0), sy(0), sx(0), sy(TAU), GLUE[1]);
      edge(sx(TAU), sy(0), sx(TAU), sy(TAU), GLUE[1]);
      label(ctx, 'round the hole →', x0 + side / 2, y0 + side + 14, INK.dim, 'center');
      ctx.save();
      ctx.translate(x0 - 14, y0 + side / 2);
      ctx.rotate(-Math.PI / 2);
      label(ctx, 'round the tube →', 0, 0, INK.dim, 'center');
      ctx.restore();

      if (!loop || loop.surface.kind !== 'torus' || loop.points.length < 2) return;
      // Draw each segment mod 2π, splitting it where it leaves the square.
      const pts = [...loop.points, [loop.points[0][0] + TAU * loop.winding[0], loop.points[0][1] + TAU * loop.winding[1]]];
      ctx.save();
      ctx.beginPath();
      ctx.rect(x0, y0, side, side);
      ctx.clip();
      ctx.strokeStyle = tone;
      ctx.lineWidth = 2.2;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i + 1 < pts.length; i++) {
        const [u0, v0] = pts[i];
        const [u1, v1] = pts[i + 1];
        // Shift the segment so its start lies in [0, 2π)², and draw it also shifted by ±2π so that
        // the part beyond an edge shows up across the square.
        const ku = Math.floor(u0 / TAU);
        const kv = Math.floor(v0 / TAU);
        for (const du of [-1, 0, 1])
          for (const dv of [-1, 0, 1]) {
            const ou = (du - ku) * TAU;
            const ov = (dv - kv) * TAU;
            ctx.moveTo(sx(u0 + ou), sy(v0 + ov));
            ctx.lineTo(sx(u1 + ou), sy(v1 + ov));
          }
      }
      ctx.stroke();
      ctx.restore();
    },
    [version, loop, tone],
  );
  return <canvas ref={ref} className="h-[200px] w-full" aria-label="The torus cut open into a square, with the loop drawn on it" />;
}
