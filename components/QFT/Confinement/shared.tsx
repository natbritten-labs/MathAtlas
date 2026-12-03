'use client';

import React from 'react';
import type { Estimate } from '@/lib/qft/lattice-gauge';
import { INK, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { errorPoint, fixed, niceTicks, verticalMarker } from '../Vacuum/plot';

/** A labelled heading for one panel of a demo. */
export function PanelHeading({ step, title, children }: { step: string; title: string; children: React.ReactNode }) {
  return (
    <div className="border-t px-4 pb-2 pt-4 first:border-t-0">
      <h4 className="text-sm font-semibold text-foreground">
        <span className="mr-2 font-mono text-xs text-muted-foreground">{step}</span>
        {title}
      </h4>
      <p className="mt-1 text-xs text-muted-foreground">{children}</p>
    </div>
  );
}

/** A thin progress bar with its percentage, for scans and thermalisation. */
export function Progress({ fraction, idle, name }: { fraction: number; idle?: string; name: string }) {
  const percent = Math.round(100 * Math.max(0, Math.min(1, fraction)));
  return (
    <>
      <div
        className="h-2 min-w-[120px] flex-1 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label={name}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <div className="h-full bg-primary" style={{ width: `${percent}%` }} />
      </div>
      <span className="font-mono text-xs tabular-nums text-muted-foreground">{idle ?? `${percent}%`}</span>
    </>
  );
}

/** A coloured dot with a caption, for legends beside the controls. */
export function Key({ colour, dashed, children }: { colour: string; dashed?: boolean; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1">
      {dashed ? (
        <span className="inline-block h-0 w-4 border-t-2 border-dashed" style={{ borderColor: colour }} />
      ) : (
        <span className="inline-block h-2 w-2 rounded-full" style={{ background: colour }} />
      )}
      {children}
    </span>
  );
}

export interface ScanSeries {
  colour: string;
  points: { x: number; estimate: Estimate }[];
}

interface GuideCurve {
  f: (x: number) => number;
  colour: string;
  text: string;
  /** Where along the x range (0 … 1) to write the label. */
  at: number;
  dash?: number[];
  /** Label above (−1) or below (+1) the curve. */
  side?: 1 | -1;
}

/** Measured points with error bars against a control, with optional guide curves and markers. */
export function ScanPlot({
  title,
  xLabel,
  series,
  xRange,
  yRange,
  marker,
  reference,
  curves = [],
  decimals = 1,
  ariaLabel,
}: {
  title: string;
  xLabel: string;
  series: ScanSeries[];
  xRange: [number, number];
  /** Fixed y range; grows to fit the data when omitted. */
  yRange?: [number, number];
  /** The slider's current value (solid violet line). */
  marker?: number;
  /** A fixed value of the control worth marking (dashed line). */
  reference?: { x: number; text: string; colour: string };
  curves?: GuideCurve[];
  decimals?: number;
  ariaLabel: string;
}) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const lo = yRange ? yRange[0] : 0;
      let hi = yRange ? yRange[1] : 0;
      if (!yRange) {
        for (const s of series) {
          for (const p of s.points) {
            const e = Number.isFinite(p.estimate.error) ? p.estimate.error : 0;
            if (Number.isFinite(p.estimate.value)) hi = Math.max(hi, p.estimate.value + e);
          }
        }
        hi = hi > 0 ? hi * 1.15 : 1;
      }
      const plot = makePlot(width, height, xRange, [lo, hi], { left: 44, right: 12, top: 28, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(xRange[0], xRange[1], 4), niceTicks(lo, hi, 4), {
        xLabel,
        fmtX: (v) => fixed(v, 1),
        fmtY: (v) => fixed(v, hi - lo < 2 ? decimals : 0),
      });
      if (reference) {
        verticalMarker(ctx, plot, reference.x, reference.colour);
        label(ctx, reference.text, plot.x(reference.x) + 4, plot.top + plot.height - 10, reference.colour);
      }
      for (const c of curves) {
        const pts: [number, number][] = [];
        for (let i = 0; i <= 120; i++) {
          const x = xRange[0] + ((xRange[1] - xRange[0]) * i) / 120;
          pts.push([x, c.f(x)]);
        }
        drawCurve(ctx, plot, pts, c.colour, 1.5, c.dash ?? []);
        const x = xRange[0] + c.at * (xRange[1] - xRange[0]);
        const y = Math.max(lo, Math.min(hi, c.f(x)));
        label(ctx, c.text, plot.x(x), plot.y(y) + 11 * (c.side ?? -1), c.colour, 'center');
      }
      if (marker !== undefined) verticalMarker(ctx, plot, marker, INK.accent, []);
      for (const s of series) {
        drawCurve(
          ctx,
          plot,
          s.points.map((p) => [p.x, p.estimate.value] as [number, number]),
          s.colour,
          1,
        );
        for (const p of s.points) {
          const { value, error } = p.estimate;
          errorPoint(ctx, plot, p.x, value, value - error, value + error, s.colour, 2.2);
        }
      }
      label(ctx, title, plot.left + 2, 13, INK.text);
    },
    [series, xRange, yRange, marker, reference, curves, title, xLabel, decimals],
  );
  return <canvas ref={ref} className="h-[230px] w-full" role="img" aria-label={ariaLabel} />;
}
