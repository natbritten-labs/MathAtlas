'use client';

import { type MutableRefObject, useRef } from 'react';
import { ISING_TC } from '@/lib/thermo/ising';
import { INK, SERIES, label, type makePlot } from '../shared/canvas';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { line } from '../Gas/shared';
import { SMALL } from '../SecondLaw/shared';

/** Small pieces shared by the three "Ising Model" demos. */

type Plot = ReturnType<typeof makePlot>;

/** Spins up and down, in every picture of this lesson. */
export const UP = '#fb7185';
export const DOWN = '#1f4e86';
/** The same as little-endian RGBA words. */
const UP_WORD = 0xff8571fb;
const DOWN_WORD = 0xff864e1f;

/** Colours for lattices of different sides. */
export const SIZE_COLOUR: Record<number, string> = {
  4: SERIES[4],
  6: SERIES[6],
  8: SERIES[0],
  16: INK.entropy,
  32: INK.work,
  64: INK.hot,
};

/** A measured value and its error, to the two figures of the error that mean something. */
export function plusMinus(value: number, error: number): string {
  if (!Number.isFinite(value)) return '—';
  if (!(error > 0)) return sig(value, 4);
  const decimals = Math.max(0, Math.min(6, 1 - Math.floor(Math.log10(error))));
  if (error >= 100) return `${fixed(Math.round(value), 0)} ± ${fixed(Math.round(error), 0)}`;
  return `${fixed(value, decimals)} ± ${fixed(error, decimals)}`;
}

/** The sentence about units that every panel repeats. */
export const UNITS = 'J is the energy saved by a bond between two like neighbours and k = 1, so energies are in units of J and temperatures in units of J/k.';

/** A picture with one pixel per spin, kept between frames and enlarged without blurring. */
export class SpinTile {
  private canvas: HTMLCanvasElement | null = null;
  private image: ImageData | null = null;
  private words = new Uint32Array(0);

  private prepare(width: number, height: number): CanvasRenderingContext2D | null {
    this.canvas ??= document.createElement('canvas');
    const { canvas } = this;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    if (canvas.width !== width || canvas.height !== height || !this.image) {
      canvas.width = width;
      canvas.height = height;
      this.image = ctx.createImageData(width, height);
      this.words = new Uint32Array(this.image.data.buffer);
    }
    return ctx;
  }

  /** Draw `width` × `height` spins into a box. `turnOdd` shows every other site of a square lattice turned over. */
  draw(target: CanvasRenderingContext2D, s: Int8Array, width: number, height: number, x: number, y: number, w: number, h: number, turnOdd = false): void {
    const ctx = this.prepare(width, height);
    if (!ctx || !this.image || !this.canvas) return;
    const { words } = this;
    for (let i = 0; i < words.length; i++) {
      const odd = turnOdd && (((i % width) + Math.floor(i / width)) & 1) === 1;
      words[i] = s[i] > 0 !== odd ? UP_WORD : DOWN_WORD;
    }
    ctx.putImageData(this.image, 0, 0);
    target.save();
    target.imageSmoothingEnabled = false;
    target.drawImage(this.canvas, x, y, w, h);
    target.restore();
  }
}

/** A tile that lasts as long as the component. */
export function useTile(): MutableRefObject<SpinTile> {
  const ref = useRef<SpinTile | null>(null);
  ref.current ??= new SpinTile();
  return ref as MutableRefObject<SpinTile>;
}

/** The largest square in a canvas, centred. */
export function squareIn(w: number, h: number, pad = 8): { x: number; y: number; side: number } {
  const side = Math.max(1, Math.min(w, h) - 2 * pad);
  return { x: (w - side) / 2, y: (h - side) / 2, side };
}

/** A dashed vertical line at a temperature, with its name. */
export function temperatureMark(ctx: CanvasRenderingContext2D, plot: Plot, T: number, text: string, colour: string = INK.exact): void {
  const px = plot.x(T);
  if (px < plot.left || px > plot.left + plot.width) return;
  line(ctx, px, plot.top, px, plot.top + plot.height, colour, 1.25, [3, 4]);
  if (text) label(ctx, text, px + 4, plot.top + 9, colour, 'left', SMALL);
}

/** The critical temperature marked on a chart of temperature. */
export function markTc(ctx: CanvasRenderingContext2D, plot: Plot): void {
  temperatureMark(ctx, plot, ISING_TC, 'T_c');
}

/** Temperatures from `lo` to `hi`, `n` of them, closer together near T_c. */
export function temperatureGrid(lo: number, hi: number, n: number): number[] {
  // Equal steps of u, with T − T_c = u + u³/w², so that the steps widen away from T_c.
  const w = 0.5;
  const cube = (u: number) => u + u ** 3 / (w * w);
  const root = (x: number) => {
    let a = -Math.abs(x) - 1;
    let b = Math.abs(x) + 1;
    for (let k = 0; k < 60; k++) {
      const m = (a + b) / 2;
      if (cube(m) < x) a = m;
      else b = m;
    }
    return (a + b) / 2;
  };
  const u0 = root(lo - ISING_TC);
  const u1 = root(hi - ISING_TC);
  return Array.from({ length: n }, (_, i) => ISING_TC + cube(u0 + ((u1 - u0) * i) / (n - 1)));
}
