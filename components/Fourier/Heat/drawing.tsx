'use client';

import React, { useCallback, useRef } from 'react';
import { mapColor, THERMAL } from '@/components/Fourier/shared/kit';
import { INK } from '@/components/Fourier/shared/palette';
import { svgPoint, type Frame } from '@/components/Fourier/shared/plot';

/**
 * Pieces shared by the heat-equation demos: a temperature profile the reader draws with the
 * pointer, the presets offered beside it, and the rod drawn as a bar coloured by temperature.
 * Profiles are arrays of DRAW_POINTS values in [0, 1], spread evenly along the rod or ring.
 */

export const DRAW_POINTS = 101;

export type PresetId = 'box' | 'spikes' | 'ramp' | 'mode';

export const PRESETS: { value: PresetId; label: string }[] = [
  { value: 'box', label: 'Hot middle' },
  { value: 'spikes', label: 'Two hot spots' },
  { value: 'ramp', label: 'Ramp' },
  { value: 'mode', label: 'One sine' },
];

export function preset(id: PresetId): Float64Array {
  return Float64Array.from({ length: DRAW_POINTS }, (_, i) => {
    const s = i / (DRAW_POINTS - 1);
    switch (id) {
      case 'box':
        return Math.abs(s - 0.5) < 0.15 ? 1 : 0.05;
      case 'spikes':
        return 0.9 * Math.exp(-(((s - 0.25) / 0.04) ** 2)) + 0.6 * Math.exp(-(((s - 0.7) / 0.06) ** 2));
      case 'ramp':
        return 0.1 + 0.85 * s;
      case 'mode':
        return 0.5 + 0.45 * Math.sin(2 * Math.PI * s);
    }
  });
}

/**
 * Pointer handlers that let the reader paint values onto `values` inside the frame's data box.
 * The data x range is mapped to the array index, the y range [0, 1] to the value. Moving fast
 * fills in every index passed over, so the drawn curve has no gaps.
 */
export function useProfileDrawing(frame: Frame, values: Float64Array, onChange: (next: Float64Array) => void) {
  const last = useRef<number | null>(null);
  const latest = useRef(values);
  latest.current = values;

  const apply = useCallback(
    (e: React.PointerEvent<SVGElement>) => {
      const svg = (e.currentTarget as SVGElement).ownerSVGElement ?? (e.currentTarget as unknown as SVGSVGElement);
      const [px, py] = svgPoint(e, svg);
      const [x0, x1] = frame.xDomain;
      const s = (frame.invertX(px) - x0) / (x1 - x0);
      const v = Math.min(1, Math.max(0, frame.invertY(py)));
      if (!Number.isFinite(s) || !Number.isFinite(v)) return;
      const n = latest.current.length;
      const idx = Math.min(n - 1, Math.max(0, Math.round(s * (n - 1))));
      const next = Float64Array.from(latest.current);
      const from = last.current ?? idx;
      const fromValue = last.current === null ? v : next[from];
      const lo = Math.min(from, idx);
      const hi = Math.max(from, idx);
      for (let i = lo; i <= hi; i++) {
        const f = hi === lo ? 1 : idx > from ? (i - from) / (idx - from) : (from - i) / (from - idx);
        next[i] = fromValue + (v - fromValue) * f;
      }
      last.current = idx;
      onChange(next);
    },
    [frame, onChange],
  );

  return {
    onPointerDown: (e: React.PointerEvent<SVGElement>) => {
      (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
      last.current = null;
      apply(e);
    },
    onPointerMove: (e: React.PointerEvent<SVGElement>) => {
      if (e.buttons === 0 && e.pointerType === 'mouse') return;
      if (last.current === null) return;
      apply(e);
    },
    onPointerUp: () => {
      last.current = null;
    },
    onPointerLeave: () => {
      last.current = null;
    },
  };
}

/** A transparent rectangle over the frame's data box that takes the drawing gestures. */
export function DrawSurface({ frame, handlers, label }: { frame: Frame; handlers: ReturnType<typeof useProfileDrawing>; label: string }) {
  return (
    <rect
      x={frame.left}
      y={frame.top}
      width={frame.right - frame.left}
      height={frame.bottom - frame.top}
      fill="transparent"
      style={{ cursor: 'crosshair', touchAction: 'none' }}
      aria-label={label}
      {...handlers}
    />
  );
}

/** The rod as a bar of `segments` cells, each coloured by temperature (0 cold, 1 hot). */
export function RodBar({
  values,
  x0,
  x1,
  y,
  height,
  label,
}: {
  values: ArrayLike<number>;
  x0: number;
  x1: number;
  y: number;
  height: number;
  label?: string;
}) {
  const n = values.length;
  const w = (x1 - x0) / Math.max(1, n);
  return (
    <g>
      {Array.from({ length: n }, (_, i) => (
        <rect key={i} x={x0 + i * w} y={y} width={w + 0.6} height={height} fill={mapColor(THERMAL, Number.isFinite(values[i]) ? values[i] : 0)} />
      ))}
      <rect x={x0} y={y} width={x1 - x0} height={height} fill="none" stroke={INK.axis} />
      {label && (
        <text x={x0} y={y - 4} fontSize={10} fill={INK.dim}>
          {label}
        </text>
      )}
    </g>
  );
}
