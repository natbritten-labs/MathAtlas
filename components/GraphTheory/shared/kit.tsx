'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { drawAxes, label, makePlot } from '@/components/WavesAndOptics/shared/kit';
import { tick, ticks } from '@/components/QuantumMechanics/shared/kit';
import type { Pt } from '@/lib/graph-theory/graph';

export { CanvasBox, Key, Legend, PlayButtons, clamp, cssPoint, disc, drawCurve, label, line, polyline, useCanvas } from '@/components/WavesAndOptics/shared/kit';
export { DemoCallout, percent, tick, ticks, useSimLoop } from '@/components/QuantumMechanics/shared/kit';
export { count, several, useStill } from '@/components/Fractals/shared/kit';

/**
 * Shared pieces for the Graph Theory demos.
 *
 * Colour code, the same in every lesson:
 *  - vertices and what the reader has built:   INK.node (teal, the module accent)
 *  - edges at rest:                            INK.edge (slate)
 *  - what is chosen, or a route:               INK.pick (amber)
 *  - a second set, or the other side:          INK.other (sky)
 *  - a clash, a cut, a loss:                   INK.warn (rose)
 * Groups and colourings use PIECES, chosen to stay distinct without red–green vision, and always carry a
 * number or a pattern as well.
 */
export const INK = {
  background: '#0a0a1a',
  grid: 'rgba(148, 163, 184, 0.14)',
  axis: 'rgba(148, 163, 184, 0.5)',
  edge: 'rgba(148, 163, 184, 0.6)',
  faint: 'rgba(148, 163, 184, 0.25)',
  text: 'rgba(226, 232, 240, 0.92)',
  dim: 'rgba(226, 232, 240, 0.62)',
  node: '#2dd4bf',
  nodeSoft: 'rgba(45, 212, 191, 0.22)',
  pick: '#fbbf24',
  pickSoft: 'rgba(251, 191, 36, 0.28)',
  other: '#38bdf8',
  otherSoft: 'rgba(56, 189, 248, 0.22)',
  warn: '#fb7185',
  warnSoft: 'rgba(251, 113, 133, 0.25)',
  exact: '#e2e8f0',
};

/** Teal, amber, sky, rose, violet, white, orange, lime. */
export const PIECES = ['#2dd4bf', '#fbbf24', '#38bdf8', '#fb7185', '#a78bfa', '#e2e8f0', '#fb923c', '#a3e635'] as const;
export const piece = (k: number) => PIECES[((k % PIECES.length) + PIECES.length) % PIECES.length];

export const FONT = '12px ui-sans-serif, system-ui, sans-serif';
export const BOLD = '600 12px ui-sans-serif, system-ui, sans-serif';

/** Whether the reader has asked for less motion, read once when it matters. */
const calm = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Positions of vertices that can be dragged, set, or made to glide to new places. */
export function usePositions(initial: readonly Pt[] | (() => readonly Pt[])) {
  const [at, setAt] = useState<readonly Pt[]>(initial);
  const now = useRef(at);
  now.current = at;
  const job = useRef(0);
  const stop = useCallback(() => {
    cancelAnimationFrame(job.current);
    job.current = 0;
  }, []);
  useEffect(() => stop, [stop]);
  const set = useCallback((next: readonly Pt[]) => {
    stop();
    now.current = next;
    setAt(next);
  }, [stop]);
  const move = useCallback((v: number, p: Pt) => set(now.current.map((q, i) => (i === v ? p : q))), [set]);
  const glide = useCallback((to: readonly Pt[], ms = 1100) => {
    stop();
    const from = now.current;
    if (calm() || from.length !== to.length) return set(to);
    const start = performance.now();
    const go = (t: number) => {
      const u = Math.min(1, Math.max(0, (t - start) / ms));
      const e = u < 0.5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2;
      const next = u >= 1 ? to : from.map(([x, y], i): Pt => [x + e * (to[i][0] - x), y + e * (to[i][1] - y)]);
      now.current = next;
      setAt(next);
      if (u < 1) job.current = requestAnimationFrame(go);
    };
    job.current = requestAnimationFrame(go);
  }, [set, stop]);
  return { at, set, move, glide };
}

/** "a, b and c". */
export const list = (words: readonly (string | number)[]) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`);
/** Letters for vertices: A … Z, then A1, B1 … */
export const letter = (v: number) => String.fromCharCode(65 + (v % 26)) + (v >= 26 ? Math.floor(v / 26) : '');
/** A whole number of any size, with commas; very long ones are cut short in the middle of a power of ten. */
export function big(n: bigint): string {
  const s = n.toString();
  if (s.length <= 16) return s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${s[0]}.${s.slice(1, 4)} × 10^{${s.length - 1}}`;
}

/** Axes with the vertical one named above the plot, where it cannot run into its numbers. */
export function chart(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  { x, y, xName, yName, xTicks = ticks(x[0], x[1], width < 420 ? 4 : 6), yTicks = ticks(y[0], y[1], 5), fmtX = tick, fmtY = tick, left = 44 }: { x: [number, number]; y: [number, number]; xName: string; yName: string; xTicks?: number[]; yTicks?: number[]; fmtX?: (v: number) => string; fmtY?: (v: number) => string; left?: number },
) {
  const plot = makePlot(width, height, x, y, { left, right: 16, top: 30, bottom: 42 });
  drawAxes(ctx, plot, xTicks, yTicks, { xLabel: xName, fmtX, fmtY });
  label(ctx, yName, 10, 14, INK.dim);
  return plot;
}
