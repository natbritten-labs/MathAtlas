'use client';

import { polyToString } from '@/lib/langlands/polymod';
import { INK, makePlot, type Plot } from '../shared/canvas';

/** Display helpers shared by the three Rosetta Stone demos. */

/**
 * One colour per column of the stone, the same in all three demos: whole
 * numbers amber, polynomials and curves over finite fields violet, Riemann
 * surfaces sky.
 */
export const COLUMN = {
  number: INK.galois,
  numberSoft: INK.galoisSoft,
  curve: INK.accent,
  curveSoft: INK.accentSoft,
  surface: INK.automorphic,
  surfaceSoft: INK.automorphicSoft,
};

export const IDLE_CELL = 'rgba(148, 163, 184, 0.16)';

/** 1228 → "1,228", with a real minus sign. */
export function formatCount(v: number): string {
  const text = Math.abs(v).toLocaleString('en-US', { maximumFractionDigits: 0 });
  return v < 0 ? `−${text}` : text;
}

/** A decimal with a real minus sign and a fixed number of places; −0 prints as 0. */
export function formatFixed(v: number, digits: number): string {
  const text = Math.abs(v).toFixed(digits);
  return v < 0 && Number(text) !== 0 ? `−${text}` : text;
}

/** A BigInt with thousands separators and a real minus sign. */
export function formatBig(v: bigint): string {
  const negative = v < BigInt(0);
  const digits = (negative ? -v : v).toString();
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return negative ? `−${grouped}` : grouped;
}

/** Axis ticks: 1500 → "1.5k", 2000000 → "2M". */
export function compact(v: number): string {
  if (Math.abs(v) >= 1e6) return `${+(v / 1e6).toFixed(1)}M`;
  if (Math.abs(v) >= 1e3) return `${+(v / 1e3).toFixed(1)}k`;
  return formatFixed(v, Number.isInteger(v) ? 0 : 1);
}

/** A polynomial in t, such as "t³ + 2t + 1". */
export function tPoly(f: readonly number[]): string {
  return polyToString(f, 't');
}

const SUPERSCRIPT_DIGITS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** 2 and 5 → "2⁵"; an exponent of 1 is dropped. */
export function power(base: number | string, exponent: number): string {
  if (exponent === 1) return String(base);
  return `${base}${String(exponent)
    .split('')
    .map((d) => SUPERSCRIPT_DIGITS[Number(d)])
    .join('')}`;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A chart inside one rectangle of a larger canvas, leaving room for a title and tick labels. */
export function subPlot(
  width: number,
  height: number,
  rect: Rect,
  xRange: [number, number],
  yRange: [number, number],
): Plot {
  return makePlot(width, height, xRange, yRange, {
    left: rect.x + 44,
    right: width - rect.x - rect.w + 12,
    top: rect.y + 28,
    bottom: height - rect.y - rect.h + 24,
  });
}

/** Split a canvas into a grid of panels: side by side when wide, stacked when narrow. */
export function panels(width: number, height: number, count: number, columnsWhenWide: number): Rect[] {
  const columns = width < 520 ? 1 : columnsWhenWide;
  const rows = Math.ceil(count / columns);
  const out: Rect[] = [];
  for (let i = 0; i < count; i++) {
    out.push({
      x: ((i % columns) * width) / columns,
      y: (Math.floor(i / columns) * height) / rows,
      w: width / columns,
      h: height / rows,
    });
  }
  return out;
}

/** Evenly spaced round tick values covering [lo, hi]. */
export function ticks(lo: number, hi: number, target = 4): number[] {
  const span = hi - lo;
  if (!(span > 0)) return [lo];
  const raw = span / target;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + 1e-9 * span; v += step) out.push(+v.toPrecision(12));
  return out;
}
