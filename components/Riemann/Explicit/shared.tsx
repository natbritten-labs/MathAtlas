'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { Plot } from '@/components/Complexity/shared/canvas';
import { extendZeroSearch, zeroSearchState } from '@/lib/rh/zeta';
import { useChunkedLoop } from '../shared/canvas';

/**
 * The first `count` zeros on the critical line, found by this browser. The
 * search is the module's cached one (`extendZeroSearch`), run a few
 * milliseconds a frame; `found` rises as it goes. Zeros another demo has
 * already found are there at once.
 */
export function useZeros(count: number): { zeros: number[]; found: number; ready: boolean } {
  const [found, setFound] = useState(0);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setFound(zeroSearchState().zeros.length);
    setMounted(true);
  }, []);
  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      let have = zeroSearchState().zeros.length;
      while (have < count && performance.now() - start < budgetMs) have = extendZeroSearch(20).zeros.length;
      setFound(have);
      return have < count;
    },
    mounted && found < count,
    { budgetMs: 8 },
  );
  const zeros = mounted ? zeroSearchState().zeros : [];
  return { zeros, found: Math.min(found, zeros.length), ready: mounted && found >= count };
}

/**
 * Advances a count while something plays: slowly at first, where each new
 * zero changes the picture, then in proportion to the count. Returns a
 * function to call once a frame with the current count.
 */
export function usePlayClock(slowest: number, growth: number): (count: number, playing: boolean) => number {
  const last = useRef(0);
  const carry = useRef(0);
  return (count, playing) => {
    const now = performance.now();
    const dt = Math.min(0.1, (now - last.current) / 1000);
    last.current = now;
    if (!playing) {
      carry.current = 0;
      return count;
    }
    carry.current += dt * Math.max(slowest, count * growth);
    const whole = Math.floor(carry.current);
    carry.current -= whole;
    return count + whole;
  };
}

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

/** A thin progress bar with a caption, shown while the browser is still computing. */
export function Progress({ fraction, name, children }: { fraction: number; name: string; children: React.ReactNode }) {
  const percent = Math.round(100 * Math.max(0, Math.min(1, fraction)));
  return (
    <div className="flex flex-wrap items-center gap-3">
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
      <span className="font-mono text-xs tabular-nums text-muted-foreground">{children}</span>
    </div>
  );
}

/** A whole number with thousands separators. */
export function grouped(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

/**
 * Stroke a staircase from a table of its values at whole numbers: flat
 * between whole numbers, with a vertical riser wherever the value changes.
 */
export function drawStaircase(
  ctx: CanvasRenderingContext2D,
  plot: Plot,
  table: ArrayLike<number>,
  from: number,
  to: number,
  colour: string,
  { width = 2, offset = () => 0, scaleX = (x: number) => x }: {
    width?: number;
    /** Subtracted from the table value at x, for plotting a staircase less a smooth curve. */
    offset?: (x: number) => number;
    /** Position of x on the plot's axis (ln x, say). */
    scaleX?: (x: number) => number;
  } = {},
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(plot.left, plot.top, plot.width, plot.height);
  ctx.clip();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  const first = Math.floor(from);
  const sloped = offset(from) !== 0 || offset(to) !== 0;
  ctx.moveTo(plot.x(scaleX(from)), plot.y(table[first] - offset(from)));
  for (let n = first + 1; n <= Math.ceil(to); n++) {
    const end = Math.min(n, to);
    if (sloped) {
      // Between whole numbers the staircase is flat, so the difference follows the smooth curve.
      const start = Math.max(n - 1, from);
      for (let k = 1; k <= 4; k++) {
        const x = start + ((end - start) * k) / 4;
        ctx.lineTo(plot.x(scaleX(x)), plot.y(table[n - 1] - offset(x)));
      }
    } else {
      ctx.lineTo(plot.x(scaleX(end)), plot.y(table[n - 1]));
    }
    if (n <= to && table[n] !== table[n - 1]) ctx.lineTo(plot.x(scaleX(n)), plot.y(table[n] - offset(n)));
  }
  ctx.stroke();
  ctx.restore();
}

/** A vertical hairline across a plot at the plot coordinate x. */
export function hairline(ctx: CanvasRenderingContext2D, plot: Plot, x: number, colour: string, dash: number[] = [3, 3]) {
  const px = plot.x(x);
  if (px < plot.left - 0.5 || px > plot.left + plot.width + 0.5) return;
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(px, plot.top);
  ctx.lineTo(px, plot.top + plot.height);
  ctx.stroke();
  ctx.restore();
}
