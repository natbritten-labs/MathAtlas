'use client';

import { useState, type KeyboardEvent, type ReactNode } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';
import { chart, clamp, disc, INK as BASE, layout, line, polyline, SMALL, Stage, type Axes } from '@/components/Chaos/shared/kit';
import { push, shape, SHAPES, stroke, type Curve, type ShapeId } from '@/lib/functional-analysis/curves';

export { arrow, BOLD, Callout, chart, clamp, disc, fmt, Grip, Keep, KeepPoint, Key, label, LabeledSlider, layout, Legend, line, Pair, Panel, paste, picture, polyline, sci, SMALL, Stage, tags, tens, trace, useRunning, useSimLoop } from '@/components/Chaos/shared/kit';

/**
 * Shared pieces for the Functional Analysis demos.
 *
 * Colour code, the same in every lesson:
 *  - the function or vector in the reader's hands:   INK.one (fuchsia)
 *  - a second one, or a target to reach:             INK.two (yellow)
 *  - what comes out: a shadow, a result:             INK.out (teal)
 *  - what is missing or left over; warnings:         INK.gap (orange)
 *  - a crowd, a unit ball, a set of functions:       INK.crowd (sky)
 *  - helpers: weights, probes, basis functions:      INK.aid (lime)
 *  - an exact answer, for comparison:                INK.exact (white), usually dashed
 */
export const INK = {
  background: BASE.background,
  grid: BASE.grid,
  axis: BASE.axis,
  text: BASE.text,
  dim: BASE.dim,
  one: '#e879f9',
  oneSoft: 'rgba(232, 121, 249, 0.2)',
  two: '#fde047',
  twoSoft: 'rgba(253, 224, 71, 0.18)',
  out: '#2dd4bf',
  outSoft: 'rgba(45, 212, 191, 0.2)',
  gap: '#fb923c',
  gapSoft: 'rgba(251, 146, 60, 0.25)',
  crowd: '#38bdf8',
  crowdSoft: 'rgba(56, 189, 248, 0.16)',
  aid: '#a3e635',
  aidSoft: 'rgba(163, 230, 53, 0.2)',
  exact: '#f8fafc',
  old: '#94a3b8',
};

/** A number inside a coloured cell, without the dark edge that `label` puts round its letters. */
export function cellText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string, font = SMALL) {
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}
export type Chart = ReturnType<typeof chart>;

/** A curve sampled at the middles of equal cells, as points of a chart whose x runs from `from` to `to`. */
export const pointsOf = (f: ArrayLike<number>, from = 0, to = 1): [number, number][] => Array.from(f, (v, i) => [from + ((to - from) * (i + 0.5)) / f.length, v]);
/** Fill between a curve and a level, or between two curves. */
export function between(ctx: CanvasRenderingContext2D, c: Chart, f: ArrayLike<number>, g: ArrayLike<number> | number, colour: string, from = 0, to = 1) {
  const n = f.length;
  const x = (i: number) => c.X(from + ((to - from) * (i + 0.5)) / n);
  c.inside(() => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    for (let i = 0; i < n; i++) ctx.lineTo(x(i), c.Y(f[i]));
    for (let i = n - 1; i >= 0; i--) ctx.lineTo(x(i), c.Y(typeof g === 'number' ? g : g[i]));
    ctx.fill();
  });
}
/** A closed shape, filled and outlined. */
export function region(ctx: CanvasRenderingContext2D, pts: readonly (readonly [number, number])[], fill: string | null, edge?: string, width = 1.8, dash: number[] = []) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.beginPath();
  pts.forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.stroke();
  }
  ctx.restore();
}
/** A square window on the plane: `half` units from the middle to the nearest edge. */
export function planeOf(w: number, h: number, half: number, cx = w / 2, cy = h / 2) {
  const unit = Math.min(w, h) / 2 / half;
  return {
    unit,
    X: (x: number) => cx + x * unit,
    Y: (y: number) => cy - y * unit,
    at: (px: number, py: number): [number, number] => [(px - cx) / unit, (cy - py) / unit],
    /** The farthest a point may be dragged and still be seen. */
    keep: (x: number, y: number): [number, number] => [clamp(x, (12 - cx) / unit, (w - 12 - cx) / unit), clamp(y, (cy - h + 12) / unit, (cy - 12) / unit)],
  };
}
export type PlaneView = ReturnType<typeof planeOf>;
export function planeAxes(ctx: CanvasRenderingContext2D, w: number, h: number, p: PlaneView) {
  const reach = Math.ceil(Math.max(w, h) / p.unit);
  for (let k = -reach; k <= reach; k++) {
    line(ctx, p.X(k), 0, p.X(k), h, k ? INK.grid : INK.axis);
    line(ctx, 0, p.Y(k), w, p.Y(k), k ? INK.grid : INK.axis);
  }
}
export const mapped = (p: PlaneView, pts: readonly (readonly [number, number])[]) => pts.map(([x, y]) => [p.X(x), p.Y(y)] as [number, number]);

const PAD: Axes = { x: [0, 1], y: [-1.2, 1.2], xTicks: [0, 0.5, 1], yTicks: [-1, 0, 1], left: 34, right: 12, top: 24, bottom: 30 };
/**
 * A pad on which the reader draws a function: by pen, or with the keys, where ← and → move a marker along and
 * ↑ and ↓ push the curve up and down there.
 */
export function SketchPad({ f, onDraw, name, colour = INK.one, axes, height = (w) => clamp(w * 0.46, 190, 300), under, over, bars = false, overlay }: {
  f: Curve;
  /** Given what to do to the newest curve, so that quick strokes are never lost. */
  onDraw: (change: (f: Curve) => Curve) => void;
  /** What the picture shows, for screen readers. */
  name: string;
  colour?: string;
  axes?: Partial<Axes>;
  height?: (w: number) => number;
  under?: (ctx: CanvasRenderingContext2D, c: Chart, w: number, h: number) => void;
  over?: (ctx: CanvasRenderingContext2D, c: Chart, w: number, h: number) => void;
  bars?: boolean;
  overlay?: (w: number, h: number) => ReactNode;
}) {
  const [marker, setMarker] = useState<number | null>(null);
  const o = { ...PAD, ...(axes?.xName ? { bottom: 42 } : {}), ...axes };
  const [lo, hi] = o.y;
  const [from, to] = o.x;
  const share = (x: number) => (x - from) / (to - from);
  const place = (t: number) => from + t * (to - from);
  const hold = (g: Curve) => g.map((v) => clamp(v, lo, hi));
  const key = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const across = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    const up = { ArrowUp: 1, ArrowDown: -1 }[e.key];
    if (!across && !up) return;
    e.preventDefault();
    const x = marker ?? 0.5;
    if (across) setMarker(clamp(x + across * (e.shiftKey ? 0.1 : 0.02), 0, 1));
    else {
      setMarker(x);
      onDraw((g) => hold(push(g, x, (up! * (hi - lo) * (e.shiftKey ? 0.1 : 0.03)))));
    }
  };
  return (
    <Stage<{ x: number; y: number }>
      label={`${name}. Draw on it, or use the left and right arrow keys to move a marker and up and down to push the curve.`}
      height={height}
      onKeyDown={key}
      pointer={{
        start: (px, py, w, h) => {
          const p = layout(w, h, o);
          const [x, y] = [share(p.atX(px)), p.atY(py)];
          setMarker(null);
          onDraw((g) => stroke(g, x, y, x, y));
          return { x, y };
        },
        move: (px, py, s, w, h) => {
          const p = layout(w, h, o);
          const [x, y] = [share(p.atX(px)), p.atY(py)];
          const { x: x0, y: y0 } = s;
          onDraw((g) => stroke(g, x0, y0, x, y));
          s.x = x;
          s.y = y;
        },
      }}
      draw={(ctx, w, h) => {
        const c = chart(ctx, w, h, o);
        if (lo < 0 && hi > 0) line(ctx, c.left, c.Y(0), c.right, c.Y(0), INK.axis);
        under?.(ctx, c, w, h);
        if (bars) c.inside(() => f.forEach((v, i) => line(ctx, c.X(place((i + 0.5) / f.length)), c.Y(0), c.X(place((i + 0.5) / f.length)), c.Y(v), INK.oneSoft, 1)));
        c.curve(pointsOf(f, from, to), colour, 2.6);
        over?.(ctx, c, w, h);
        if (marker !== null) {
          c.upright(place(marker), INK.exact);
          disc(ctx, c.X(place(marker)), c.Y(f[Math.min(f.length - 1, Math.floor(marker * f.length))]), 4, INK.exact);
        }
      }}
      overlay={overlay}
    />
  );
}
/** Ready-made curves to start from. */
export function Shapes({ onPick, only, children }: { onPick: (f: Curve, id: ShapeId) => void; only?: readonly ShapeId[]; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs text-muted-foreground">Start from</span>
      {(only ?? (Object.keys(SHAPES) as ShapeId[])).map((id) => (
        <ActionButton key={id} onClick={() => onPick(shape(id), id)}>
          {SHAPES[id].name}
        </ActionButton>
      ))}
      {children}
    </div>
  );
}
/** A row of thin level bars, longest = 1: for coefficients and weights. */
export function strip(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, share: number, colour: string) {
  ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = colour;
  ctx.fillRect(x, y, w * clamp(share, 0, 1), h);
}
/** A small picture of a function inside a box of the canvas. */
export function thumb(ctx: CanvasRenderingContext2D, f: ArrayLike<number>, x: number, y: number, w: number, h: number, colour: string, reach = 1.1, width = 1.6) {
  line(ctx, x, y + h / 2, x + w, y + h / 2, INK.grid);
  polyline(ctx, Array.from(f, (v, i): [number, number] => [x + ((i + 0.5) / f.length) * w, y + h / 2 - (clamp(v, -reach, reach) / reach) * (h / 2)]), colour, width);
}
