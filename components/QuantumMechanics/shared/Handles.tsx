'use client';

import React, { useEffect, useRef, useState, type RefObject } from 'react';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { clamp, type Plot } from './kit';

/** The size of an element in CSS pixels, kept up to date. */
export function useSize(ref: RefObject<HTMLElement | null>): [number, number] {
  const [size, setSize] = useState<[number, number]>([0, 0]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setSize([el.clientWidth, el.clientHeight]);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return size;
}

function Handle({ x, y, min, max, value, step, colour, name, toValue, onChange, across }: { x: number; y: number; min: number; max: number; value: number; step: number; colour: string; name: string; toValue: (px: number) => number; onChange: (v: number) => void; across: boolean }) {
  const drag = useSinglePointerDrag<{ from: number; at: number }, HTMLDivElement>({
    onStart: (e) => ({ from: across ? e.clientX : e.clientY, at: across ? x : y }),
    onMove: (e, s) => onChange(clamp(toValue(s.at + (across ? e.clientX : e.clientY) - s.from), min, max)),
  });
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={name}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={Number(value.toFixed(3))}
      aria-orientation={across ? 'horizontal' : 'vertical'}
      className={`absolute flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white ${across ? 'cursor-ew-resize' : 'cursor-ns-resize'}`}
      style={{ left: x, top: y, touchAction: 'pinch-zoom' }}
      onKeyDown={(e) => {
        const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5 }[e.key];
        if (d === undefined) return;
        e.preventDefault();
        onChange(clamp(value + d * step, min, max));
      }}
      {...drag}
    >
      <span aria-hidden className="block h-4 w-4 rounded-full border-2" style={{ borderColor: colour, background: 'rgba(10, 10, 26, 0.75)' }} />
    </div>
  );
}

/**
 * Round grips over a chart, each at a fixed x and free to move up and down (or the other way round
 * with `across`). They are ordinary elements, so the page still scrolls everywhere else on the chart,
 * and the arrow keys move whichever has focus.
 */
export function Handles({ plot, at, values, min, max, step, colour, name, onChange, across = false }: {
  plot: Plot;
  /** The coordinate that stays put, for each grip. */
  at: readonly number[];
  values: readonly number[];
  min: number;
  max: number;
  step: number;
  colour: string;
  name: (i: number) => string;
  onChange: (i: number, v: number) => void;
  across?: boolean;
}) {
  const y0 = plot.y(0);
  const perY = plot.y(1) - y0;
  return (
    <>
      {values.map((v, i) => (
        <Handle
          key={i}
          x={plot.x(across ? v : at[i])}
          y={plot.y(across ? at[i] : v)}
          min={min}
          max={max}
          step={step}
          value={v}
          colour={colour}
          name={name(i)}
          across={across}
          toValue={(px) => (across ? plot.xInv(px) : (px - y0) / perY)}
          onChange={(nv) => onChange(i, nv)}
        />
      ))}
    </>
  );
}

/** A smooth curve through points at even spacing (Catmull–Rom), as a function of x. */
export function through(xs: readonly number[], ys: readonly number[]): (x: number) => number {
  const n = xs.length;
  const h = xs[1] - xs[0];
  return (x) => {
    const t = clamp((x - xs[0]) / h, 0, n - 1);
    const i = Math.min(n - 2, Math.floor(t));
    const u = t - i;
    const p1 = ys[i];
    const p2 = ys[i + 1];
    const p0 = i > 0 ? ys[i - 1] : 2 * p1 - p2;
    const p3 = i + 2 < n ? ys[i + 2] : 2 * p2 - p1;
    return 0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u ** 3);
  };
}

/** A box for a canvas with things on top of it, and its size. */
export function useOverlay(): [RefObject<HTMLDivElement | null>, number, number] {
  const ref = useRef<HTMLDivElement>(null);
  const [w, h] = useSize(ref);
  return [ref, w, h];
}
