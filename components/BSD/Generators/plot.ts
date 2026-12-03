'use client';

/**
 * Shared pieces for the three "A Few Points Make All of Them" demos: the curves the lesson uses,
 * a window onto each real curve (x and y at different scales, since points climb steeply), and
 * drawing helpers on top of makePlot.
 */
import { realLocus, rpoint, toFloat, type Curve, type RPoint } from '@/lib/bsd/curve';
import { getEntry } from '@/lib/bsd/catalogue';
import { CONGRUENT_5 } from '@/lib/bsd/point-search';
import { digitCount, formatQ } from '@/lib/bsd/rational';
import { INK, disc, drawAxes, drawCurve, makePlot } from '../shared/canvas';

type Plot = ReturnType<typeof makePlot>;

export interface Window {
  x: [number, number];
  y: [number, number];
  xTicks: number[];
  yTicks: number[];
}

export interface LessonCurve {
  id: string;
  /** Short label for a chooser. */
  label: string;
  curve: Curve;
  equation: string;
  conductor: number | null;
  rank: number;
  generators: RPoint[];
  window: Window;
}

const range = (a: number, b: number, step: number) => {
  const out: number[] = [];
  for (let t = Math.ceil(a / step) * step; t <= b + 1e-9; t += step) out.push(Math.round(t * 1e6) / 1e6);
  return out;
};

const win = (x: [number, number], y: [number, number], xs: number, ys: number): Window => ({
  x,
  y,
  xTicks: range(x[0], x[1], xs),
  yTicks: range(y[0], y[1], ys),
});

function fromCatalogue(label: string, window: Window): LessonCurve {
  const e = getEntry(label);
  return { id: label, label: e.label, curve: e.curve, equation: e.equation, conductor: e.conductor, rank: e.rank, generators: e.generators, window };
}

export const CURVES: Record<string, LessonCurve> = {
  '11a1': fromCatalogue('11a1', win([-3, 19], [-70, 70], 4, 20)),
  '37a1': fromCatalogue('37a1', win([-2, 7], [-16, 16], 1, 4)),
  '389a1': fromCatalogue('389a1', win([-3, 7], [-20, 20], 1, 5)),
  '5077a1': fromCatalogue('5077a1', win([-4, 15], [-60, 60], 2, 20)),
  '234446a1': fromCatalogue('234446a1', win([-11, 13], [-45, 45], 2, 15)),
  congruent5: {
    id: 'congruent5',
    label: 'y² = x³ − 25x',
    curve: CONGRUENT_5,
    equation: 'y² = x³ − 25x',
    conductor: 800,
    rank: 1,
    generators: [rpoint(-4, 6)],
    window: win([-6, 14], [-45, 45], 2, 15),
  },
};

/** A plot of the real curve in its window, with axes; returns the plot for placing points. */
export function drawCurveWindow(ctx: CanvasRenderingContext2D, width: number, height: number, E: Curve, w: Window, compact = false): Plot {
  const plot = makePlot(width, height, w.x, w.y, compact ? { left: 36, right: 10, top: 10, bottom: 24 } : { left: 42, right: 12, top: 12, bottom: 30 });
  drawAxes(ctx, plot, w.xTicks, w.yTicks);
  // The axes through the origin, a little brighter than the grid.
  ctx.save();
  ctx.strokeStyle = INK.axis;
  ctx.lineWidth = 1;
  if (w.y[0] < 0 && w.y[1] > 0) {
    ctx.beginPath();
    ctx.moveTo(plot.left, plot.y(0));
    ctx.lineTo(plot.left + plot.width, plot.y(0));
    ctx.stroke();
  }
  if (w.x[0] < 0 && w.x[1] > 0) {
    ctx.beginPath();
    ctx.moveTo(plot.x(0), plot.top);
    ctx.lineTo(plot.x(0), plot.top + plot.height);
    ctx.stroke();
  }
  ctx.restore();
  for (const piece of realLocus(E, w.x[1] + 1, 600)) {
    drawCurve(ctx, plot, piece.map((p) => [p.x, p.y] as [number, number]), INK.curve, 2.2);
  }
  return plot;
}

/** Whether a point lies inside the window (O never does). */
export function inWindow(P: RPoint, w: Window): boolean {
  const f = toFloat(P);
  return f !== null && f.x >= w.x[0] && f.x <= w.x[1] && f.y >= w.y[0] && f.y <= w.y[1];
}

/** A dot for a rational point; with `ring`, a white ring marks it as selected. */
export function dot(ctx: CanvasRenderingContext2D, plot: Plot, P: RPoint, colour: string, r = 4, ring = false): void {
  const f = toFloat(P);
  if (f === null) return;
  const x = plot.x(f.x);
  const y = plot.y(f.y);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  if (x < plot.left - 1 || x > plot.left + plot.width + 1 || y < plot.top - 1 || y > plot.top + plot.height + 1) return;
  if (ring) {
    ctx.save();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, r + 4, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.restore();
  }
  disc(ctx, x, y, r, colour);
}

/** Digits needed to write x(P) as a fraction (numerator and denominator together); 0 for O. */
export function digitsOf(P: RPoint): number {
  if (P === null) return 0;
  return digitCount(P.x.num) + digitCount(P.x.den);
}

/** A point as "(x, y)" with long numbers shortened, or "O" for the point at infinity. */
export function formatPoint(P: RPoint, maxDigits = 24): string {
  if (P === null) return 'O';
  return `(${formatQ(P.x, maxDigits)}, ${formatQ(P.y, maxDigits)})`;
}

/** A number for a readout: fixed decimals, minus sign as −, and "—" for anything not finite. */
export function num(x: number, digits = 4): string {
  if (!Number.isFinite(x)) return '—';
  const s = Math.abs(x) < 1e-3 && x !== 0 ? x.toExponential(2) : x.toFixed(digits);
  return s.replace(/^-/, '−').replace(/e([+-])(\d+)/, (_m, sgn: string, d: string) => ` × 10${sup(sgn === '-' ? '−' + d : d)}`);
}

const SUP: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '−': '⁻' };
function sup(s: string): string {
  return s
    .split('')
    .map((c) => SUP[c] ?? c)
    .join('');
}

/** A coefficient vector as "(3, −1)". */
export function vec(n: readonly number[]): string {
  return `(${n.map((c) => String(c).replace('-', '−')).join(', ')})`;
}
