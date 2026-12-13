'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { INK } from '@/components/Fourier/shared/palette';
import { svgPoint } from '@/components/Fourier/shared/plot';
import { MAX_INPUT_POINTS, PRESETS, epicycles, presetCurve, resampleClosed, selfCrossings, thinPoints, type PresetId, type Pt } from '@/lib/fourier/epicycles';

/**
 * A closed curve the reader picks or draws, shared by the epicycle demos, with its resampled
 * points and circles. Drawing collects pointer positions while the button is down; letting go
 * closes the curve. Very long strokes are thinned as they grow, so any drawing stays fast.
 */

export const SAMPLES = 256;
const VIEW_SIZE = 400;
const HALF = 1.2; // the view shows [−HALF, HALF]²

export const toPx = (v: number) => ((v + HALF) / (2 * HALF)) * VIEW_SIZE;
export const toPy = (v: number) => ((HALF - v) / (2 * HALF)) * VIEW_SIZE;

type Choice = PresetId | 'drawn';
export const CURVE_OPTIONS: { value: Choice; label: string }[] = [...PRESETS.map((p) => ({ value: p.id as Choice, label: p.label })), { value: 'drawn', label: 'Your drawing' }];

export function useCurve(initial: PresetId) {
  const [choice, setChoice] = useState<Choice>(initial);
  const [raw, setRaw] = useState<Pt[]>(() => presetCurve(initial));
  const samples = useMemo(() => resampleClosed(raw, SAMPLES), [raw]);
  const cycles = useMemo(() => epicycles(samples), [samples]);
  const crossings = useMemo(() => selfCrossings(raw.length > 2 ? raw : []), [raw]);

  const choose = useCallback((c: Choice) => {
    setChoice(c);
    setRaw(c === 'drawn' ? [] : presetCurve(c));
  }, []);
  const setDrawn = useCallback((pts: Pt[]) => {
    setChoice('drawn');
    setRaw(thinPoints(pts));
  }, []);

  return { choice, raw, samples, cycles, crossings, choose, setDrawn };
}

/** Polyline path through points in curve coordinates. */
export function curvePath(pts: readonly Pt[], close = false): string {
  let d = '';
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i];
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    d += `${d ? 'L' : 'M'}${toPx(x).toFixed(1)},${toPy(y).toFixed(1)}`;
  }
  return close && d ? `${d}Z` : d;
}

/**
 * The drawing surface. While the pointer is down the stroke is drawn in yellow; on release it is
 * handed to onDrawn. Children are drawn on top (circles, reconstructions).
 */
export function CurvePad({ onDrawn, label, children }: { onDrawn: (pts: Pt[]) => void; label: string; children: React.ReactNode }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [stroke, setStroke] = useState<Pt[] | null>(null);
  const strokeRef = useRef<Pt[] | null>(null);

  const at = (e: React.PointerEvent<SVGSVGElement>): Pt | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const [px, py] = svgPoint(e, svg);
    if (!Number.isFinite(px) || !Number.isFinite(py)) return null;
    const x = (Math.max(0, Math.min(VIEW_SIZE, px)) / VIEW_SIZE) * 2 * HALF - HALF;
    const y = HALF - (Math.max(0, Math.min(VIEW_SIZE, py)) / VIEW_SIZE) * 2 * HALF;
    return [x, y];
  };

  const finish = () => {
    const pts = strokeRef.current;
    strokeRef.current = null;
    setStroke(null);
    if (pts) onDrawn(pts);
  };

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${VIEW_SIZE} ${VIEW_SIZE}`}
      width="100%"
      className="block touch-none select-none rounded"
      style={{ background: INK.background, cursor: 'crosshair' }}
      role="img"
      aria-label={label}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture?.(e.pointerId);
        const p = at(e);
        strokeRef.current = p ? [p] : [];
        setStroke(strokeRef.current);
      }}
      onPointerMove={(e) => {
        const s = strokeRef.current;
        if (!s) return;
        const p = at(e);
        if (!p) return;
        let next = [...s, p];
        if (next.length > MAX_INPUT_POINTS) next = thinPoints(next, Math.floor(MAX_INPUT_POINTS / 2));
        strokeRef.current = next;
        setStroke(next);
      }}
      onPointerUp={finish}
      onPointerCancel={finish}
    >
      <line x1={0} x2={VIEW_SIZE} y1={toPy(0)} y2={toPy(0)} stroke={INK.grid} />
      <line x1={toPx(0)} x2={toPx(0)} y1={0} y2={VIEW_SIZE} stroke={INK.grid} />
      {children}
      {stroke && stroke.length > 0 && <path d={curvePath(stroke)} fill="none" stroke={INK.highlight} strokeWidth={2} />}
    </svg>
  );
}
