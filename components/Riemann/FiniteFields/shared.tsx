'use client';

import React from 'react';
import type { Poly } from '@/lib/rh/function-fields';
import { MathText } from '@/components/shared/MathText';
import { INK, label } from '../shared/canvas';

/**
 * A polynomial as text in the notation `label` and MathText turn into real
 * superscripts: [1, 2, 0, 1] in the variable T is "T^3 + 2T + 1".
 */
export function polyString(f: Poly, variable = 'T'): string {
  const terms: string[] = [];
  for (let i = f.length - 1; i >= 0; i--) {
    const c = f[i];
    if (c === 0) continue;
    const power = i === 0 ? '' : i === 1 ? variable : `${variable}^${i}`;
    terms.push(i === 0 ? String(c) : `${c === 1 ? '' : c}${power}`);
  }
  return terms.length ? terms.join(' + ') : '0';
}

/** A polynomial set with real superscripts. */
export function PolyText({ f, variable }: { f: Poly; variable?: string }) {
  return <MathText>{polyString(f, variable)}</MathText>;
}

/** The primes offered by a picker, as options. */
export function primeOptions(primes: readonly number[]): { value: number; label: string }[] {
  return primes.map((p) => ({ value: p, label: String(p) }));
}

/**
 * A histogram as filled bars between `from` and `to` on the x-axis of a
 * canvas region: `heights[i]` is the height of bar i as a fraction of the
 * region's height.
 */
export function drawBars(
  ctx: CanvasRenderingContext2D,
  region: { left: number; top: number; width: number; height: number },
  heights: ArrayLike<number>,
  colour: string,
  gap = 1,
) {
  const w = region.width / heights.length;
  ctx.fillStyle = colour;
  for (let i = 0; i < heights.length; i++) {
    const h = Math.max(0, Math.min(1, heights[i])) * region.height;
    if (h <= 0) continue;
    ctx.fillRect(region.left + i * w + gap / 2, region.top + region.height - h, Math.max(0.5, w - gap), h);
  }
}

/** A vertical marker across a canvas region, with a caption at its top. */
export function drawMarker(
  ctx: CanvasRenderingContext2D,
  x: number,
  top: number,
  bottom: number,
  colour: string,
  caption?: string,
  align: CanvasTextAlign = 'center',
) {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x, top);
  ctx.lineTo(x, bottom);
  ctx.stroke();
  ctx.restore();
  if (caption) label(ctx, caption, x + (align === 'left' ? 4 : align === 'right' ? -4 : 0), top + 8, colour, align);
}

/** A panel title on a canvas. */
export function panelTitle(ctx: CanvasRenderingContext2D, text: string, x: number, y: number) {
  label(ctx, text, x, y, INK.dim, 'left');
}

/** A complex number to a fixed number of decimals, with a true minus sign; a real one is written without its imaginary part. */
export function complexString(z: { re: number; im: number }, decimals = 6): string {
  const minus = (x: number) => (x < 0 && Number(Math.abs(x).toFixed(decimals)) !== 0 ? '−' : '');
  const re = `${minus(z.re)}${Math.abs(z.re).toFixed(decimals)}`;
  if (Math.abs(z.im) < 0.5 * 10 ** -decimals) return re;
  return `${re} ${z.im < 0 ? '−' : '+'} ${Math.abs(z.im).toFixed(decimals)}i`;
}

/** The numerator P(u) of a zeta function as text for MathText: "1 − 3u + 13u^2". */
export function numeratorString(P: readonly number[]): string {
  const size = (c: number) => (Number.isInteger(c) ? String(Math.abs(c)) : Math.abs(c).toFixed(1));
  let out = '1';
  for (let k = 1; k < P.length; k++) {
    if (P[k] === 0) continue;
    out += ` ${P[k] < 0 ? '−' : '+'} ${Math.abs(P[k]) === 1 ? '' : size(P[k])}u${k > 1 ? `^${k}` : ''}`;
  }
  return out;
}
