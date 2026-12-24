'use client';

import React, { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { INK } from './palette';

/**
 * Charts that keep their text legible on a phone. Older modules draw SVG in a fixed ~600-unit
 * viewBox, which shrinks 10-unit text to 6px at 390px wide. These charts measure their container
 * and draw in real pixels (one viewBox unit = one CSS pixel), so FONT really is 11px everywhere;
 * the layout adapts to the width instead of the text shrinking.
 */

/** Chart text sizes in CSS pixels. */
export const FONT = { tick: 11, label: 12, title: 13 } as const;

/**
 * className for a DemoStat whose value can be a long number: the value wraps (breaking anywhere
 * if it must) instead of being cut short with an ellipsis.
 */
export const WRAP_STAT = '[&>div:first-child]:whitespace-normal [&>div:first-child]:[overflow-wrap:anywhere]';

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** The rendered width of an element, updated on resize. `fallback` is used before measuring. */
export function useWidth<T extends HTMLElement>(fallback = 600): [RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(fallback);
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const w = Math.round(el.getBoundingClientRect().width);
      if (w > 0) setWidth(w);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width];
}

/**
 * An SVG drawn in pixels at its container's width. `height` may depend on the width, for
 * example to keep a square plot square. Children get the width and height to lay out with.
 */
export function PixelSvg({
  height,
  label,
  children,
  className,
  onPointer,
}: {
  height: number | ((width: number) => number);
  label: string;
  children: (width: number, height: number) => React.ReactNode;
  className?: string;
  /** Pointer position in chart pixels, on move and down; null when the pointer leaves. */
  onPointer?: (p: { x: number; y: number; down: boolean } | null) => void;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const w = Math.max(240, width);
  const h = Math.max(80, Math.round(typeof height === 'function' ? height(w) : height));
  const pointer = (e: React.PointerEvent<SVGSVGElement>, down: boolean) => {
    if (!onPointer) return;
    const box = e.currentTarget.getBoundingClientRect();
    onPointer({ x: ((e.clientX - box.left) / box.width) * w, y: ((e.clientY - box.top) / box.height) * h, down });
  };
  return (
    <div ref={ref} className={className} style={{ width: '100%' }}>
      <svg
        width="100%"
        height={h}
        viewBox={`0 0 ${w} ${h}`}
        role="img"
        aria-label={label}
        style={{ display: 'block', touchAction: onPointer ? 'none' : undefined }}
        onPointerMove={onPointer ? (e) => pointer(e, e.buttons > 0) : undefined}
        onPointerDown={onPointer ? (e) => pointer(e, true) : undefined}
        onPointerLeave={onPointer ? () => onPointer(null) : undefined}
      >
        {children(w, h)}
      </svg>
    </div>
  );
}

/** A linear map from [d0, d1] to [r0, r1]; a degenerate domain maps to the middle of the range. */
export function linear(d0: number, d1: number, r0: number, r1: number): (v: number) => number {
  if (!(Number.isFinite(d0) && Number.isFinite(d1)) || d0 === d1) return () => (r0 + r1) / 2;
  return (v) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0);
}

/** About `count` round tick values covering [lo, hi]. */
export function niceTicks(lo: number, hi: number, count = 5): number[] {
  if (!Number.isFinite(lo) || !Number.isFinite(hi) || hi <= lo) return Number.isFinite(lo) ? [lo] : [];
  const raw = (hi - lo) / Math.max(1, count);
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? 10 * mag;
  const ticks: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-9; v += step) ticks.push(Math.round(v / step) * step);
  return ticks;
}

/** Compact tick text: 1200 → 1.2k, 3 000 000 → 3M, 1e12 → 10¹². */
export function tickText(v: number): string {
  const a = Math.abs(v);
  if (a === 0) return '0';
  if (a >= 1e9) return `10${superscript(Math.round(Math.log10(a)))}`;
  if (a >= 1e6) return `${+(v / 1e6).toFixed(1)}M`;
  if (a >= 1e4) return `${+(v / 1e3).toFixed(1)}k`;
  if (a < 0.01) return v.toExponential(0);
  return `${+v.toFixed(2)}`;
}

const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
/** An integer in superscript digits, for exponents in chart text. */
export function superscript(k: number): string {
  return `${k < 0 ? '⁻' : ''}${String(Math.abs(k))
    .split('')
    .map((d) => SUPERSCRIPTS[+d])
    .join('')}`;
}

export interface Margins {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export const MARGINS: Margins = { left: 44, right: 18, top: 12, bottom: 34 };

/**
 * Axes with gridlines and tick labels. Pass the plot box, the scales and the tick values; labels
 * are formatted with `format` (default tickText). Draw the data after this so it sits on top.
 */
export function Axes({
  box,
  x,
  y,
  xTicks,
  yTicks,
  xLabel,
  yLabel,
  formatX = tickText,
  formatY = tickText,
}: {
  box: { left: number; right: number; top: number; bottom: number };
  x: (v: number) => number;
  y: (v: number) => number;
  xTicks: number[];
  yTicks: number[];
  xLabel?: string;
  yLabel?: string;
  formatX?: (v: number) => React.ReactNode;
  formatY?: (v: number) => React.ReactNode;
}) {
  return (
    <g fontSize={FONT.tick} fill={INK.dim}>
      {yTicks.map((t) => (
        <g key={`y${t}`}>
          <line x1={box.left} x2={box.right} y1={y(t)} y2={y(t)} stroke={INK.grid} />
          <text x={box.left - 4} y={y(t) + 4} textAnchor="end">
            {formatY(t)}
          </text>
        </g>
      ))}
      {xTicks.map((t) => (
        <g key={`x${t}`}>
          <line x1={x(t)} x2={x(t)} y1={box.top} y2={box.bottom} stroke={INK.grid} />
          <text x={x(t)} y={box.bottom + 14} textAnchor="middle">
            {formatX(t)}
          </text>
        </g>
      ))}
      <line x1={box.left} x2={box.right} y1={box.bottom} y2={box.bottom} stroke={INK.axis} />
      <line x1={box.left} x2={box.left} y1={box.top} y2={box.bottom} stroke={INK.axis} />
      {xLabel && (
        <text x={(box.left + box.right) / 2} y={box.bottom + 29} textAnchor="middle" fontSize={FONT.label} fill={INK.text}>
          {xLabel}
        </text>
      )}
      {yLabel && (
        <text x={box.left + 4} y={box.top + 12} fontSize={FONT.label} fill={INK.text}>
          {yLabel}
        </text>
      )}
    </g>
  );
}

/** A polyline path through finite points only, breaking the line at any gap. */
export function pathThrough(points: readonly (readonly [number, number])[]): string {
  let d = '';
  let pen = false;
  for (const [px, py] of points) {
    if (!Number.isFinite(px) || !Number.isFinite(py)) {
      pen = false;
      continue;
    }
    d += `${pen ? 'L' : 'M'}${px.toFixed(1)},${py.toFixed(1)}`;
    pen = true;
  }
  return d;
}

/**
 * True while the element is on screen (with a margin). Animation loops and long chunked runs use
 * it to pause while their demo is scrolled away.
 */
export function useInView(ref: RefObject<Element | null>, rootMargin = '120px'): boolean {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin]);
  return visible;
}

/**
 * Call `frame(dt)` on every animation frame while `running` and the element is on screen. dt is in
 * seconds, capped at 50 ms. The latest callback is always used, so it can read fresh state.
 */
export function useLoop(ref: RefObject<Element | null>, running: boolean, frame: (dt: number) => void): void {
  const visible = useInView(ref);
  const frameRef = useRef(frame);
  useEffect(() => {
    frameRef.current = frame;
  });
  useEffect(() => {
    if (!running || !visible) return;
    let id = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      frameRef.current(dt);
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [running, visible]);
}
