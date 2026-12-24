'use client';

import React, { useEffect, useRef } from 'react';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { useWidth } from '@/components/CollatzConjecture/shared/chart';
import type { PlaneGraph } from '@/lib/coloring-plane/graph';
import { INK, PAINTS, paintName } from './palette';

export { Board, Caption, Key, Panels, PixelSvg, Plot, TextField, pathThrough, plural, useLoop, whole } from '@/components/Goldbach/shared/Plot';
export { useWidth } from '@/components/CollatzConjecture/shared/chart';

/* ------------------------------------------------------------ marks */

const star = (points: number, inner: number) => Array.from({ length: 2 * points }, (_, i) => {
  const r = i % 2 ? inner : 1.25;
  const a = -Math.PI / 2 + (i * Math.PI) / points;
  return [r * Math.cos(a), r * Math.sin(a)] as const;
});
/** One outline for each color, about one unit in radius. The circle is drawn as a circle. */
const OUTLINES: readonly (readonly (readonly [number, number])[] | null)[] = [
  null,
  [[-0.9, -0.9], [0.9, -0.9], [0.9, 0.9], [-0.9, 0.9]],
  [[0, -1.25], [1.15, 0.8], [-1.15, 0.8]],
  [[0, -1.3], [1.3, 0], [0, 1.3], [-1.3, 0]],
  star(5, 0.55),
  [[-0.4, -1.1], [0.4, -1.1], [0.4, -0.4], [1.1, -0.4], [1.1, 0.4], [0.4, 0.4], [0.4, 1.1], [-0.4, 1.1], [-0.4, 0.4], [-1.1, 0.4], [-1.1, -0.4], [-0.4, -0.4]],
  [[0, 1.25], [1.15, -0.8], [-1.15, -0.8]],
];
export function drawMark(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: number): void {
  ctx.fillStyle = color < 0 ? INK.slate : PAINTS[color];
  ctx.beginPath();
  const o = color < 0 ? null : OUTLINES[color];
  if (!o) ctx.arc(x, y, r, 0, 2 * Math.PI);
  else {
    o.forEach(([a, b], i) => (i ? ctx.lineTo(x + a * r, y + b * r) : ctx.moveTo(x + a * r, y + b * r)));
    ctx.closePath();
  }
  ctx.fill();
}
/** The colors in use, with their numbers. Drawings with small dots pass `shapes`. */
export function PaintKey({ count, from = 0, shapes = false }: { count: number; from?: number; shapes?: boolean }) {
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs" style={{ color: INK.dim }}>
      {PAINTS.slice(from, from + count).map((c, i) => {
        const o = OUTLINES[from + i];
        return (
          <span key={c} className="inline-flex items-center gap-1">
            {shapes ? (
              <svg width="14" height="14" viewBox="-1.5 -1.5 3 3" aria-hidden>{o ? <polygon points={o.map((p) => p.join(',')).join(' ')} fill={c} /> : <circle r="1" fill={c} />}</svg>
            ) : (
              <span className="inline-flex h-4 w-4 items-center justify-center rounded-sm text-[11px] font-bold" style={{ background: c, color: INK.background }}>{from + i + 1}</span>
            )}
            {shapes ? from + i + 1 : paintName(from + i).replace(/^\d+ \((.*)\)$/, '$1')}
          </span>
        );
      })}
    </div>
  );
}

/** Choose the paint to use. `eraser` adds a blank. */
export function PaintPicker({ count, value, onChange, eraser = true }: { count: number; value: number; onChange: (c: number) => void; eraser?: boolean }) {
  return (
    <div role="group" aria-label="Paint" className="flex flex-wrap gap-1.5">
      {[...PAINTS.slice(0, count).map((_, i) => i), ...(eraser ? [-1] : [])].map((c) => (
        <button
          key={c}
          type="button"
          aria-pressed={value === c}
          aria-label={c < 0 ? 'Eraser' : `Color ${paintName(c)}`}
          onClick={() => onChange(c)}
          className="flex h-9 min-w-9 items-center justify-center rounded-md px-2 text-sm font-bold"
          style={{ background: c < 0 ? '#334155' : PAINTS[c], color: c < 0 ? '#f8fafc' : INK.background, outline: value === c ? '3px solid var(--color-foreground, #f8fafc)' : 'none', outlineOffset: 2 }}
        >
          {c < 0 ? 'Erase' : c + 1}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------ the plane */

export interface View {
  w: number;
  h: number;
  /** Pixels for one unit. */
  unit: number;
  x: (v: number) => number;
  y: (v: number) => number;
}

/**
 * A window on the plane: a canvas for areas, and SVG on top for lines and labels. `span` is the width or height that
 * must fit, in units. A press or a one-finger drag reports plane coordinates.
 */
export function Plane({ height = 340, span, center = [0, 0], label, paint, onPoint, children }: {
  height?: number;
  span: readonly [number, number];
  center?: readonly [number, number];
  label: string;
  paint?: (ctx: CanvasRenderingContext2D, v: View) => void;
  onPoint?: (x: number, y: number, start: boolean) => void;
  children?: (v: View) => React.ReactNode;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const w = Math.max(240, width);
  const unit = Math.min(w / span[0], height / span[1]);
  const view: View = { w, h: height, unit, x: (v) => w / 2 + (v - center[0]) * unit, y: (v) => height / 2 - (v - center[1]) * unit };
  useEffect(() => {
    const el = canvas.current;
    if (!el || !paint) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    el.width = Math.round(w * dpr);
    el.height = Math.round(height * dpr);
    const ctx = el.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, height);
    paint(ctx, view);
  });
  const at = (e: React.PointerEvent<SVGSVGElement>, start: boolean) => {
    const r = e.currentTarget.getBoundingClientRect();
    if (!r.width) return;
    onPoint?.(center[0] + (((e.clientX - r.left) / r.width) * w - w / 2) / unit, center[1] - (((e.clientY - r.top) / r.height) * height - height / 2) / unit, start);
  };
  const drag = useSinglePointerDrag<true, SVGSVGElement>({
    onStart: (e) => {
      at(e, true);
      return true;
    },
    onMove: (e) => at(e, false),
  });
  return (
    <div ref={ref} className="relative w-full overflow-hidden rounded-md">
      {paint && <canvas ref={canvas} aria-hidden className="pointer-events-none absolute left-0 top-0" style={{ width: w, height }} />}
      <svg width="100%" height={height} viewBox={`0 0 ${w} ${height}`} role="img" aria-label={label} className="relative block select-none" style={{ touchAction: onPoint ? 'pinch-zoom' : undefined, cursor: onPoint ? 'crosshair' : undefined }} {...(onPoint ? drag : {})}>
        {children?.(view)}
      </svg>
    </div>
  );
}

/** Fill the view from a color function, a few pixels at a time. −1 stays dark. */
export function fillBy(ctx: CanvasRenderingContext2D, v: View, color: (x: number, y: number) => number, { step = 2, alpha = 1 }: { step?: number; alpha?: number } = {}): void {
  ctx.globalAlpha = alpha;
  const [ox, oy] = [v.x(0), v.y(0)];
  for (let py = 0; py < v.h; py += step) {
    let start = 0;
    let last = -2;
    for (let px = 0; px <= v.w + step; px += step) {
      const c = px > v.w ? -3 : color((px + step / 2 - ox) / v.unit, (oy - py - step / 2) / v.unit);
      if (c === last) continue;
      if (last >= 0) {
        ctx.fillStyle = PAINTS[last];
        ctx.fillRect(start, py, px - start, step);
      }
      [start, last] = [px, c];
    }
  }
  ctx.globalAlpha = 1;
}

/** Two points and the unit between them. */
export function Stick({ v, a, b, clash }: { v: View; a: readonly [number, number]; b: readonly [number, number]; clash: boolean }) {
  return (
    <g>
      <line x1={v.x(a[0])} y1={v.y(a[1])} x2={v.x(b[0])} y2={v.y(b[1])} stroke="#0a0a1a" strokeWidth={7} strokeLinecap="round" />
      <line x1={v.x(a[0])} y1={v.y(a[1])} x2={v.x(b[0])} y2={v.y(b[1])} stroke={clash ? INK.bad : INK.picked} strokeWidth={3.5} strokeLinecap="round" />
      {[a, b].map((p, i) => <circle key={i} cx={v.x(p[0])} cy={v.y(p[1])} r={6} fill={clash ? INK.bad : INK.picked} stroke="#0a0a1a" strokeWidth={2} />)}
    </g>
  );
}

/* ------------------------------------------------------------ graphs */

/**
 * A graph with its colors. Up to about two hundred points it is SVG with a number in each point when there is room,
 * and the points can be pressed or reached with the Tab key. Larger graphs go on a canvas, with a shape for each color.
 */
export function GraphView({ g, colors, height = 340, label, onPick, hot = [], bold = [], ringed = [], dimEdges = false, radius }: {
  g: PlaneGraph;
  colors: ArrayLike<number>;
  height?: number;
  label: string;
  onPick?: (v: number) => void;
  /** Edges that break the rule. */
  hot?: readonly (readonly [number, number])[];
  /** Edges to stress without alarm. */
  bold?: readonly (readonly [number, number])[];
  ringed?: readonly number[];
  dimEdges?: boolean;
  radius?: number;
}) {
  let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (let i = 0; i < g.n; i++) {
    x0 = Math.min(x0, g.xs[i]);
    x1 = Math.max(x1, g.xs[i]);
    y0 = Math.min(y0, g.ys[i]);
    y1 = Math.max(y1, g.ys[i]);
  }
  if (!g.n) [x0, x1, y0, y1] = [-1, 1, -1, 1];
  const r = radius ?? (g.n > 400 ? 2.4 : g.n > 100 ? 4.5 : g.n > 40 ? 8 : g.n > 20 ? 10 : 14);
  const pad = 1 + (2.6 * r) / height;
  const span: [number, number] = [Math.max(0.6, (x1 - x0) * pad + 0.1), Math.max(0.6, (y1 - y0) * pad + 0.1)];
  const large = g.n > 200;
  const nearest = (x: number, y: number, start: boolean) => {
    if (!start || !onPick) return;
    let best = -1;
    let least = Infinity;
    for (let i = 0; i < g.n; i++) {
      const d = Math.hypot(g.xs[i] - x, g.ys[i] - y);
      if (d < least) [best, least] = [i, d];
    }
    if (best >= 0) onPick(best);
  };
  return (
    <Plane
      height={height}
      span={span}
      center={[(x0 + x1) / 2, (y0 + y1) / 2]}
      label={label}
      onPoint={large && onPick ? nearest : undefined}
      paint={large ? (ctx, v) => {
        ctx.strokeStyle = 'rgba(148,163,184,0.10)';
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        for (const [a, b] of g.edges) {
          ctx.moveTo(v.x(g.xs[a]), v.y(g.ys[a]));
          ctx.lineTo(v.x(g.xs[b]), v.y(g.ys[b]));
        }
        ctx.stroke();
        for (let i = 0; i < g.n; i++) drawMark(ctx, v.x(g.xs[i]), v.y(g.ys[i]), r, colors[i]);
      } : undefined}
    >
      {(v) => (
        <>
          {!large && g.edges.map(([a, b], i) => <line key={i} x1={v.x(g.xs[a])} y1={v.y(g.ys[a])} x2={v.x(g.xs[b])} y2={v.y(g.ys[b])} stroke={dimEdges ? 'rgba(148,163,184,0.22)' : 'rgba(148,163,184,0.6)'} strokeWidth={dimEdges ? 1 : 1.6} />)}
          {bold.map(([a, b], i) => <line key={`b${i}`} x1={v.x(g.xs[a])} y1={v.y(g.ys[a])} x2={v.x(g.xs[b])} y2={v.y(g.ys[b])} stroke={INK.picked} strokeWidth={2.5} />)}
          {hot.map(([a, b], i) => <line key={`h${i}`} x1={v.x(g.xs[a])} y1={v.y(g.ys[a])} x2={v.x(g.xs[b])} y2={v.y(g.ys[b])} stroke={INK.bad} strokeWidth={5} />)}
          {!large && Array.from({ length: g.n }, (_, i) => {
            const c = colors[i];
            const o = c >= 0 && r < 7 ? OUTLINES[c] : null;
            const fill = c < 0 ? '#334155' : PAINTS[c];
            return (
              <g
                key={i}
                transform={`translate(${v.x(g.xs[i])} ${v.y(g.ys[i])})`}
                {...(onPick ? { role: 'button', tabIndex: 0, 'aria-label': `Point ${i + 1}, ${c < 0 ? 'not colored' : `color ${paintName(c)}`}`, onClick: () => onPick(i), onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(i); } }, style: { cursor: 'pointer' } } : {})}
              >
                {onPick && <circle r={Math.max(r, 16)} fill="transparent" />}
                {o ? <polygon points={o.map(([a, b]) => `${(a * r).toFixed(2)},${(b * r).toFixed(2)}`).join(' ')} fill={fill} /> : <circle r={r} fill={fill} stroke={c < 0 ? INK.slate : '#0a0a1a'} strokeWidth={1.2} />}
                {c >= 0 && r >= 7 && <text textAnchor="middle" dy="0.36em" fontSize={Math.max(10, r)} fontWeight={700} fill="#0a0a1a">{c + 1}</text>}
              </g>
            );
          })}
          {ringed.map((i) => <circle key={`r${i}`} cx={v.x(g.xs[i])} cy={v.y(g.ys[i])} r={r + 4} fill="none" stroke={INK.picked} strokeWidth={2} />)}
        </>
      )}
    </Plane>
  );
}
