'use client';

import type { Complex } from '@/lib/rh/complex';
import { makePlot } from '../shared/canvas';

/** A rectangle of the canvas, in CSS pixels. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Two panes for one canvas: side by side when the canvas is wide, one above
 * the other when it is narrow (a phone).
 */
export function panes(width: number, height: number): [Rect, Rect] {
  if (width > 1.5 * height) {
    const w = width / 2;
    return [
      { x: 0, y: 0, w, h: height },
      { x: w, y: 0, w, h: height },
    ];
  }
  const h = height / 2;
  return [
    { x: 0, y: 0, w: width, h },
    { x: 0, y: h, w: width, h },
  ];
}

/** A chart area inside one pane of a canvas, leaving room for a heading above and axis labels below. */
export function panePlot(
  width: number,
  height: number,
  rect: Rect,
  xRange: [number, number],
  yRange: [number, number],
  left = 44,
) {
  return makePlot(width, height, xRange, yRange, {
    left: rect.x + left,
    right: width - (rect.x + rect.w) + 12,
    top: rect.y + 30,
    bottom: height - (rect.y + rect.h) + 38,
  });
}

const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

function powerOfTen(exponent: number): string {
  const digits = [...String(Math.abs(exponent))].map((d) => SUPERSCRIPTS[Number(d)]).join('');
  return `10${exponent < 0 ? '⁻' : ''}${digits}`;
}

/**
 * A complex number whose size may be far from 1, as "(a + bi) × 10ⁿ" with one
 * shared exponent, so that two values can be compared digit by digit.
 */
export function scientificComplex(z: Complex | null, decimals = 9): string {
  if (!z || !Number.isFinite(z.re) || !Number.isFinite(z.im)) return '—';
  const size = Math.max(Math.abs(z.re), Math.abs(z.im));
  if (size === 0) return '0';
  const exponent = Math.floor(Math.log10(size));
  const scale = 10 ** -exponent;
  const re = (Math.abs(z.re) * scale).toFixed(decimals);
  const im = (Math.abs(z.im) * scale).toFixed(decimals);
  const body = `${z.re < 0 && Number(re) !== 0 ? '−' : ''}${re} ${z.im < 0 && Number(im) !== 0 ? '−' : '+'} ${im}i`;
  return exponent === 0 ? body : `(${body}) × ${powerOfTen(exponent)}`;
}

/** A real number to many significant figures, with a true minus sign. */
export function manyDigits(value: number, digits = 15): string {
  if (!Number.isFinite(value)) return '—';
  return value.toPrecision(digits).replace('-', '−');
}

/** Clamp v to [lo, hi]. */
export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
