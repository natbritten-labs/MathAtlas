'use client';

import React, { useId, useMemo, useRef } from 'react';
import { FONT, linear, niceTicks, useWidth } from '@/components/CollatzConjecture/shared/chart';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { sampleCurve, type Fn, type Point } from '@/lib/functions/formula';
import { show } from '@/lib/functions/format';
import { INK } from './palette';

/**
 * The chart every Functions demo draws in. One viewBox unit is one CSS pixel, so text keeps its size
 * on a phone. Axes can be linear or logarithmic. Curves are clipped to the plot and broken at poles
 * and gaps; handles are dragged with one finger or moved with the arrow keys.
 */

export interface Scales {
  x: (v: number) => number;
  y: (v: number) => number;
  /** Pixels back to values. */
  ix: (px: number) => number;
  iy: (py: number) => number;
  box: { left: number; right: number; top: number; bottom: number };
  width: number;
  height: number;
  xd: readonly [number, number];
  yd: readonly [number, number];
  logX: boolean;
  logY: boolean;
  clip: string;
}

const tick = (v: number) => {
  const a = Math.abs(v);
  if (a >= 1e6 || (a > 0 && a < 1e-3)) return show(v, 3).replace(/^1 × /, '');
  return show(v, 6);
};

/** Powers of ten across a log axis, with 2s and 5s when it spans under two decades. */
function logTicks(lo: number, hi: number, count: number): number[] {
  const [a, b] = [Math.log10(lo), Math.log10(hi)];
  const out: number[] = [];
  const every = Math.max(1, Math.ceil((b - a) / count));
  for (let e = Math.floor(a); e <= Math.ceil(b); e++) {
    if (e % every === 0) out.push(10 ** e);
    if (b - a < 2.2) out.push(2 * 10 ** e, 5 * 10 ** e);
  }
  return out.filter((t) => t >= lo * 0.999 && t <= hi * 1.001);
}

export function Plot({
  x: xd,
  y: yd,
  height = (w) => Math.min(340, Math.max(230, w * 0.56)),
  equal = false,
  logX = false,
  logY = false,
  xLabel,
  yLabel,
  formatX = tick,
  formatY = tick,
  xTicks,
  yTicks,
  label,
  left = 40,
  axes = true,
  children,
}: {
  x: readonly [number, number];
  y: readonly [number, number];
  height?: number | ((width: number) => number);
  /** Give both axes the same scale, so slopes and circles look right. Overrides height. */
  equal?: boolean;
  logX?: boolean;
  logY?: boolean;
  xLabel?: string;
  yLabel?: string;
  formatX?: (v: number) => string;
  formatY?: (v: number) => string;
  xTicks?: readonly number[];
  yTicks?: readonly number[];
  /** What the chart shows, for screen readers. */
  label: string;
  /** Room for the vertical axis numbers. */
  left?: number;
  axes?: boolean;
  children: (s: Scales) => React.ReactNode;
}) {
  const [ref, measured] = useWidth<HTMLDivElement>();
  const clip = `clip-${useId().replace(/[^\w-]/g, '')}`;
  const w = Math.max(240, measured);
  const bottom = xLabel ? 36 : 22;
  const top = 12;
  const right = 16;
  const inner = w - left - right;
  const h = Math.round(equal ? (inner * (yd[1] - yd[0])) / (xd[1] - xd[0]) + top + bottom : typeof height === 'function' ? height(w) : height);
  const box = { left, right: w - right, top, bottom: h - bottom };
  const fx = logX ? (v: number) => Math.log10(v) : (v: number) => v;
  const fy = logY ? (v: number) => Math.log10(v) : (v: number) => v;
  const lx = linear(fx(xd[0]), fx(xd[1]), box.left, box.right);
  const ly = linear(fy(yd[0]), fy(yd[1]), box.bottom, box.top);
  const bx = linear(box.left, box.right, fx(xd[0]), fx(xd[1]));
  const by = linear(box.bottom, box.top, fy(yd[0]), fy(yd[1]));
  const s: Scales = {
    x: (v) => lx(fx(v)),
    y: (v) => ly(fy(v)),
    ix: (px) => (logX ? 10 ** bx(px) : bx(px)),
    iy: (py) => (logY ? 10 ** by(py) : by(py)),
    box,
    width: w,
    height: h,
    xd,
    yd,
    logX,
    logY,
    clip: `url(#${clip})`,
  };
  const xs = xTicks ?? (logX ? logTicks(xd[0], xd[1], w < 420 ? 4 : 8) : niceTicks(xd[0], xd[1], w < 420 ? 5 : 9));
  const ys = yTicks ?? (logY ? logTicks(yd[0], yd[1], 6) : niceTicks(yd[0], yd[1], h < 220 ? 4 : 6));
  return (
    <div ref={ref} className="w-full">
      <svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`} role="group" aria-label={label} style={{ display: 'block' }}>
        <defs>
          <clipPath id={clip}>
            <rect x={box.left} y={box.top} width={box.right - box.left} height={box.bottom - box.top} />
          </clipPath>
        </defs>
        {axes && (
          <g fontSize={FONT.tick} fill={INK.dim}>
            {ys.map((t) => (
              <g key={`y${t}`}>
                <line x1={box.left} x2={box.right} y1={s.y(t)} y2={s.y(t)} stroke={INK.grid} />
                <text x={box.left - 5} y={s.y(t) + 4} textAnchor="end">
                  {formatY(t)}
                </text>
              </g>
            ))}
            {xs.map((t) => (
              <g key={`x${t}`}>
                <line x1={s.x(t)} x2={s.x(t)} y1={box.top} y2={box.bottom} stroke={INK.grid} />
                <text x={s.x(t)} y={box.bottom + 14} textAnchor="middle">
                  {formatX(t)}
                </text>
              </g>
            ))}
            <line x1={box.left} x2={box.right} y1={!logY && yd[0] < 0 && yd[1] > 0 ? s.y(0) : box.bottom} y2={!logY && yd[0] < 0 && yd[1] > 0 ? s.y(0) : box.bottom} stroke={INK.axis} />
            <line y1={box.top} y2={box.bottom} x1={!logX && xd[0] < 0 && xd[1] > 0 ? s.x(0) : box.left} x2={!logX && xd[0] < 0 && xd[1] > 0 ? s.x(0) : box.left} stroke={INK.axis} />
          </g>
        )}
        {children(s)}
        {xLabel && (
          <text x={(box.left + box.right) / 2} y={h - 5} textAnchor="middle" fontSize={FONT.label} fill={INK.text}>
            {xLabel}
          </text>
        )}
        {yLabel && (
          <Label x={box.left + 5} y={box.top + 11} colour={INK.text}>
            {yLabel}
          </Label>
        )}
      </svg>
    </div>
  );
}

/** Chart text with a dark outline, so it stays legible where it crosses a curve. */
export function Label({ x, y, colour = INK.text, anchor = 'start', size = FONT.tick, children }: { x: number; y: number; colour?: string; anchor?: 'start' | 'middle' | 'end'; size?: number; children: React.ReactNode }) {
  return (
    <text x={x} y={y} textAnchor={anchor} fontSize={size} fill={colour} stroke={INK.background} strokeWidth={3} strokeLinejoin="round" paintOrder="stroke" style={{ pointerEvents: 'none' }}>
      {children}
    </text>
  );
}

/** SVG path data through points, with off-screen heights brought back to just outside the plot. */
function pathOf(points: readonly Point[], s: Scales): string {
  const far = 4 * (s.box.bottom - s.box.top);
  let d = '';
  for (const [vx, vy] of points) {
    const px = s.x(vx);
    let py = s.y(vy);
    if (!Number.isFinite(px) || Number.isNaN(py)) continue;
    py = Math.max(s.box.top - far, Math.min(s.box.bottom + far, py));
    d += `${d ? 'L' : 'M'}${px.toFixed(2)},${py.toFixed(2)}`;
  }
  return d;
}

/** The graph of a function, broken wherever it has no value, jumps or runs off to infinity. */
export function Curve({ f, s, colour = INK.f, width = 2.4, dash, opacity, from, to }: { f: Fn; s: Scales; colour?: string; width?: number; dash?: string; opacity?: number; from?: number; to?: number }) {
  const [a, b] = [Math.max(s.xd[0], from ?? -Infinity), Math.min(s.xd[1], to ?? Infinity)];
  const { xd, yd, logX, logY } = s;
  const curve = useMemo(() => {
    if (!logX && !logY) return sampleCurve(f, a, b, yd[1] - yd[0]);
    // On log paper, step evenly along the paper and measure jumps in decades.
    const along: Fn = (u) => {
      const y = f(logX ? 10 ** u : u);
      const v = logY ? Math.log10(y) : y;
      return Number.isFinite(v) ? v : NaN;
    };
    const back = (v: number) => (logX ? Math.log10(v) : v);
    const span = logY ? Math.log10(yd[1] / yd[0]) : yd[1] - yd[0];
    const got = sampleCurve(along, back(a), back(b), span);
    return { ...got, segments: got.segments.map((seg) => seg.map(([u, v]) => [logX ? 10 ** u : u, logY ? 10 ** v : v] as const)) };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the domains are fresh arrays each render
  }, [f, a, b, xd[0], xd[1], yd[0], yd[1], logX, logY]);
  return (
    <g clipPath={s.clip}>
      {curve.segments.map((seg, i) =>
        seg.length === 1 ? (
          <circle key={i} cx={s.x(seg[0][0])} cy={s.y(seg[0][1])} r={width} fill={colour} opacity={opacity} />
        ) : (
          <path key={i} d={pathOf(seg, s)} fill="none" stroke={colour} strokeWidth={width} strokeDasharray={dash} strokeLinejoin="round" strokeLinecap="round" opacity={opacity} />
        ),
      )}
    </g>
  );
}

export function Polyline({ points, s, colour, width = 2, dash, opacity, fill = 'none' }: { points: readonly Point[]; s: Scales; colour: string; width?: number; dash?: string; opacity?: number; fill?: string }) {
  return <path d={pathOf(points, s)} clipPath={s.clip} fill={fill} stroke={colour} strokeWidth={width} strokeDasharray={dash} strokeLinejoin="round" opacity={opacity} />;
}

/** Data points. */
export function Dots({ points, s, colour = INK.data, r = 3.5, hollow = false }: { points: readonly Point[]; s: Scales; colour?: string; r?: number; hollow?: boolean }) {
  return (
    <g clipPath={s.clip}>
      {points.map(([px, py], i) => (
        <circle key={i} cx={s.x(px)} cy={s.y(py)} r={r} fill={hollow ? INK.background : colour} stroke={hollow ? colour : INK.background} strokeWidth={hollow ? 1.8 : 1} />
      ))}
    </g>
  );
}

/** A dashed vertical or horizontal line across the plot. */
export function Rule({ s, x, y, colour = INK.ghost, dash = '5 4', width = 1.4 }: { s: Scales; x?: number; y?: number; colour?: string; dash?: string; width?: number }) {
  if (x !== undefined) return <line x1={s.x(x)} x2={s.x(x)} y1={s.box.top} y2={s.box.bottom} stroke={colour} strokeWidth={width} strokeDasharray={dash} clipPath={s.clip} />;
  if (y !== undefined) return <line x1={s.box.left} x2={s.box.right} y1={s.y(y)} y2={s.y(y)} stroke={colour} strokeWidth={width} strokeDasharray={dash} clipPath={s.clip} />;
  return null;
}

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const snapTo = (v: number, step: number) => Number((Math.round(v / step) * step).toPrecision(12));

/**
 * A draggable point. `lock` keeps it on a horizontal ("x") or vertical ("y") line. Values snap to
 * `step` and stay inside `xRange` and `yRange` (the plot window by default).
 */
export function Handle({
  s,
  x,
  y,
  onMove,
  colour = INK.input,
  label,
  lock,
  step = 0.1,
  stepY = step,
  xRange = s.xd,
  yRange = s.yd,
  r = 8,
  onStep,
}: {
  s: Scales;
  x: number;
  y: number;
  onMove: (x: number, y: number) => void;
  colour?: string;
  label: string;
  lock?: 'x' | 'y';
  step?: number;
  stepY?: number;
  xRange?: readonly [number, number];
  yRange?: readonly [number, number];
  r?: number;
  /** Take over the arrow keys where one `step` is not a useful move, as on a log axis. */
  onStep?: (by: number) => void;
}) {
  const latest = useRef(s);
  latest.current = s;
  const move = (nx: number, ny: number) => onMove(lock === 'y' ? x : clamp(snapTo(nx, step), xRange), lock === 'x' ? y : clamp(snapTo(ny, stepY), yRange));
  const drag = useSinglePointerDrag<{ dx: number; dy: number; x: number; y: number }, SVGGElement>({
    onStart: (e) => {
      const p = chartPoint(e, latest.current);
      return p && { dx: s.x(x) - p.x, dy: s.y(y) - p.y, x, y };
    },
    onMove: (e, from) => {
      const p = chartPoint(e, latest.current);
      if (p) move(latest.current.ix(p.x + from.dx), latest.current.iy(p.y + from.dy));
    },
    onCancel: (from) => onMove(from.x, from.y),
  });
  const onKeyDown = (e: React.KeyboardEvent) => {
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (!dir) return;
    e.preventDefault();
    // A handle that only slides one way answers to either pair of arrows.
    const along = dir[0] + dir[1];
    const size = e.shiftKey ? 5 : 1;
    if (onStep) onStep(along * size);
    else if (lock === 'x') move(x + along * step * size, y);
    else if (lock === 'y') move(x, y + along * stepY * size);
    else move(x + dir[0] * step * size, y + dir[1] * stepY * size);
  };
  const [cx, cy] = [s.x(x), s.y(y)];
  if (!Number.isFinite(cx) || !Number.isFinite(cy)) return null;
  return (
    <g
      ref={holdStill}
      {...drag}
      onKeyDown={onKeyDown}
      tabIndex={0}
      role="slider"
      aria-label={label}
      aria-valuenow={lock === 'y' ? y : x}
      aria-valuetext={lock === 'x' ? show(x) : lock === 'y' ? show(y) : `${show(x)}, ${show(y)}`}
      data-handle={label}
      className="group cursor-grab outline-none active:cursor-grabbing"
    >
      <circle cx={cx} cy={cy} r={r + 5} fill={colour} opacity={0.25} className="group-focus-visible:opacity-70" />
      <circle cx={cx} cy={cy} r={r} fill={colour} stroke={INK.background} strokeWidth={1.5} />
      <circle cx={cx} cy={cy} r={22} fill="transparent" />
    </g>
  );
}

/**
 * A ref for anything dragged inside an SVG: one finger drags it instead of scrolling the page, and two
 * still zoom. Chrome honours `touch-action` on an <svg> but not on the shapes inside it, so without
 * this it takes the touch over after a few pixels and cancels the drag.
 */
export function holdStill(el: SVGElement | null) {
  if (!el) return;
  const stop = (e: TouchEvent) => {
    if (e.touches.length === 1 && e.cancelable) e.preventDefault();
  };
  el.addEventListener('touchmove', stop, { passive: false });
  return () => el.removeEventListener('touchmove', stop);
}

/** A pointer's position in chart pixels. */
export function chartPoint(e: React.PointerEvent<SVGElement>, s: Scales): { x: number; y: number } | null {
  const svg = e.currentTarget.ownerSVGElement;
  if (!svg) return null;
  const rect = svg.getBoundingClientRect();
  if (!(rect.width > 0)) return { x: e.clientX || 0, y: e.clientY || 0 };
  return { x: ((e.clientX - rect.left) / rect.width) * s.width, y: ((e.clientY - rect.top) / rect.height) * s.height };
}
