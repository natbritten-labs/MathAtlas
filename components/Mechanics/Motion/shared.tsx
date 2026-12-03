'use client';

import React, { useEffect, useState } from 'react';
import type { Plot } from '@/components/Complexity/shared/canvas';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { INK, drawAxes, label, makePlot, useAnimationLoop } from '../shared/canvas';

/** Small helpers shared by the three "Describing Motion" demos. */

export const DEG = Math.PI / 180;

export const clamp = (value: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, value));

/** A number to a fixed number of decimals, with its unit. */
export const withUnit = (value: number, decimals: number, unit: string) => `${fixed(value, decimals)} ${unit}`;

/** A coloured mark with a caption, for the legend under a chart. */
export function Key({ colour, dashed, children }: { colour: string; dashed?: boolean; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1.5">
      {dashed ? (
        <span className="inline-block h-0 w-4 border-t-2 border-dashed" style={{ borderColor: colour }} />
      ) : (
        <span className="inline-block h-2 w-2 rounded-full" style={{ background: colour }} />
      )}
      <span>{children}</span>
    </span>
  );
}

/** A row of legend keys. */
export function Legend({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">{children}</div>;
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const GRAPH_MARGIN = { left: 44, right: 12, top: 20, bottom: 22 };

/** A plot occupying a rectangle of a larger canvas. */
export function boxPlot(
  width: number,
  height: number,
  box: Box,
  xRange: [number, number],
  yRange: [number, number],
  bottom = GRAPH_MARGIN.bottom,
): Plot {
  return makePlot(width, height, xRange, yRange, {
    left: box.x + GRAPH_MARGIN.left,
    right: width - (box.x + box.w) + GRAPH_MARGIN.right,
    top: box.y + GRAPH_MARGIN.top,
    bottom: height - (box.y + box.h) + bottom,
  });
}

/** The value at a pixel height of a plot made with `yRange`. */
export function plotValueAt(plot: Plot, yRange: [number, number], py: number): number {
  return yRange[0] + (1 - (py - plot.top) / plot.height) * (yRange[1] - yRange[0]);
}

/** A range that takes in zero and every value, with a little headroom and a minimum half-height. */
export function rangeAround(values: ArrayLike<number>, floor: number, symmetric = true): [number, number] {
  let lo = 0;
  let hi = 0;
  for (let i = 0; i < values.length; i++) {
    if (values[i] < lo) lo = values[i];
    if (values[i] > hi) hi = values[i];
  }
  if (symmetric) {
    const m = Math.max(floor, 1.15 * Math.max(-lo, hi));
    return [-m, m];
  }
  const pad = 0.08 * Math.max(hi - lo, floor);
  return [lo < 0 ? lo - pad : 0, Math.max(hi + pad, lo + floor)];
}

/**
 * Axes for a quantity against time in a rectangle of the canvas, with the
 * title written inside the top-left corner and a line at zero. Returns the
 * plot so the caller can draw the curve.
 */
export function timeAxes(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  box: Box,
  tRange: [number, number],
  yRange: [number, number],
  title: string,
  colour: string,
  xLabel?: string,
): Plot {
  const plot = boxPlot(width, height, box, tRange, yRange, xLabel ? 36 : GRAPH_MARGIN.bottom);
  const span = yRange[1] - yRange[0];
  const decimals = span < 0.5 ? 2 : span < 5 ? 1 : 0;
  drawAxes(ctx, plot, niceTicks(tRange[0], tRange[1], box.w < 260 ? 3 : 5), niceTicks(yRange[0], yRange[1], 4), {
    xLabel,
    fmtY: (v) => fixed(v, decimals),
    fmtX: (v) => String(Number(v.toPrecision(6))),
  });
  if (yRange[0] < 0 && yRange[1] > 0) {
    ctx.save();
    ctx.strokeStyle = INK.axis;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(plot.left, plot.y(0));
    ctx.lineTo(plot.left + plot.width, plot.y(0));
    ctx.stroke();
    ctx.restore();
  }
  label(ctx, title, plot.left + 2, box.y + 10, colour);
  return plot;
}

/** A vertical time cursor across a plot. */
export function cursorLine(ctx: CanvasRenderingContext2D, plot: Plot, x: number, colour: string = INK.text) {
  const px = plot.x(x);
  if (px < plot.left - 0.5 || px > plot.left + plot.width + 0.5) return;
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(px, plot.top);
  ctx.lineTo(px, plot.top + plot.height);
  ctx.stroke();
  ctx.restore();
}

export interface Playback {
  /** Simulated time, s. */
  t: number;
  playing: boolean;
  slow: boolean;
  /** True once the motion has run to its end. */
  finished: boolean;
  setSlow: (slow: boolean) => void;
  /** Jump to a time and pause. */
  seek: (t: number) => void;
  /** Start from the beginning. */
  restart: () => void;
  /** Play, pause, or start again if at the end. */
  toggle: () => void;
  /** Pause and move on by `dt` seconds. */
  step: (dt: number) => void;
  /** Back to the start, paused. */
  reset: () => void;
}

/**
 * A clock that plays a precomputed motion in real time (or at quarter speed)
 * and stops at its end. The physics is stepped beforehand with a small fixed
 * step by the library; the clock only chooses which instant to show.
 * `initial` is the time shown before the reader touches anything (Infinity
 * for the end of the motion).
 */
export function usePlayback(duration: number, initial = 0): Playback {
  const [time, setTime] = useState(initial);
  const [playing, setPlaying] = useState(false);
  const [slow, setSlow] = useState(false);
  const t = Math.min(time, duration);
  const finished = t >= duration;
  useAnimationLoop((dt) => setTime((prev) => Math.min(duration, prev + dt * (slow ? 0.25 : 1))), playing);
  useEffect(() => {
    if (playing && finished) setPlaying(false);
  }, [playing, finished]);
  return {
    t,
    playing,
    slow,
    finished,
    setSlow,
    seek: (to) => {
      setPlaying(false);
      setTime(clamp(to, 0, duration));
    },
    restart: () => {
      setTime(0);
      setPlaying(true);
    },
    toggle: () => {
      if (finished) {
        setTime(0);
        setPlaying(true);
      } else setPlaying((p) => !p);
    },
    step: (dt) => {
      setPlaying(false);
      setTime(finished ? 0 : Math.min(duration, t + dt));
    },
    reset: () => {
      setPlaying(false);
      setTime(0);
    },
  };
}

/** Play / Pause, Step, Reset and slow motion for a `usePlayback` clock. */
export function PlaybackButtons({
  playback,
  startLabel = 'Play',
  stepSeconds = 0.1,
}: {
  playback: Playback;
  startLabel?: string;
  stepSeconds?: number;
}) {
  return (
    <>
      <ActionButton primary onClick={playback.toggle}>
        {playback.playing ? 'Pause' : playback.finished ? `${startLabel} again` : playback.t > 0 ? 'Resume' : startLabel}
      </ActionButton>
      <ActionButton onClick={() => playback.step(stepSeconds)} title={`Move on by ${stepSeconds} s`}>
        Step
      </ActionButton>
      <ActionButton onClick={playback.reset}>Reset</ActionButton>
      <ToggleButton pressed={playback.slow} onPressedChange={playback.setSlow}>
        Slow motion ¼×
      </ToggleButton>
    </>
  );
}

export interface ComparisonRow {
  key: string;
  what: React.ReactNode;
  formula: React.ReactNode;
  predicted: string;
  measured: string;
}

/** A formula's value beside what the simulation measured. */
export function ComparisonTable({ rows, caption }: { rows: ComparisonRow[]; caption: string }) {
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full min-w-[520px] text-left text-xs">
        <caption className="sr-only">{caption}</caption>
        <thead className="text-muted-foreground">
          <tr>
            <th className="py-1 pr-3 font-medium">Quantity</th>
            <th className="py-1 pr-3 font-medium">Formula</th>
            <th className="py-1 pr-3 text-right font-medium">Formula’s value</th>
            <th className="py-1 text-right font-medium">Simulation</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} className="border-t align-top">
              <td className="py-1.5 pr-3">{row.what}</td>
              <td className="whitespace-nowrap py-1.5 pr-3">{row.formula}</td>
              <td className="whitespace-nowrap py-1.5 pr-3 text-right font-mono tabular-nums">{row.predicted}</td>
              <td className="whitespace-nowrap py-1.5 text-right font-mono tabular-nums">{row.measured}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
