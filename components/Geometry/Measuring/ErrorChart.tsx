'use client';

import React from 'react';
import { bestStandingDistance, linearHeightError, oneAngleError } from '@/lib/geometry/survey';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { fmt } from './format';

/**
 * How much a reading error of ±δ moves the one-angle height, against where
 * you stand: the half-width of the band of heights (measured from the two
 * extreme readings) and the linear prediction (d² + h′²)δ/d, smallest at
 * d = h′.
 */
export function ErrorChart({
  aboveEye,
  error,
  distance,
  eye,
  minDistance,
  maxDistance,
}: {
  aboveEye: number;
  error: number;
  distance: number;
  eye: number;
  minDistance: number;
  maxDistance: number;
}) {
  const best = bestStandingDistance(aboveEye, error);
  const half = (d: number) => {
    const e = oneAngleError(d, Math.atan2(aboveEye, d), error, eye);
    return e && e.high !== null ? (e.high - e.low) / 2 : NaN;
  };
  const here = half(distance);

  const ref = useCanvas(
    (ctx, width, height) => {
      if (!(error > 0) || !best) {
        const plot = makePlot(width, height, [0, maxDistance], [0, 1], { left: 46, right: 14, top: 10, bottom: 36 });
        drawAxes(ctx, plot, ticksFor(maxDistance), [], { xLabel: 'distance from the tower (m)' });
        label(ctx, 'No reading error: every distance gives the exact height.', plot.left + plot.width / 2, plot.top + plot.height / 2, INK.dim, 'center');
        return;
      }
      const yMax = Math.max(3 * best.error, Number.isFinite(here) ? here * 1.25 : 0, 0.05);
      const plot = makePlot(width, height, [0, maxDistance], [0, yMax], { left: 46, right: 14, top: 10, bottom: 36 });
      drawAxes(ctx, plot, ticksFor(maxDistance), niceY(yMax), { xLabel: 'distance from the tower (m)', fmtY: (v) => fmt(v, yMax < 2 ? 1 : 0) });
      const xs: number[] = [];
      for (let d = minDistance; d <= maxDistance + 1e-9; d += (maxDistance - minDistance) / 240) xs.push(d);
      drawCurve(ctx, plot, xs.map((d) => [d, half(d)] as [number, number]), INK.measured, 2);
      drawCurve(ctx, plot, xs.map((d) => [d, linearHeightError(d, aboveEye, error) ?? NaN] as [number, number]), INK.exact, 2, [5, 4]);
      // The best place to stand, d = h′.
      const bx = plot.x(best.distance);
      ctx.save();
      ctx.strokeStyle = INK.result;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(bx, plot.top);
      ctx.lineTo(bx, plot.top + plot.height);
      ctx.stroke();
      ctx.restore();
      disc(ctx, bx, plot.y(best.error), 5, INK.result);
      label(ctx, `best: d = h′ = ${fmt(best.distance, 1)} m`, Math.min(bx + 8, plot.left + plot.width - 150), plot.top + 14, INK.result);
      if (Number.isFinite(here)) disc(ctx, plot.x(distance), plot.y(Math.min(here, yMax)), 6, INK.handle);
    },
    [aboveEye, error, distance, eye, minDistance, maxDistance],
  );

  return (
    <div className="space-y-1">
      <canvas
        ref={ref}
        className="h-[170px] w-full"
        aria-label={
          best && error > 0
            ? `Height error against distance from the tower. It is smallest at ${fmt(best.distance, 1)} metres, where it is about ${fmt(best.error, 2)} metres; the blue dot is where the observer stands.`
            : 'Height error against distance: with no reading error it is zero everywhere.'
        }
      />
      <p className="text-xs text-muted-foreground">
        Half the spread of possible heights against where you stand (slate, from the two extreme readings) and the
        estimate (d² + h′²)δ ÷ d (teal, dashed). Both are smallest near d = h′, an elevation of 45°.
      </p>
    </div>
  );
}

function ticksFor(max: number): number[] {
  const step = max > 80 ? 20 : 10;
  const out: number[] = [];
  for (let x = 0; x <= max + 1e-9; x += step) out.push(x);
  return out;
}

function niceY(max: number): number[] {
  const raw = max / 4;
  const p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((k) => k * p).find((s) => s >= raw) ?? raw;
  const out: number[] = [];
  for (let y = 0; y <= max + 1e-9; y += step) out.push(y);
  return out;
}
