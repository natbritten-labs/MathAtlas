'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { polyline, SMALL, label, clamp } from '@/components/Relativity/shared/kit';

export { arrow, Callout, clamp, disc, fmt, Grip, Keep, KeepPoint, Key, label, LabeledSlider, Legend, line, Pair, Panel, PlayButtons, polyline, SMALL, Stage, useRunning, useSimLoop } from '@/components/Relativity/shared/kit';
export { chart } from '@/components/Chaos/shared/kit';

/**
 * Shared pieces for the Convexity and Polytopes demos.
 *
 * Colour code, the same in every lesson:
 *  - the shape in hand:                                INK.shape (rose)
 *  - its partner: the dual, the second shape:          INK.partner (sky)
 *  - the answer the machine finds, the path walked:    INK.answer (yellow)
 *  - cuts, walls, slices and separating lines:         INK.cut (teal)
 *  - what has gone wrong: dents, overlaps, no answer:  INK.wrong (orange), usually dashed or hatched
 *  - a law or a bound, for comparison:                 INK.law (white), usually dashed
 */
export const INK = {
  background: '#0a0a1a',
  grid: 'rgba(148, 163, 184, 0.14)',
  axis: 'rgba(148, 163, 184, 0.5)',
  text: 'rgba(226, 232, 240, 0.92)',
  dim: 'rgba(226, 232, 240, 0.62)',
  shape: '#fb7185',
  shapeSoft: 'rgba(251, 113, 133, 0.24)',
  partner: '#38bdf8',
  partnerSoft: 'rgba(56, 189, 248, 0.22)',
  answer: '#fde047',
  answerSoft: 'rgba(253, 224, 71, 0.26)',
  cut: '#2dd4bf',
  cutSoft: 'rgba(45, 212, 191, 0.2)',
  wrong: '#fb923c',
  wrongSoft: 'rgba(251, 146, 60, 0.26)',
  law: '#f8fafc',
  mute: '#94a3b8',
};
/** Colours for things that only need telling apart, such as faces with different numbers of sides. */
export const HUES = ['#fb7185', '#38bdf8', '#fde047', '#2dd4bf', '#c084fc', '#fb923c', '#a3e635', '#f472b6', '#818cf8', '#22d3ee'];
/** One colour for each number of sides, kept from lesson to lesson. */
export const sideColour = (n: number): string => ({ 3: '#fb7185', 4: '#38bdf8', 5: '#fde047', 6: '#2dd4bf', 8: '#c084fc', 10: '#fb923c' })[n] ?? HUES[n % HUES.length];
export const sideName = (n: number): string => ({ 3: 'triangle', 4: 'four-sided face', 5: 'pentagon', 6: 'hexagon', 8: 'octagon', 10: 'decagon' })[n] ?? `face with ${n} sides`;

type P2 = readonly [number, number];
/** A map from the plane to a picture, both to the same scale, y upwards. */
export interface Frame2 {
  X: (x: number) => number;
  Y: (y: number) => number;
  k: number;
  at: (px: number, py: number) => [number, number];
}
export function frame2(w: number, h: number, reach: number, centre: P2 = [0, 0]): Frame2 {
  const k = Math.min(w, h) / (2 * reach);
  return { k, X: (x) => w / 2 + k * (x - centre[0]), Y: (y) => h / 2 - k * (y - centre[1]), at: (px, py) => [centre[0] + (px - w / 2) / k, centre[1] - (py - h / 2) / k] };
}
/** A filled polygon with a border. */
export function polygon(ctx: CanvasRenderingContext2D, f: Frame2, pts: readonly P2[], fill: string | null, stroke: string | null, width = 2, dash: number[] = []) {
  if (pts.length < 2) return;
  if (fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(f.X(x), f.Y(y)) : ctx.moveTo(f.X(x), f.Y(y))));
    ctx.closePath();
    ctx.fill();
  }
  if (stroke) polyline(ctx, [...pts, pts[0]].map(([x, y]): [number, number] => [f.X(x), f.Y(y)]), stroke, width, dash);
}
/** Words on a dark ground, held inside the picture. */
export function tag(ctx: CanvasRenderingContext2D, w: number, text: string, x: number, y: number, colour = INK.text) {
  ctx.font = SMALL;
  const wide = ctx.measureText(text).width;
  const left = clamp(x - wide / 2, 6, Math.max(6, w - wide - 6));
  ctx.fillStyle = 'rgba(10, 10, 26, 0.78)';
  ctx.fillRect(left - 4, y - 9, wide + 8, 18);
  label(ctx, text, left, y, colour, 'left', SMALL);
}
/** A small number as it is written by hand: 0.012 or 3.4 × 10⁻⁵. */
export const tiny = (v: number): string => {
  if (v === 0) return '0';
  const e = Math.floor(Math.log10(Math.abs(v)));
  if (e >= -3) return String(Number(v.toPrecision(2)));
  return `${(v / 10 ** e).toFixed(1)} × 10⁻${String(-e).split('').map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(c)]).join('')}`;
};
export const plural = (n: number, one: string, many = `${one}s`): string => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;

/**
 * Long work in short slices, a few milliseconds in each frame, so that sliders and scrolling never wait for it.
 * `step` does one piece and says whether that was the last; `show` is called after each slice. New work replaces old.
 */
export function useSlices(): (step: () => boolean, show: (ready: boolean) => void) => () => void {
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  return useCallback((step, show) => {
    cancelAnimationFrame(frame.current);
    const slice = () => {
      const end = performance.now() + 8;
      let ready = step();
      while (!ready && performance.now() < end) ready = step();
      show(ready);
      if (!ready) frame.current = requestAnimationFrame(slice);
    };
    frame.current = requestAnimationFrame(slice);
    return () => cancelAnimationFrame(frame.current);
  }, []);
}

/** A value that glides to its target. `now` is where it is; `go` starts it moving, or jumps for readers who want less motion. */
export function useGlide(start: number, seconds = 0.9): { now: number; go: (to: number) => void; set: (to: number) => void; moving: boolean } {
  const [now, setNow] = useState(start);
  const place = useRef(start);
  const frame = useRef(0);
  const [moving, setMoving] = useState(false);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  const set = (to: number) => {
    cancelAnimationFrame(frame.current);
    place.current = to;
    setNow(to);
    setMoving(false);
  };
  const go = (to: number) => {
    if (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return set(to);
    cancelAnimationFrame(frame.current);
    const from = place.current;
    const t0 = performance.now();
    setMoving(true);
    const step = (t: number) => {
      const u = clamp((t - t0) / (seconds * 1000), 0, 1);
      place.current = from + (to - from) * (u * u * (3 - 2 * u));
      setNow(place.current);
      if (u < 1) frame.current = requestAnimationFrame(step);
      else setMoving(false);
    };
    frame.current = requestAnimationFrame(step);
  };
  return { now, go, set, moving };
}
