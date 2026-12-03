'use client';

import { type MutableRefObject, useRef } from 'react';
import { INK, drawAxes, drawCurve, type makePlot } from '../shared/canvas';
import { power } from '../Boltzmann/shared';

/** Small pieces shared by the three "Critical Points and Universality" demos. */

type Plot = ReturnType<typeof makePlot>;

/** A picture with one coloured cell per site, enlarged without blurring. Colours are little-endian RGBA words. */
export class PixelTile {
  private canvas: HTMLCanvasElement | null = null;
  private image: ImageData | null = null;
  private words = new Uint32Array(0);

  draw(target: CanvasRenderingContext2D, width: number, height: number, colour: (i: number) => number, x: number, y: number, w: number, h: number): void {
    this.canvas ??= document.createElement('canvas');
    const ctx = this.canvas.getContext('2d');
    if (!ctx) return;
    if (this.canvas.width !== width || this.canvas.height !== height || !this.image) {
      this.canvas.width = width;
      this.canvas.height = height;
      this.image = ctx.createImageData(width, height);
      this.words = new Uint32Array(this.image.data.buffer);
    }
    const { words } = this;
    for (let i = 0; i < words.length; i++) words[i] = colour(i);
    ctx.putImageData(this.image, 0, 0);
    target.save();
    target.imageSmoothingEnabled = false;
    target.drawImage(this.canvas, x, y, w, h);
    target.restore();
  }
}

/** A tile that lasts as long as the component. */
export function usePixels(): MutableRefObject<PixelTile> {
  const ref = useRef<PixelTile | null>(null);
  ref.current ??= new PixelTile();
  return ref as MutableRefObject<PixelTile>;
}

/** A colour as a little-endian RGBA word. */
export function word(r: number, g: number, b: number): number {
  return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
}

const CLUSTER_WORDS = Array.from({ length: 48 }, (_, k) => {
  // Hues a golden angle apart, kept away from the pale gold of a spanning cluster.
  const hue = (150 + ((k * 137.508) % 220)) / 60;
  const light = 0.42 + 0.14 * ((k * 0.618) % 1);
  const c = 0.55 * (1 - Math.abs(2 * light - 1));
  const x = c * (1 - Math.abs((hue % 2) - 1));
  const m = light - c / 2;
  const [r, g, b] = hue < 1 ? [c, x, 0] : hue < 2 ? [x, c, 0] : hue < 3 ? [0, c, x] : hue < 4 ? [0, x, c] : hue < 5 ? [x, 0, c] : [c, 0, x];
  return word(Math.round(255 * (r + m)), Math.round(255 * (g + m)), Math.round(255 * (b + m)));
});
export const SPANNING = '#fde68a';
const SPANNING_WORD = word(253, 230, 138);
export const CLOSED_WORD = word(16, 18, 40);

/** A cluster's colour: pale gold if it spans the square, otherwise one of many. */
export function clusterWord(label: number, spans: boolean): number {
  return label < 0 ? CLOSED_WORD : spans ? SPANNING_WORD : CLUSTER_WORDS[label % CLUSTER_WORDS.length];
}

/** The largest whole decades in a range of logarithms, for tick marks. */
export function decades(lo: number, hi: number): number[] {
  const out: number[] = [];
  for (let k = Math.ceil(lo - 1e-9); k <= hi + 1e-9; k++) out.push(k);
  return out;
}

/** Axes of a chart whose coordinates are base-ten logarithms. */
export function logAxes(ctx: CanvasRenderingContext2D, plot: Plot, xTicks: number[], yTicks: number[], xLabel: string, yLabel: string): void {
  drawAxes(ctx, plot, xTicks, yTicks, { xLabel, yLabel, fmtX: power, fmtY: power });
}

/** A straight line on a log–log chart: the slope, and the logarithm of the value at the origin of x. */
export function drawPower(ctx: CanvasRenderingContext2D, plot: Plot, intercept: number, slope: number, x0: number, x1: number, colour: string = INK.exact, width = 2, dash: number[] = [6, 4]): void {
  drawCurve(
    ctx,
    plot,
    [
      [x0, intercept + slope * x0],
      [x1, intercept + slope * x1],
    ],
    colour,
    width,
    dash,
  );
}
