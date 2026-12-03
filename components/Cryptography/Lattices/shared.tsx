'use client';

import React from 'react';
import { INK } from '../shared/canvas';

/** Pieces shared by the three Lattices demos. */

export const SMALL = '10px ui-sans-serif, system-ui, sans-serif';

/** The dark panel every picture sits on. */
export function Dark({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`space-y-3 p-4 ${className}`} style={{ background: INK.background }}>
      {children}
    </div>
  );
}

/** Parse "#rrggbb" into [r, g, b]. */
function rgb(hex: string): [number, number, number] {
  const v = parseInt(hex.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

const BASE = rgb('#0f172a');

/** A colour from dark slate (t = 0) to `hex` (t = 1). */
export function shade(hex: string, t: number): string {
  const c = rgb(hex);
  const u = Math.min(1, Math.max(0, Number.isFinite(t) ? t : 0));
  const mix = (i: number) => Math.round(BASE[i] + (c[i] - BASE[i]) * u);
  return `rgb(${mix(0)}, ${mix(1)}, ${mix(2)})`;
}

/**
 * Colour for a small signed value (noise, a small secret): 0 is dark, positive values lean to `pos`,
 * negative to `neg`, at full strength from |x| ≥ `scale`.
 */
export function signedShade(x: number, scale: number, pos: string = INK.lattice, neg: string = INK.secret): string {
  if (x === 0 || scale <= 0) return shade(pos, 0);
  return shade(x > 0 ? pos : neg, 0.25 + 0.75 * Math.min(1, Math.abs(x) / scale));
}

/**
 * Draw a matrix of values as a grid of coloured cells inside the rectangle (x, y, w, h).
 * `colour(i, j)` picks each cell's colour.
 */
export function drawCells(
  ctx: CanvasRenderingContext2D,
  rows: number,
  cols: number,
  x: number,
  y: number,
  w: number,
  h: number,
  colour: (i: number, j: number) => string,
): { cw: number; ch: number } {
  const cw = w / Math.max(1, cols);
  const ch = h / Math.max(1, rows);
  const gap = cw > 5 && ch > 5 ? 1 : 0;
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      ctx.fillStyle = colour(i, j);
      ctx.fillRect(x + j * cw, y + i * ch, Math.max(0.5, cw - gap), Math.max(0.5, ch - gap));
    }
  }
  return { cw, ch };
}

/** A row of numbers in a monospace box that wraps on a phone. */
export function NumberRow({ label, values, colour, className = '' }: { label: React.ReactNode; values: readonly number[]; colour: string; className?: string }) {
  return (
    <div className={`text-xs ${className}`}>
      <span className="text-slate-400">{label} </span>
      <span className="break-all font-mono" style={{ color: colour }}>
        ({values.map((v) => (v < 0 ? `−${-v}` : `${v}`)).join(', ')})
      </span>
    </div>
  );
}

/** A number with a real minus sign. */
export const signed = (v: number) => (v < 0 ? `−${-v}` : `${v}`);

/** Milliseconds as a short readable time. */
export function formatMs(ms: number | null): string {
  if (ms === null || !Number.isFinite(ms)) return '—';
  if (ms < 1) return '< 1 ms';
  if (ms < 1000) return `${Math.round(ms)} ms`;
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)} s`;
  const hours = ms / 3_600_000;
  if (hours < 1) return `${Math.round(ms / 60_000)} min`;
  if (hours < 48) return `${hours.toFixed(1)} hours`;
  const days = hours / 24;
  if (days < 730) return `${Math.round(days)} days`;
  return `${Math.round(days / 365.25).toLocaleString('en-GB')} years`;
}
