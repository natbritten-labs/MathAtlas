'use client';

import React, { useEffect, useState } from 'react';
import type { Plot } from '@/components/Complexity/shared/canvas';
import type { Potential } from '@/lib/qft/path-integral';
import { INK } from '../shared/canvas';

/** A numbered heading for one panel of a demo. */
export function PanelHeading({ step, title, children }: { step: string; title: string; children: React.ReactNode }) {
  return (
    <div className="border-t px-4 pb-2 pt-4 first:border-t-0">
      <h4 className="text-sm font-semibold text-foreground">
        <span className="mr-2 font-mono text-xs text-muted-foreground">{step}</span>
        {title}
      </h4>
      <p className="mt-1 text-xs text-muted-foreground">{children}</p>
    </div>
  );
}

/** A value that follows `value` only once it has stopped changing for `ms`. */
export function useDebounced<T>(value: T, ms = 160): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const id = window.setTimeout(() => setSettled(value), ms);
    return () => window.clearTimeout(id);
  }, [value, ms]);
  return settled;
}

// The set-up shared by the three panels of "Every Path at Once": a particle
// of unit mass goes from A = (−1, t = 0) to B = (+1, t = 2).
export const TOTAL_TIME = 2;
export const SEGMENTS = 10;
export const START = -1;
export const END = 1;

export type PotentialKind = 'free' | 'harmonic' | 'slope';

interface PotentialInfo {
  label: string;
  formula: string;
  V: Potential;
  dV: Potential;
  /** The constant second derivative of V. */
  curvature: number;
}

export const POTENTIALS: Record<PotentialKind, PotentialInfo> = {
  free: { label: 'Free', formula: 'V = 0', V: () => 0, dV: () => 0, curvature: 0 },
  harmonic: { label: 'Harmonic', formula: 'V = ½x²', V: (x) => 0.5 * x * x, dV: (x) => x, curvature: 1 },
  slope: { label: 'Linear slope', formula: 'V = x', V: (x) => x, dV: () => 1, curvature: 0 },
};

export const POTENTIAL_OPTIONS = (Object.keys(POTENTIALS) as PotentialKind[]).map((kind) => ({
  value: kind,
  label: POTENTIALS[kind].label,
}));

const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** 10 to an integer power as a tick label: 10⁻³. */
export function powerOfTen(exponent: number): string {
  if (exponent === 0) return '1';
  if (exponent === 1) return '10';
  const digits = [...String(Math.abs(exponent))].map((d) => SUPERSCRIPTS[Number(d)]).join('');
  return `10${exponent < 0 ? '⁻' : ''}${digits}`;
}

/** Integers from ⌈lo⌉ to ⌊hi⌋, thinned to at most `max` of them. */
export function integerTicks(lo: number, hi: number, max = 6): number[] {
  const first = Math.ceil(lo - 1e-9);
  const last = Math.floor(hi + 1e-9);
  const step = Math.max(1, Math.ceil((last - first + 1) / max));
  const out: number[] = [];
  for (let v = first; v <= last; v += step) out.push(v);
  return out;
}

/** An open circle: a measurement that should not be trusted. */
export function ring(ctx: CanvasRenderingContext2D, plot: Plot, x: number, y: number, colour: string = INK.open) {
  const px = plot.x(x);
  const py = plot.y(y);
  if (!Number.isFinite(px) || !Number.isFinite(py)) return;
  if (py < plot.top - 1 || py > plot.top + plot.height + 1) return;
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([2, 2]);
  ctx.beginPath();
  ctx.arc(px, py, 4, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

/** A straight arrow in pixel coordinates. */
export function arrow(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  colour: string,
  width = 2,
) {
  const angle = Math.atan2(y1 - y0, x1 - x0);
  const head = Math.min(9, 0.4 * Math.hypot(x1 - x0, y1 - y0));
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - head * Math.cos(angle - 0.45), y1 - head * Math.sin(angle - 0.45));
  ctx.lineTo(x1 - head * Math.cos(angle + 0.45), y1 - head * Math.sin(angle + 0.45));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
