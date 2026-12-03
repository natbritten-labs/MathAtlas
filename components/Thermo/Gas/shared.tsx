'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Gas } from '@/lib/thermo/gas';
import { INK, disc, heatColour, useAnimationLoop, type makePlot } from '../shared/canvas';

/** Small pieces shared by the three "A Gas in a Box" demos. */

type Plot = ReturnType<typeof makePlot>;

/** Whether an element is on screen: attach the second value as its ref. Simulations wait until they are seen. */
export function useVisible(): [boolean, (node: HTMLElement | null) => void] {
  const [node, setNode] = useState<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!node) return;
    const observer = new IntersectionObserver((entries) => setVisible(entries[entries.length - 1].isIntersecting), {
      rootMargin: '-60px',
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);
  return [visible, setNode];
}

/**
 * Drive a simulation held in refs. `step(h)` advances it by one slice of
 * simulated time; as many slices are taken as the frame needs, within a budget
 * of about 10 ms, so a hard case slows the clock down and never the page.
 */
export function useGasLoop(step: (h: number) => void, running: boolean, speed: number, slice = 1 / 120) {
  const [tick, setTick] = useState(0);
  const clock = useRef(0);
  const redraw = useCallback(() => setTick((t) => (t + 1) % 1_000_000), []);
  const advance = (dt: number) => {
    clock.current += dt * speed;
    const deadline = performance.now() + 10;
    while (clock.current >= slice && performance.now() < deadline) {
      clock.current -= slice;
      step(slice);
    }
    clock.current = Math.min(clock.current, 2 * slice);
    redraw();
  };
  useAnimationLoop(advance, running);
  return { tick, advance, redraw };
}

/** Where a box of gas sits in the picture: pixel position of its bottom-left corner, and pixels per unit. */
export interface Frame {
  x: number;
  y: number;
  scale: number;
}

/** The largest frame for a world of the given size inside a pixel box, centred. */
export function fitFrame(worldW: number, worldH: number, x: number, y: number, w: number, h: number): Frame {
  const scale = Math.max(1, Math.min(w / worldW, h / worldH));
  return { x: x + (w - worldW * scale) / 2, y: y + (h + worldH * scale) / 2, scale };
}

/** The discs of a gas coloured by speed: pale at about `reference`, red beyond about twice that. */
export function drawDiscs(
  ctx: CanvasRenderingContext2D,
  gas: Gas,
  frame: Frame,
  reference: number,
  ringed?: (i: number) => boolean,
): void {
  for (let i = 0; i < gas.n; i++) {
    const x = frame.x + gas.x[i] * frame.scale;
    const y = frame.y - gas.y[i] * frame.scale;
    const r = Math.max(1.6, gas.r[i] * frame.scale);
    disc(ctx, x, y, r, heatColour(Math.hypot(gas.vx[i], gas.vy[i]) / (2.5 * reference)));
    if (ringed?.(i)) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, y, r + 0.5, 0, 2 * Math.PI);
      ctx.stroke();
    }
  }
}

/** The outline of a box of gas. */
export function drawBox(ctx: CanvasRenderingContext2D, frame: Frame, x0: number, x1: number, height: number, colour: string = INK.axis): void {
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(frame.x + x0 * frame.scale, frame.y - height * frame.scale, (x1 - x0) * frame.scale, height * frame.scale);
}

/** A straight line in pixels, optionally dashed. */
export function line(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  colour: string,
  width = 1,
  dash: number[] = [],
): void {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.restore();
}

/** A measured point with its one-standard-error bar (pass NaN for none). */
export function errorDot(ctx: CanvasRenderingContext2D, plot: Plot, x: number, y: number, error: number, colour: string = INK.measured, radius = 3.5): void {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  const clampY = (v: number) => Math.max(plot.top, Math.min(plot.top + plot.height, plot.y(v)));
  if (error > 0) line(ctx, plot.x(x), clampY(y + error), plot.x(x), clampY(y - error), colour, 1.25);
  disc(ctx, plot.x(x), clampY(y), radius, colour);
}

/** Bars of a histogram over [lo, hi), as densities. */
export function drawBars(
  ctx: CanvasRenderingContext2D,
  plot: Plot,
  density: ArrayLike<number>,
  lo: number,
  hi: number,
  colour: string,
  alpha = 0.55,
): void {
  const bins = density.length;
  const width = (hi - lo) / bins;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = colour;
  for (let b = 0; b < bins; b++) {
    const x0 = plot.x(lo + b * width);
    const x1 = plot.x(lo + (b + 1) * width);
    const top = Math.max(plot.top, plot.y(density[b]));
    ctx.fillRect(x0 + 0.5, top, Math.max(1, x1 - x0 - 1), Math.max(0, plot.top + plot.height - top));
  }
  ctx.restore();
}

/** The outline of a histogram over [lo, hi). */
export function stairs(density: ArrayLike<number>, lo: number, hi: number): [number, number][] {
  const width = (hi - lo) / density.length;
  const points: [number, number][] = [];
  for (let b = 0; b < density.length; b++) points.push([lo + b * width, density[b]], [lo + (b + 1) * width, density[b]]);
  return points;
}

/** The average of the last `width` entries up to and including index i. */
export function boxcar(values: number[], i: number, width: number): number {
  const from = Math.max(0, i - width + 1);
  let s = 0;
  for (let k = from; k <= i; k++) s += values[k];
  return s / (i - from + 1);
}
