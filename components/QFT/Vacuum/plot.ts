'use client';

import type { Plot } from '@/components/Complexity/shared/canvas';
import { INK, disc } from '../shared/canvas';

/** A data point with a one-standard-error bar, clipped to the plot area. */
export function errorPoint(
  ctx: CanvasRenderingContext2D,
  plot: Plot,
  x: number,
  y: number,
  yLow: number,
  yHigh: number,
  colour: string = INK.sampled,
  radius = 2.5,
) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  const px = plot.x(x);
  const py = plot.y(y);
  const top = plot.top;
  const bottom = plot.top + plot.height;
  if (px < plot.left - 1 || px > plot.left + plot.width + 1 || py < top - 1 || py > bottom + 1) return;
  if (Number.isFinite(yLow) && Number.isFinite(yHigh)) {
    const a = Math.max(top, Math.min(bottom, plot.y(yHigh)));
    const b = Math.max(top, Math.min(bottom, plot.y(yLow)));
    ctx.save();
    ctx.strokeStyle = colour;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px, a);
    ctx.lineTo(px, b);
    ctx.moveTo(px - 2.5, a);
    ctx.lineTo(px + 2.5, a);
    ctx.moveTo(px - 2.5, b);
    ctx.lineTo(px + 2.5, b);
    ctx.stroke();
    ctx.restore();
  }
  disc(ctx, px, py, radius, colour);
}

/** A vertical marker line across the plot at x. */
export function verticalMarker(
  ctx: CanvasRenderingContext2D,
  plot: Plot,
  x: number,
  colour: string,
  dash: number[] = [4, 4],
) {
  const px = plot.x(x);
  if (px < plot.left || px > plot.left + plot.width) return;
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.25;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(px, plot.top);
  ctx.lineTo(px, plot.top + plot.height);
  ctx.stroke();
  ctx.restore();
}

const POSITIVE = [251, 191, 36];
const NEGATIVE = [56, 189, 248];
const GROUND = [10, 10, 26];

/**
 * Paint an n × n field as a heat map into the square at (x, y) of the given
 * side. The colours are those of `fieldColour`: amber positive, sky negative,
 * fading to the background at zero; `scale` is drawn at full strength.
 */
export function paintField(
  ctx: CanvasRenderingContext2D,
  phi: Float64Array,
  n: number,
  x: number,
  y: number,
  side: number,
  scale: number,
) {
  const tile = document.createElement('canvas');
  tile.width = n;
  tile.height = n;
  const tctx = tile.getContext('2d');
  if (!tctx) return;
  const image = tctx.createImageData(n, n);
  for (let i = 0; i < n * n; i++) {
    const t = Math.max(-1, Math.min(1, phi[i] / scale));
    const a = Math.abs(t);
    const c = t >= 0 ? POSITIVE : NEGATIVE;
    image.data[4 * i] = GROUND[0] + (c[0] - GROUND[0]) * a;
    image.data[4 * i + 1] = GROUND[1] + (c[1] - GROUND[1]) * a;
    image.data[4 * i + 2] = GROUND[2] + (c[2] - GROUND[2]) * a;
    image.data[4 * i + 3] = 255;
  }
  tctx.putImageData(image, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(tile, x, y, side, side);
  ctx.restore();
}

/** A number to a few significant figures, with a true minus sign. */
export function sig(value: number, digits = 3): string {
  if (!Number.isFinite(value)) return '—';
  if (value === 0) return '0';
  const magnitude = Math.abs(value);
  const text =
    magnitude >= 1e5 || magnitude < 1e-3
      ? scientific(magnitude, digits)
      : String(Number(magnitude.toPrecision(digits)));
  return (value < 0 ? '−' : '') + text;
}

const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

function scientific(magnitude: number, digits: number): string {
  let exponent = Math.floor(Math.log10(magnitude));
  let mantissa = magnitude / 10 ** exponent;
  if (Number(mantissa.toPrecision(digits)) >= 10) {
    mantissa /= 10;
    exponent++;
  }
  const power = [...String(Math.abs(exponent))].map((d) => SUPERSCRIPTS[Number(d)]).join('');
  return `${mantissa.toPrecision(digits)} × 10${exponent < 0 ? '⁻' : ''}${power}`;
}

/** A fixed number of decimals with a true minus sign. */
export function fixed(value: number, decimals = 3): string {
  if (!Number.isFinite(value)) return '—';
  const text = Math.abs(value).toFixed(decimals);
  return (value < 0 && Number(text) !== 0 ? '−' : '') + text;
}

/** value ± error, both to the same number of decimals. */
export function plusMinus(value: number, error: number, decimals = 3): string {
  if (!Number.isFinite(value)) return '—';
  if (!Number.isFinite(error)) return fixed(value, decimals);
  return `${fixed(value, decimals)} ± ${Math.abs(error).toFixed(decimals)}`;
}

/** How many standard errors a measurement sits from the exact value. */
export function pull(value: number, error: number, exact: number): string {
  if (!Number.isFinite(value) || !(error > 0)) return '—';
  return `${(Math.abs(value - exact) / error).toFixed(1)} σ`;
}

/** Round tick values covering [lo, hi], about `target` of them. */
export function niceTicks(lo: number, hi: number, target = 4): number[] {
  const span = hi - lo;
  if (!(span > 0)) return [lo];
  const raw = span / target;
  const power = 10 ** Math.floor(Math.log10(raw));
  const f = raw / power;
  const step = (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * power;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + 1e-9 * span; v += step) out.push(Number(v.toPrecision(12)));
  return out;
}
