'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { INK } from '@/components/Fourier/shared/palette';
import { type Frame, svgPoint } from '@/components/Fourier/shared/plot';
import { WAVES, drawingToSamples, paintHeights, sampleFunction, type WaveId } from '@/lib/fourier/series';

/**
 * A periodic wave the reader can pick or draw, shared by the Fourier series demos. The drawing is
 * a grid of CELLS heights across one period; dragging paints them, filling the gaps between pointer
 * positions. Picking a preset loads its heights, so a preset can be edited by drawing over it.
 */

const CELLS = 128;
/** Heights a drawing may take. */
const Y_RANGE: [number, number] = [-3, 3];
/** The vertical range shown, a little more than the drawing range so overshoot stays visible. */
export const VIEW: [number, number] = [-3.6, 3.6];
export const VIEW_TICKS = [-3, -2, -1, 0, 1, 2, 3];

type Source = WaveId | 'drawn';

export const SOURCE_OPTIONS = (ids: WaveId[], drawn = true): { value: Source; label: string }[] => [
  ...ids.map((id) => ({ value: id as Source, label: WAVES[id].label })),
  ...(drawn ? [{ value: 'drawn' as Source, label: 'Your drawing' }] : []),
];

/** Heights for a preset, scaled into the drawing range. */
function presetHeights(id: WaveId): Float64Array {
  return sampleFunction(WAVES[id].f, CELLS);
}

export function useWave(initial: WaveId, m: number) {
  const [source, setSource] = useState<Source>(initial);
  const [heights, setHeights] = useState<Float64Array>(() => presetHeights(initial));

  const samples = useMemo(() => {
    if (source === 'drawn') return drawingToSamples(heights, m);
    // Presets are sampled from their formulas, so jumps stay sharp.
    return sampleFunction(WAVES[source].f, m);
  }, [source, heights, m]);

  const choose = useCallback((s: Source) => {
    setSource(s);
    if (s !== 'drawn') setHeights(presetHeights(s));
  }, []);

  const paint = useCallback((from: [number, number] | null, to: [number, number]) => {
    setSource('drawn');
    setHeights((h) => paintHeights(h, from, to, Y_RANGE[0], Y_RANGE[1]));
  }, []);

  const clear = useCallback(() => {
    setSource('drawn');
    setHeights(new Float64Array(CELLS));
  }, []);

  const flat = source === 'drawn' && heights.every((v) => v === heights[0]);
  return { source, heights, samples, choose, paint, clear, flat, wave: source === 'drawn' ? null : WAVES[source] };
}

/**
 * An SVG the reader can draw on. Pointer positions are converted to data coordinates through the
 * frame and passed to onPaint with the previous position, so a fast stroke leaves no gaps.
 */
export function DrawSurface({
  frame,
  onPaint,
  label,
  children,
}: {
  frame: Frame;
  onPaint: (from: [number, number] | null, to: [number, number]) => void;
  label: string;
  children: React.ReactNode;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const last = useRef<[number, number] | null>(null);
  const down = useRef(false);

  const at = (e: React.PointerEvent<SVGSVGElement>): [number, number] | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const [px, py] = svgPoint(e, svg);
    const x = frame.invertX(px);
    const y = frame.invertY(py);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    return [Math.min(Math.PI - 1e-9, Math.max(-Math.PI, x)), y];
  };

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${frame.width} ${frame.height}`}
      width="100%"
      className="block touch-none select-none rounded"
      style={{ background: INK.background, cursor: 'crosshair' }}
      role="img"
      aria-label={label}
      onPointerDown={(e) => {
        down.current = true;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        const p = at(e);
        if (p) onPaint(null, p);
        last.current = p;
      }}
      onPointerMove={(e) => {
        if (!down.current) return;
        const p = at(e);
        if (!p) return;
        onPaint(last.current, p);
        last.current = p;
      }}
      onPointerUp={() => {
        down.current = false;
        last.current = null;
      }}
      onPointerCancel={() => {
        down.current = false;
        last.current = null;
      }}
    >
      {children}
    </svg>
  );
}

/** x ticks at multiples of π/2, labelled. */
export const PI_TICKS = [-Math.PI, -Math.PI / 2, 0, Math.PI / 2, Math.PI];
export const formatPi = (v: number) => {
  const k = Math.round((v / Math.PI) * 2);
  return { [-2]: '−π', [-1]: '−π/2', 0: '0', 1: 'π/2', 2: 'π' }[k] ?? '';
};
