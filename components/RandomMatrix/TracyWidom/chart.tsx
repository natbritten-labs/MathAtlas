'use client';

import React, { useEffect, useRef } from 'react';

/**
 * The one histogram this module draws, over and over.
 *
 * Six demos across four lessons put a sample of numbers next to a reference
 * curve and ask whether they agree, so the drawing lives in one place and the
 * demos differ only in what they sample. The canvas is dark at every theme —
 * a spectrum reads better on black, and the page around it is dark anyway.
 */

const EDGE_CANVAS_BACKGROUND = '#061016';

interface ReferenceCurve {
  label: string;
  colour: string;
  /** Density at x, in the same units as the histogram. */
  f: (x: number) => number;
  dashed?: boolean;
}

interface Marker {
  at: number;
  label: string;
  colour: string;
}

interface HistogramChartProps {
  samples: readonly number[];
  min: number;
  max: number;
  bins?: number;
  curves?: ReferenceCurve[];
  markers?: Marker[];
  height?: number;
  barColour?: string;
  xLabel?: string;
  /** Drawn top-right, for a running sample count or a fitted number. */
  note?: string;
}

/** Bin samples into a density over [min, max]. */
function binDensity(
  samples: readonly number[],
  min: number,
  max: number,
  bins: number,
): { binWidth: number; centres: number[]; density: number[]; used: number } {
  const binWidth = (max - min) / bins;
  const counts = new Array<number>(bins).fill(0);
  let used = 0;
  for (const s of samples) {
    const bin = Math.floor((s - min) / binWidth);
    if (bin >= 0 && bin < bins) {
      counts[bin]++;
      used++;
    }
  }
  return {
    binWidth,
    centres: Array.from({ length: bins }, (_, i) => min + (i + 0.5) * binWidth),
    // Normalised by the total sample count, not the in-range count, so a
    // histogram that spills outside the window visibly fails to reach the curve
    // rather than quietly rescaling itself to fit.
    density: counts.map((c) => (samples.length === 0 ? 0 : c / (samples.length * binWidth))),
    used,
  };
}

export function HistogramChart({
  samples,
  min,
  max,
  bins = 40,
  curves = [],
  markers = [],
  height = 260,
  barColour = '#22d3ee',
  xLabel,
  note,
}: HistogramChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const draw = () => {
      const width = canvas.clientWidth;
      const boxHeight = canvas.clientHeight;
      if (width === 0 || boxHeight === 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== width * dpr || canvas.height !== boxHeight * dpr) {
        canvas.width = width * dpr;
        canvas.height = boxHeight * dpr;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = EDGE_CANVAS_BACKGROUND;
      ctx.fillRect(0, 0, width, boxHeight);

      const padLeft = 8;
      const padRight = 8;
      const padTop = 16;
      const padBottom = 26;
      const plotWidth = width - padLeft - padRight;
      const plotHeight = boxHeight - padTop - padBottom;
      if (plotWidth <= 0 || plotHeight <= 0) return;

      const hist = binDensity(samples, min, max, bins);
      let peak = 0;
      for (const d of hist.density) peak = Math.max(peak, d);
      for (const curve of curves) {
        for (let i = 0; i <= 60; i++) {
          peak = Math.max(peak, curve.f(min + ((max - min) * i) / 60));
        }
      }
      if (peak <= 0) peak = 1;
      peak *= 1.12;

      const toX = (x: number) => padLeft + ((x - min) / (max - min)) * plotWidth;
      const toY = (d: number) => padTop + plotHeight - (d / peak) * plotHeight;

      // Baseline.
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padLeft, toY(0));
      ctx.lineTo(width - padRight, toY(0));
      ctx.stroke();

      // Bars.
      const barWidth = plotWidth / bins;
      ctx.fillStyle = barColour;
      ctx.globalAlpha = 0.55;
      for (let i = 0; i < bins; i++) {
        const d = hist.density[i];
        if (d <= 0) continue;
        const y = toY(d);
        ctx.fillRect(toX(hist.centres[i]) - barWidth / 2, y, Math.max(1, barWidth - 1), toY(0) - y);
      }
      ctx.globalAlpha = 1;

      // Reference curves.
      for (const curve of curves) {
        ctx.strokeStyle = curve.colour;
        ctx.lineWidth = 2;
        ctx.setLineDash(curve.dashed ? [5, 4] : []);
        ctx.beginPath();
        const steps = Math.max(120, Math.floor(plotWidth));
        for (let i = 0; i <= steps; i++) {
          const x = min + ((max - min) * i) / steps;
          const y = toY(curve.f(x));
          if (i === 0) ctx.moveTo(toX(x), y);
          else ctx.lineTo(toX(x), y);
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Vertical markers.
      for (const marker of markers) {
        if (marker.at < min || marker.at > max) continue;
        ctx.strokeStyle = marker.colour;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(toX(marker.at), padTop);
        ctx.lineTo(toX(marker.at), toY(0));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = marker.colour;
        ctx.font = '10px ui-sans-serif, system-ui, sans-serif';
        const textWidth = ctx.measureText(marker.label).width;
        const anchor = Math.min(toX(marker.at) + 4, width - padRight - textWidth);
        ctx.fillText(marker.label, Math.max(padLeft, anchor), padTop + 9);
      }

      // Legend.
      ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
      let legendY = padTop + 11;
      for (const curve of curves) {
        ctx.fillStyle = curve.colour;
        ctx.fillRect(width - padRight - 120, legendY - 7, 12, 3);
        ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
        ctx.fillText(curve.label, width - padRight - 104, legendY);
        legendY += 15;
      }
      if (note) {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.9)';
        ctx.fillText(note, padLeft + 2, padTop + 11);
      }

      // x axis ticks.
      ctx.fillStyle = 'rgba(148, 163, 184, 0.9)';
      ctx.font = '10px ui-monospace, monospace';
      const tickCount = 5;
      for (let i = 0; i <= tickCount; i++) {
        const x = min + ((max - min) * i) / tickCount;
        const label = Math.abs(x) < 1e-9 ? '0' : x.toFixed(Math.abs(max - min) > 12 ? 0 : 1);
        const tx = toX(x);
        ctx.beginPath();
        ctx.moveTo(tx, toY(0));
        ctx.lineTo(tx, toY(0) + 4);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
        ctx.stroke();
        const w = ctx.measureText(label).width;
        ctx.fillText(label, Math.min(Math.max(tx - w / 2, 2), width - w - 2), toY(0) + 15);
      }
      if (xLabel) {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.75)';
        ctx.font = '10px ui-sans-serif, system-ui, sans-serif';
        const w = ctx.measureText(xLabel).width;
        ctx.fillText(xLabel, width - padRight - w, boxHeight - 3);
      }
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [samples, min, max, bins, curves, markers, barColour, xLabel, note]);

  return <canvas ref={canvasRef} className="w-full block" style={{ height }} />;
}

/** The stat readout used under most of the demos in this module. */
export function Stat({
  value,
  label,
  tone = 'cyan',
}: {
  value: string;
  label: string;
  tone?: 'cyan' | 'amber' | 'muted';
}) {
  const colour =
    tone === 'cyan'
      ? 'text-module'
      : tone === 'amber'
        ? 'text-amber-600 dark:text-amber-400'
        : 'text-foreground/80';
  return (
    <div>
      <div className={`text-lg font-bold font-mono truncate ${colour}`}>{value}</div>
      <div className="text-[10px] text-muted-foreground leading-tight">{label}</div>
    </div>
  );
}

export const DEMO_SHELL =
  'overflow-hidden rounded-xl border bg-card shadow-sm';
