'use client';

import { INK, disc, label, type makePlot } from '../shared/canvas';
import { line } from '../Gas/shared';

/** Small pieces shared by the three "Random Motion" demos. */

type Plot = ReturnType<typeof makePlot>;

/** The grain, in every picture of this lesson. */
export const GRAIN = INK.work;

/** Axis text for a power of ten. */
export function powerTick(exponent: number): string {
  return exponent === 0 ? '1' : exponent === 1 ? '10' : `10^{${exponent < 0 ? '−' : ''}${Math.abs(exponent)}}`;
}

/** The whole numbers between two exponents, thinned to at most `most`. */
export function powerTicks(lo: number, hi: number, most = 7): number[] {
  const out: number[] = [];
  const stride = Math.max(1, Math.ceil((hi - lo) / most));
  for (let e = Math.ceil(lo - 1e-9); e <= hi + 1e-9; e++) if (e % stride === 0) out.push(e);
  return out;
}

/** A measured value with its error on a chart whose vertical axis is a base-ten logarithm. */
export function logDot(ctx: CanvasRenderingContext2D, plot: Plot, x: number, value: number, error: number, colour: string = INK.measured): void {
  if (!(value > 0)) return;
  const inside = (v: number) => Math.max(plot.top, Math.min(plot.top + plot.height, plot.y(v)));
  if (error > 0) {
    const low = Math.log10(Math.max(value - error, value * 1e-3));
    line(ctx, plot.x(x), inside(Math.log10(value + error)), plot.x(x), inside(low), colour, 1.25);
  }
  disc(ctx, plot.x(x), inside(Math.log10(value)), 3.5, colour);
}

const UNITS: [number, string][] = [
  [365.25 * 86400, 'years'],
  [86400, 'days'],
  [3600, 'hours'],
  [60, 'min'],
  [1, 's'],
  [1e-3, 'ms'],
  [1e-6, 'µs'],
  [1e-9, 'ns'],
];

/** A duration in the unit a person would use. */
export function durationText(seconds: number): string {
  if (!Number.isFinite(seconds)) return '—';
  if (seconds < 1e-9) return `${Number((seconds * 1e12).toPrecision(2))} ps`;
  const [size, name] = UNITS.find(([u]) => seconds >= u * 0.9995) ?? UNITS[UNITS.length - 1];
  const v = seconds / size;
  if (v >= 1e6) return `${Number((v / 1e6).toPrecision(2)).toLocaleString('en-US')} million ${name}`;
  return `${Number(v.toPrecision(v >= 1000 ? 3 : 2)).toLocaleString('en-US')} ${name}`;
}

/** A length in nm, µm, mm, cm or m. */
export function lengthText(metres: number): string {
  const [size, name] = ([[1, 'm'], [1e-2, 'cm'], [1e-3, 'mm'], [1e-6, 'µm'], [1e-9, 'nm']] as [number, string][]).find(([u]) => metres >= u * 0.9995) ?? [1e-9, 'nm'];
  return `${Number((metres / size).toPrecision(2))} ${name}`;
}

/** A bar of known length, for a picture. */
export function scaleBar(ctx: CanvasRenderingContext2D, x: number, y: number, pixels: number, text: string): void {
  line(ctx, x, y, x + pixels, y, INK.text, 2);
  line(ctx, x, y - 4, x, y + 4, INK.text, 2);
  line(ctx, x + pixels, y - 4, x + pixels, y + 4, INK.text, 2);
  label(ctx, text, x + pixels / 2, y - 11, INK.text, 'center');
}
