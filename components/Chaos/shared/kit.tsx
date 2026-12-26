'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { clamp, disc, INK as BASE, label, line, polyline, SMALL } from '@/components/Relativity/shared/kit';
import { perform, type Given, type Result, type TaskName } from '@/lib/chaos/tasks';

export { arrow, BOLD, Callout, clamp, disc, fmt, Grip, Keep, KeepPoint, Key, label, LabeledSlider, Legend, line, Pair, Panel, PlayButtons, polyline, sci, SMALL, Stage, ticks, useRunning, useSimLoop } from '@/components/Relativity/shared/kit';

/**
 * Shared pieces for the Chaos demos.
 *
 * Colour code, the same in every lesson:
 *  - the path, start or curve the reader follows:   INK.one (fuchsia)
 *  - its near twin, or a second path:               INK.two (yellow), often dashed
 *  - a crowd or an ensemble:                        INK.crowd (sky)
 *  - what really happened; real measurements:       INK.real (lime)
 *  - order: islands, steady states, held orbits:    INK.calm (teal)
 *  - an exact formula, for comparison:              INK.theory (white), usually dashed
 *  - warnings, edges and limits:                    INK.limit (orange)
 */
export const INK = {
  background: BASE.background,
  grid: BASE.grid,
  axis: BASE.axis,
  text: BASE.text,
  dim: BASE.dim,
  one: '#e879f9',
  oneSoft: 'rgba(232, 121, 249, 0.22)',
  two: '#fde047',
  twoSoft: 'rgba(253, 224, 71, 0.2)',
  crowd: '#38bdf8',
  crowdSoft: 'rgba(56, 189, 248, 0.25)',
  real: '#a3e635',
  realSoft: 'rgba(163, 230, 53, 0.25)',
  calm: '#2dd4bf',
  calmSoft: 'rgba(45, 212, 191, 0.22)',
  theory: '#f8fafc',
  limit: '#fb923c',
  limitSoft: 'rgba(251, 146, 60, 0.22)',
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
const plain = (v: number) => String(Number(v.toPrecision(6))).replace('-', '−');
/** Powers of ten as the canvas can write them. */
export const tens = (v: number): string => {
  const e = Math.round(Math.log10(v));
  if (e >= -2 && e <= 4) return plain(10 ** e);
  return `10${[...String(e)].map((c) => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'['-0123456789'.indexOf(c)]).join('')}`;
};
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
/** Red, green, blue and opacity (to 255) of a colour written as #rrggbb or rgba(…). */
function parts(colour: string): { rgb: Colour; alpha: number } {
  if (colour[0] === '#') return { rgb: [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16)) as unknown as Colour, alpha: 255 };
  const v = (colour.match(/[\d.]+/g) ?? []).map(Number);
  return { rgb: [v[0] ?? 0, v[1] ?? 0, v[2] ?? 0], alpha: 255 * (v[3] ?? 1) };
}
/** Draw the axes of a chart and hand back brushes that stay inside them. */
export function chart(ctx: CanvasRenderingContext2D, w: number, h: number, o: Axes) {
  const p = layout(w, h, o);
  const { left, right, top, bottom, X, Y } = p;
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
  const fine = (pts: Points) => pts.filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b));
  return {
    ...p,
    inside,
    curve: (pts: Points, colour: string, width = 2.2, dash: number[] = []) => inside(() => polyline(ctx, fine(pts).map(([a, b]) => [X(a), Y(b)] as [number, number]), colour, width, dash)),
    /** Many small points, quickly. */
    dust: (pts: ArrayLike<number>, colour: string, size = 1.3) =>
      inside(() => {
        const { rgb, alpha } = parts(colour);
        pasteSpecks(ctx, w, h, (put) => {
          for (let i = 0; i + 1 < pts.length; i += 2) put(X(pts[i]), Y(pts[i + 1]), rgb, alpha, size);
        });
      }),
    dot: (x: number, y: number, colour: string, r = 3.5) => inside(() => disc(ctx, X(x), Y(y), r, colour)),
    /** A bar from the bottom of the chart. */
    bar: (from: number, to: number, y: number, colour: string) =>
      inside(() => {
        ctx.fillStyle = colour;
        ctx.fillRect(X(from), Y(y), Math.max(1, X(to) - X(from) - 0.5), bottom - Y(y));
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
    ctx.fillStyle = 'rgba(10, 10, 26, 0.72)';
    ctx.fillRect(box[0], box[1], box[2] - box[0], 16);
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
/** A picture made of w × h coloured cells, drawn into a box of the canvas. Null where the browser has no canvas to spare. */
export function picture(w: number, h: number, paint: (data: Uint8ClampedArray) => void): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx || typeof ctx.createImageData !== 'function') return null;
  const image = ctx.createImageData(w, h);
  if (!image) return null;
  paint(image.data);
  ctx.putImageData(image, 0, 0);
  return c;
}
export function paste(ctx: CanvasRenderingContext2D, image: HTMLCanvasElement | null, x: number, y: number, w: number, h: number, smooth = false) {
  if (!image) return;
  ctx.save();
  ctx.imageSmoothingEnabled = smooth;
  ctx.drawImage(image, x, y, w, h);
  ctx.restore();
}

/** One layer for each canvas, kept from one picture to the next. */
const layers = new WeakMap<HTMLCanvasElement, { canvas: HTMLCanvasElement; image: ImageData }>();
type Colour = readonly [number, number, number];
/** Puts a square speck at a place of the picture, in place of whatever is fainter there. `alpha` runs to 255. */
type Put = (x: number, y: number, colour: Colour, alpha: number, size: number) => void;
/**
 * Thousands of specks, written straight into the pixels of one image. That many squares or lines a frame are too much for a slow graphics card; one image is not.
 */
export function pasteSpecks(ctx: CanvasRenderingContext2D, w: number, h: number, paint: (put: Put, k: number) => void) {
  const k = Math.min(2, window.devicePixelRatio || 1, 1600 / w);
  const [wide, tall] = [Math.round(w * k), Math.round(h * k)];
  let l = layers.get(ctx.canvas);
  if (l?.canvas.width !== wide || l.canvas.height !== tall) {
    const canvas = picture(wide, tall, () => {});
    const image = canvas?.getContext('2d')?.createImageData(wide, tall);
    if (!canvas || !image) return;
    l = { canvas, image };
    layers.set(ctx.canvas, l);
  }
  const d = l.image.data;
  d.fill(0);
  paint((x, y, colour, alpha, size) => {
    const n = Math.max(1, Math.round(size * k));
    const [px, py] = [Math.round(k * x - n / 2), Math.round(k * y - n / 2)];
    for (let b = Math.max(0, py); b < Math.min(tall, py + n); b++)
      for (let a = Math.max(0, px); a < Math.min(wide, px + n); a++) {
        const o = 4 * (b * wide + a);
        if (d[o + 3] > alpha) continue;
        d[o] = colour[0];
        d[o + 1] = colour[1];
        d[o + 2] = colour[2];
        d[o + 3] = alpha;
      }
  }, k);
  l.canvas.getContext('2d')!.putImageData(l.image, 0, 0);
  paste(ctx, l.canvas, 0, 0, w, h, true);
}

/** The class of a text box: large enough on a phone that the page does not zoom in on it. */
const FIELD = 'w-full min-w-0 rounded-md border bg-background px-3 py-2 text-base outline-none focus-visible:ring-2 focus-visible:ring-primary sm:text-sm';
export function TextField({ label: name, value, onChange, problem, max = 40, mono = false }: { label: string; value: string; onChange: (v: string) => void; problem?: string | null; max?: number; mono?: boolean }) {
  return (
    <label className="block space-y-1 text-sm">
      <span className="text-muted-foreground">{name}</span>
      <input className={`${FIELD} ${mono ? 'font-mono' : ''}`} value={value} maxLength={max} onChange={(e) => onChange(e.target.value)} aria-invalid={!!problem} autoComplete="off" autoCapitalize="off" spellCheck={false} />
      {problem ? <span className="block text-xs text-rose-600 dark:text-rose-400" role="status">{problem}</span> : null}
    </label>
  );
}

/** Long enough for the page to show that it is working before it stops to work. */
const PAUSE = 30;
/**
 * The answers to a long calculation as they come, worked out in a worker so that the page goes on moving,
 * or on the page in slices where a worker cannot be had. `key` says when to ask again. While a new answer
 * is on its way the old one is kept, and `busy` is true until the last one is in.
 */
export function useTask<K extends TaskName>(kind: K, given: Given<K>, key: string, on = true): { result: Result<K> | null; busy: boolean; fresh: boolean } {
  const [state, setState] = useState<{ key: string; result: Result<K>; done: boolean } | null>(null);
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
    const take = (result: Result<K>) => live && setState({ key, result, done: false });
    const finish = () => live && setState((s) => (s && s.key === key ? { ...s, done: true } : s));
    const here = () => {
      const run = perform(kind, latest.current);
      const slice = () => {
        if (!live) return;
        // Work for a moment, show the newest answer, then leave the page a moment for itself.
        const until = Date.now() + 25;
        let newest: { result: Result<K> } | null = null;
        let done = false;
        while (!done && Date.now() < until) {
          const next = run.next();
          if (next.done) done = true;
          else newest = { result: next.value };
        }
        if (newest) take(newest.result);
        if (done) return finish();
        timer = setTimeout(slice, 16);
      };
      timer = setTimeout(slice, PAUSE);
    };
    const send = () => {
      if (broken.current) return here();
      try {
        const w = new Worker(new URL('./chaos.worker.ts', import.meta.url), { type: 'module' });
        worker.current = w;
        w.onmessage = (e: MessageEvent<{ result: Result<K>; done: boolean }>) => (e.data.done ? finish() : take(e.data.result));
        w.onerror = () => {
          broken.current = true;
          stop();
          if (live) here();
        };
        w.postMessage({ kind, given: latest.current });
      } catch {
        broken.current = true;
        here();
      }
    };
    timer = setTimeout(send, PAUSE);
    return () => {
      live = false;
      clearTimeout(timer);
      stop();
    };
  }, [kind, key, on, stop]);
  return { result: state?.result ?? null, busy: on && !(state?.key === key && state.done), fresh: state?.key === key };
}
