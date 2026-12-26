'use client';

import React from 'react';
import { paste, picture } from '@/components/Chaos/shared/kit';
import { colourAt } from './colours';

export { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
export { arrow, Callout, chart, clamp, disc, fmt, Grip, Keep, KeepPoint, Key, label, LabeledSlider, layout, Legend, line, Pair, Panel, paste, picture, PlayButtons, polyline, sci, Stage, tens, TextField, trace, useRunning, useSimLoop, type Axes, type Points } from '@/components/Chaos/shared/kit';

/**
 * Shared pieces for the lessons on partial differential equations.
 *
 * Colour code, the same in every lesson:
 *  - the solution, now:                              INK.now (periwinkle)
 *  - where it started; what the reader has drawn:    INK.start (amber), often dashed
 *  - a second solution, or a comparison:             INK.other (teal)
 *  - an exact formula:                               INK.exact (white), dashed
 *  - warnings, shocks, blow-up:                      INK.warn (rose)
 *  - walls, frames, things that do not change:       INK.wall (slate)
 */
export const INK = {
  background: '#0a0a1a',
  grid: 'rgba(148, 163, 184, 0.14)',
  axis: 'rgba(148, 163, 184, 0.5)',
  text: 'rgba(226, 232, 240, 0.92)',
  dim: 'rgba(226, 232, 240, 0.66)',
  now: '#8ea2ff',
  nowSoft: 'rgba(142, 162, 255, 0.25)',
  start: '#fbbf24',
  startSoft: 'rgba(251, 191, 36, 0.25)',
  other: '#2dd4bf',
  otherSoft: 'rgba(45, 212, 191, 0.25)',
  exact: '#f8fafc',
  warn: '#fb7185',
  warnSoft: 'rgba(251, 113, 133, 0.25)',
  wall: '#94a3b8',
};

/** True where the reader has asked for less motion. Such a page stands still at first, so demos that start from nothing show a later moment. */
export const holdsStill = (): boolean => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Two, three or four numbers in a row; two by two on a phone. */
export function Stats({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{children}</div>;
}
export function Row({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap items-center gap-2">{children}</div>;
}
export function Sliders({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-4 sm:grid-cols-2">{children}</div>;
}
/** A strip showing which colour stands for which value. */
export function Scale({ colours, from, to }: { colours: Uint8Array; from: React.ReactNode; to: React.ReactNode }) {
  const stops = Array.from({ length: 13 }, (_, i) => `rgb(${colourAt(colours, i / 12).join(',')})`).join(',');
  return (
    <span className="inline-flex items-center gap-2 text-xs text-muted-foreground">
      <span>{from}</span>
      <span aria-hidden className="inline-block h-2.5 w-28 rounded-full border border-white/10" style={{ background: `linear-gradient(90deg, ${stops}) border-box` }} />
      <span>{to}</span>
    </span>
  );
}

/** Paints numbers, row by row from the top, into a box of the canvas. `value` gives 0 to 1, or null for nothing there. */
export function paintGrid(ctx: CanvasRenderingContext2D, nx: number, ny: number, value: (i: number, x: number, y: number) => number | null, colours: Uint8Array, box: { x: number; y: number; w: number; h: number }, smooth = true) {
  const image = picture(nx, ny, (d) => {
    for (let y = 0, i = 0; y < ny; y++)
      for (let x = 0; x < nx; x++, i++) {
        const v = value(i, x, y);
        if (v === null || !Number.isFinite(v)) continue;
        const [r, g, b] = colourAt(colours, v);
        d[4 * i] = r;
        d[4 * i + 1] = g;
        d[4 * i + 2] = b;
        d[4 * i + 3] = 255;
      }
  });
  paste(ctx, image, box.x, box.y, box.w, box.h, smooth);
}

/** Writes a stroke of a curve drawn by hand into samples: everything passed over since the last point is filled in. */
export function drawInto(values: Float64Array | number[], from: readonly [number, number] | null, to: readonly [number, number]): void {
  const n = values.length;
  const [bx, by] = to;
  const [ax, ay] = from ?? to;
  const lo = Math.max(0, Math.round(Math.min(ax, bx)));
  const hi = Math.min(n - 1, Math.round(Math.max(ax, bx)));
  for (let i = lo; i <= hi; i++) values[i] = ax === bx ? by : ay + ((by - ay) * (Math.max(Math.min(ax, bx), Math.min(Math.max(ax, bx), i)) - ax)) / (bx - ax);
}
