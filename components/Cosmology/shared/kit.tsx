'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { clamp, disc, INK as BASE, label, line, polyline, SMALL } from '@/components/Relativity/shared/kit';
import { perform, type Given, type Result, type TaskName } from '@/lib/cosmology/tasks';

export { arrow, BOLD, Callout, clamp, disc, fmt, Grip, Keep, Key, label, LabeledSlider, Legend, line, Pair, Panel, PlayButtons, polyline, sci, SMALL, Stage, ticks, useRunning, useSimLoop } from '@/components/Relativity/shared/kit';

/**
 * Shared pieces for the Cosmology demos.
 *
 * Colour code, the same in every lesson:
 *  - the reader's own model or curve:              INK.model (cyan)
 *  - real measurements:                            INK.data (rose)
 *  - the standard model, for comparison:           INK.standard (emerald), usually dashed
 *  - dark matter:                                  INK.dark (violet)
 *  - ordinary matter: gas, stars, nuclei:          INK.gas (orange)
 *  - light, and the oldest light:                  INK.light (yellow)
 *  - dark energy:                                  INK.energy (fuchsia)
 *  - us, here and now:                             INK.here (white)
 */
export const INK = {
  background: BASE.background,
  grid: BASE.grid,
  axis: BASE.axis,
  text: BASE.text,
  dim: BASE.dim,
  model: '#22d3ee',
  modelSoft: 'rgba(34, 211, 238, 0.2)',
  data: '#fb7185',
  dataSoft: 'rgba(251, 113, 133, 0.35)',
  standard: '#34d399',
  standardSoft: 'rgba(52, 211, 153, 0.2)',
  dark: '#a78bfa',
  darkSoft: 'rgba(167, 139, 250, 0.25)',
  gas: '#fb923c',
  gasSoft: 'rgba(251, 146, 60, 0.25)',
  light: '#fde047',
  lightSoft: 'rgba(253, 224, 71, 0.22)',
  energy: '#e879f9',
  energySoft: 'rgba(232, 121, 249, 0.2)',
  here: '#f8fafc',
  old: '#94a3b8',
};

export interface Axes {
  x: readonly [number, number];
  y: readonly [number, number];
  /** Logarithmic axes; ranges and ticks are still given as plain values. */
  logX?: boolean;
  logY?: boolean;
  xTicks?: readonly number[];
  yTicks?: readonly number[];
  xText?: (v: number) => string;
  yText?: (v: number) => string;
  xName?: string;
  yName?: string;
  left?: number;
  right?: number;
  top?: number;
  bottom?: number;
}
export type Points = readonly (readonly [number, number])[];
/** Where things go on a chart, without drawing anything. */
export function layout(w: number, h: number, o: Axes) {
  const left = o.left ?? 40;
  const right = w - (o.right ?? 14);
  const top = o.top ?? 28;
  const bottom = h - (o.bottom ?? 40);
  const fx = o.logX ? (v: number) => Math.log10(Math.max(1e-300, v)) : (v: number) => v;
  const fy = o.logY ? (v: number) => Math.log10(Math.max(1e-300, v)) : (v: number) => v;
  const [x0, x1] = [fx(o.x[0]), fx(o.x[1])];
  const [y0, y1] = [fy(o.y[0]), fy(o.y[1])];
  // Far outside the frame is as good as at the edge of a large margin, and keeps canvases happy.
  const X = (v: number) => clamp(left + ((fx(v) - x0) / (x1 - x0)) * (right - left), -4000, 6000);
  const Y = (v: number) => clamp(bottom - ((fy(v) - y0) / (y1 - y0)) * (bottom - top), -4000, 6000);
  const back = (v: number, log?: boolean) => (log ? 10 ** v : v);
  return {
    left, right, top, bottom, X, Y,
    /** Values at a pixel, held inside the axes. */
    atX: (px: number) => back(clamp(x0 + ((px - left) / (right - left)) * (x1 - x0), Math.min(x0, x1), Math.max(x0, x1)), o.logX),
    atY: (py: number) => back(clamp(y0 + ((bottom - py) / (bottom - top)) * (y1 - y0), Math.min(y0, y1), Math.max(y0, y1)), o.logY),
  };
}
/** Draw the axes of a chart and hand back brushes that stay inside them. */
export function chart(ctx: CanvasRenderingContext2D, w: number, h: number, o: Axes) {
  const p = layout(w, h, o);
  const { left, right, top, bottom, X, Y } = p;
  const plain = (v: number) => String(Number(v.toPrecision(6))).replace('-', '−');
  for (const v of o.yTicks ?? []) {
    line(ctx, left, Y(v), right, Y(v), INK.grid);
    label(ctx, (o.yText ?? plain)(v), left - 6, Y(v), INK.dim, 'right', SMALL);
  }
  for (const v of o.xTicks ?? []) {
    line(ctx, X(v), top, X(v), bottom, INK.grid);
    label(ctx, (o.xText ?? plain)(v), X(v), bottom + 12, INK.dim, 'center', SMALL);
  }
  line(ctx, left, bottom, right, bottom, INK.axis);
  line(ctx, left, top, left, bottom, INK.axis);
  if (o.yName) label(ctx, o.yName, 8, 13, INK.dim, 'left', SMALL);
  if (o.xName) label(ctx, o.xName, (left + right) / 2, h - 9, INK.dim, 'center', SMALL);
  const inside = (f: () => void) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, top - 1, right - left, bottom - top + 2);
    ctx.clip();
    f();
    ctx.restore();
  };
  return {
    ...p,
    inside,
    curve: (pts: Points, colour: string, width = 2.2, dash: number[] = []) => inside(() => polyline(ctx, pts.filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b)).map(([a, b]) => [X(a), Y(b)] as [number, number]), colour, width, dash)),
    /** Fill between a curve and another, or the bottom. */
    fill: (pts: Points, colour: string, under?: Points) =>
      inside(() => {
        const ok = pts.filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b));
        if (ok.length < 2) return;
        ctx.fillStyle = colour;
        ctx.beginPath();
        ok.forEach(([a, b], i) => (i ? ctx.lineTo(X(a), Y(b)) : ctx.moveTo(X(a), Y(b))));
        if (under) [...under].reverse().forEach(([a, b]) => ctx.lineTo(X(a), Y(b)));
        else {
          ctx.lineTo(X(ok[ok.length - 1][0]), bottom);
          ctx.lineTo(X(ok[0][0]), bottom);
        }
        ctx.fill();
      }),
    dot: (x: number, y: number, colour: string, r = 3.5, error = 0) =>
      inside(() => {
        if (error) line(ctx, X(x), Y(y - error), X(x), Y(y + error), colour, 1.4);
        disc(ctx, X(x), Y(y), r, colour);
      }),
    upright: (x: number, colour: string, dash: number[] = [4, 4], width = 1.2) => inside(() => line(ctx, X(x), top, X(x), bottom, colour, width, dash)),
    level: (y: number, colour: string, dash: number[] = [4, 4], width = 1.2) => inside(() => line(ctx, left, Y(y), right, Y(y), colour, width, dash)),
  };
}
/** Labels that give way to those already there: call it with the most important first. */
export function tags(ctx: CanvasRenderingContext2D, w: number) {
  const taken: [number, number, number, number][] = [];
  return (text: string, x: number, y: number, colour: string = INK.dim, align: 'left' | 'center' | 'right' = 'left', font = SMALL) => {
    ctx.font = font;
    const wide = ctx.measureText(text).width;
    const left = clamp(align === 'left' ? x : align === 'center' ? x - wide / 2 : x - wide, 3, Math.max(3, w - wide - 3));
    const box: [number, number, number, number] = [left - 3, y - 8, left + wide + 3, y + 8];
    if (taken.some((t) => box[0] < t[2] && box[2] > t[0] && box[1] < t[3] && box[3] > t[1])) return false;
    taken.push(box);
    label(ctx, text, left, y, colour, 'left', font);
    return true;
  };
}
/** Points of a function, evenly spaced (or evenly in the logarithm). */
export function trace(f: (x: number) => number, a: number, b: number, n = 160, log = false): [number, number][] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const x = log ? a * (b / a) ** (i / n) : a + ((b - a) * i) / n;
    return [x, f(x)];
  });
}
/** A number of years in words: "380,000 years", "9.3 billion years". */
export function years(y: number, digits = 1): string {
  if (!Number.isFinite(y)) return 'for ever';
  const v = Math.abs(y);
  const unit = (d: number, name: string) => `${Number((v / d).toFixed(v / d >= 100 ? 0 : digits)).toLocaleString('en-GB')} ${name} years`;
  if (v >= 1e12) return unit(1e12, 'trillion');
  if (v >= 1e9) return unit(1e9, 'billion');
  if (v >= 1e6) return unit(1e6, 'million');
  if (v >= 1000) return `${Number(v.toPrecision(v >= 1e5 ? 3 : 2)).toLocaleString('en-GB')} years`;
  if (v >= 1) return `${Number(v.toPrecision(3))} years`;
  const s = v * 3.15576e7;
  if (s >= 86400) return `${Number((s / 86400).toPrecision(3))} days`;
  if (s >= 3600) return `${Number((s / 3600).toPrecision(3))} hours`;
  if (s >= 60) return `${Number((s / 60).toPrecision(3))} minutes`;
  return `${Number(s.toPrecision(2))} seconds`;
}

/** Long enough for the page to show that it is working before it stops to work. */
const PAUSE = 30;
/**
 * The answer to a long calculation, worked out in a worker so that the page goes on moving, or on
 * the page where a worker cannot be had. `key` says when to ask again. While a new answer is on its
 * way the old one is kept and `busy` is true. Quick changes in a row are answered once.
 */
export function useTask<K extends TaskName>(kind: K, given: Given<K>, key: string, on = true): { result: Result<K> | null; busy: boolean } {
  const [state, setState] = useState<{ key: string; result: Result<K> } | null>(null);
  const worker = useRef<Worker | null>(null);
  const broken = useRef(typeof Worker === 'undefined');
  const latest = useRef(given);
  latest.current = given;
  const stop = useCallback(() => {
    worker.current?.terminate();
    worker.current = null;
  }, []);
  useEffect(() => {
    if (!on) return;
    let live = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const done = (result: Result<K>) => live && setState({ key, result });
    const here = () => {
      timer = setTimeout(() => done(perform(kind, latest.current)), PAUSE);
    };
    const send = () => {
      if (broken.current) return here();
      try {
        worker.current ??= new Worker(new URL('./cosmology.worker.ts', import.meta.url), { type: 'module' });
        worker.current.onmessage = (e: MessageEvent<Result<K>>) => done(e.data);
        worker.current.onerror = () => {
          broken.current = true;
          stop();
          if (live) here();
        };
        worker.current.postMessage({ kind, given: latest.current });
      } catch {
        broken.current = true;
        here();
      }
    };
    timer = setTimeout(send, PAUSE);
    return () => {
      live = false;
      clearTimeout(timer);
      // An answer nobody waits for any more would only hold up the next one.
      stop();
    };
  }, [kind, key, on, stop]);
  return { result: state?.result ?? null, busy: on && state?.key !== key };
}
