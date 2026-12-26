'use client';

import React, { useRef, useState } from 'react';
import { chart, clamp, drawInto, INK, layout, Stage, type Axes, type Points } from './kit';

type Brush = ReturnType<typeof chart>;
/** Curves to start from, as functions on [0, 1] with values between −1 and 1. */
export const CURVES: Record<string, (x: number) => number> = {
  bump: (x) => Math.exp(-(((x - 0.35) / 0.08) ** 2)),
  two: (x) => Math.exp(-(((x - 0.28) / 0.06) ** 2)) + 0.55 * Math.exp(-(((x - 0.68) / 0.09) ** 2)),
  block: (x) => (x > 0.3 && x < 0.55 ? 0.9 : 0),
  pluck: (x) => (x < 0.3 ? x / 0.3 : (1 - x) / 0.7),
  waves: (x) => 0.6 * Math.sin(4 * Math.PI * x) + 0.3 * Math.sin(14 * Math.PI * x),
};
export const sample = (f: (x: number) => number, n: number): Float64Array => Float64Array.from({ length: n }, (_, i) => f(i / (n - 1)));

/**
 * A curve to draw with a finger or the mouse. The arrow keys move a mark along it and raise or lower the curve there.
 */
export function CurvePad({ values, onChange, axes, height = (w) => clamp(w * 0.36, 180, 270), colour = INK.start, label, extra, pinned = false, dash }: {
  values: ArrayLike<number>;
  onChange: (values: Float64Array<ArrayBuffer>) => void;
  /** `x` spans the whole curve. */
  axes: Axes;
  height?: (w: number) => number;
  colour?: string;
  label: string;
  /** Drawn first, under the curve. */
  extra?: (c: Brush, ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  /** Keep both ends at zero. */
  pinned?: boolean;
  dash?: number[];
}) {
  const size = useRef<[number, number]>([360, 200]);
  const [mark, setMark] = useState<number | null>(null);
  const n = values.length;
  const spot = (px: number, py: number, w: number, h: number): [number, number] => {
    const p = layout(w, h, axes);
    return [((p.atX(px) - axes.x[0]) / (axes.x[1] - axes.x[0])) * (n - 1), p.atY(py)];
  };
  const change = (from: [number, number] | null, to: [number, number]) => {
    const next = Float64Array.from(values);
    drawInto(next, from, to);
    if (pinned) next[0] = next[n - 1] = 0;
    onChange(next);
  };
  const keys = (e: React.KeyboardEvent) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (!d || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const at = mark ?? Math.round(n / 2);
    if (d[0]) return setMark(clamp(at + d[0] * Math.max(1, Math.round(n / 40)), 0, n - 1));
    setMark(at);
    const [lo, hi] = axes.y;
    const next = Float64Array.from(values, (v, i) => clamp(v + d[1] * 0.06 * (hi - lo) * Math.exp(-(((i - at) / (n * 0.04)) ** 2)), lo, hi));
    if (pinned) next[0] = next[n - 1] = 0;
    onChange(next);
  };
  return (
    <div data-keyboard-scope="">
      <Stage<{ last: [number, number] }>
        label={`${label}. Draw on it, or use the arrow keys.`}
        height={height}
        onKeyDown={keys}
        pointer={{
          start: (px, py, w, h) => {
            size.current = [w, h];
            setMark(null);
            const p = spot(px, py, w, h);
            change(null, p);
            return { last: p };
          },
          move: (px, py, s, w, h) => {
            const p = spot(px, py, w, h);
            change(s.last, p);
            s.last = p;
          },
        }}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, axes);
          extra?.(c, ctx, w, h);
          const x = (i: number) => axes.x[0] + ((axes.x[1] - axes.x[0]) * i) / (n - 1);
          c.curve(Array.from(values as ArrayLike<number>, (v, i) => [x(i), v]) as Points, colour, 2.4, dash);
          if (mark !== null) c.dot(x(mark), values[mark], INK.exact, 5);
        }}
      />
    </div>
  );
}
