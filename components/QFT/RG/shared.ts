'use client';

import { useEffect, useState } from 'react';

const UP = [251, 191, 36];
const DOWN = [56, 189, 248];

/**
 * Paint the top-left `window` × `window` corner of an n × n lattice of spins
 * ±1 into the square at (x, y) of the given side: amber up, sky blue down.
 */
export function paintSpins(
  ctx: CanvasRenderingContext2D,
  spins: Int8Array,
  n: number,
  window: number,
  x: number,
  y: number,
  side: number,
) {
  const tile = document.createElement('canvas');
  tile.width = window;
  tile.height = window;
  const tctx = tile.getContext('2d');
  if (!tctx) return;
  const image = tctx.createImageData(window, window);
  for (let row = 0; row < window; row++) {
    for (let col = 0; col < window; col++) {
      const c = spins[row * n + col] > 0 ? UP : DOWN;
      const o = 4 * (row * window + col);
      image.data[o] = c[0];
      image.data[o + 1] = c[1];
      image.data[o + 2] = c[2];
      image.data[o + 3] = 255;
    }
  }
  tctx.putImageData(image, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(tile, x, y, side, side);
  ctx.restore();
}

/** A value that follows `value` only once it has stopped changing for `ms`. */
export function useSettled<T>(value: T, ms = 180): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const id = window.setTimeout(() => setSettled(value), ms);
    return () => window.clearTimeout(id);
  }, [value, ms]);
  return settled;
}

const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** 10 to an integer power as text: 10¹⁶, 10⁻³. */
export function powerOfTen(exponent: number): string {
  if (exponent === 0) return '1';
  if (exponent === 1) return '10';
  const digits = [...String(Math.abs(exponent))].map((d) => SUPERSCRIPTS[Number(d)]).join('');
  return `10${exponent < 0 ? '⁻' : ''}${digits}`;
}

/** A positive number given by its base-ten logarithm, as m × 10ᵉ with `digits` significant figures. */
export function scientificFromLog10(log10: number, digits = 2): string {
  if (!Number.isFinite(log10)) return '—';
  let exponent = Math.floor(log10);
  let mantissa = 10 ** (log10 - exponent);
  if (Number(mantissa.toPrecision(digits)) >= 10) {
    mantissa /= 10;
    exponent++;
  }
  return `${mantissa.toPrecision(digits)} × ${powerOfTen(exponent)}`;
}
