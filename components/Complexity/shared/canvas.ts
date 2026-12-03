'use client';

import { useEffect, useRef } from 'react';
import { fillMathText, strokeMathText } from '@/lib/math-text';

/**
 * Canvas helpers for the Computational Complexity demos.
 *
 * Colour code, used consistently across the module:
 *  - true / satisfied:   INK.yes (emerald)
 *  - false / violated:   INK.no (rose)
 *  - unassigned / idle:  INK.muted
 *  - the module accent:  INK.accent (fuchsia) — the current search position, highlights
 *  - brute force 2ⁿ:     INK.brute (slate-200)
 *  - polynomial / fast:  INK.cool (sky)
 *  - best known / PPSZ:  INK.warm (amber)
 *  - the 2026 claim:     INK.claim (violet)
 */
export const INK = {
  background: '#0a0a1a',
  panel: 'rgba(30, 27, 75, 0.35)',
  grid: 'rgba(148, 163, 184, 0.14)',
  axis: 'rgba(148, 163, 184, 0.5)',
  muted: 'rgba(148, 163, 184, 0.55)',
  text: 'rgba(226, 232, 240, 0.9)',
  dim: 'rgba(226, 232, 240, 0.55)',
  accent: '#e879f9',
  accentSoft: 'rgba(232, 121, 249, 0.3)',
  yes: '#34d399',
  yesSoft: 'rgba(52, 211, 153, 0.25)',
  no: '#fb7185',
  noSoft: 'rgba(251, 113, 133, 0.25)',
  cool: '#38bdf8',
  warm: '#fbbf24',
  claim: '#a78bfa',
  brute: '#e2e8f0',
};

export const FONT = '12px ui-sans-serif, system-ui, sans-serif';
export const MONO = '12px ui-monospace, SFMono-Regular, Menlo, monospace';

/** Size a canvas to its CSS box at the device pixel ratio; returns a context in CSS pixels. */
export function prepareCanvas(
  canvas: HTMLCanvasElement
): { ctx: CanvasRenderingContext2D; width: number; height: number } | null {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!width || !height) return null;
  if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, width, height };
}

/**
 * Redraw a canvas whenever `deps` change or its box resizes. `draw` receives a
 * context in CSS pixels with the background already filled.
 */
export function useCanvas(
  draw: (ctx: CanvasRenderingContext2D, width: number, height: number) => void,
  deps: unknown[]
) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef(draw);
  drawRef.current = draw;
  useEffect(() => {
    const render = () => {
      const prepared = ref.current && prepareCanvas(ref.current);
      if (!prepared) return;
      const { ctx, width, height } = prepared;
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      drawRef.current(ctx, width, height);
    };
    render();
    const ro = new ResizeObserver(render);
    if (ref.current) ro.observe(ref.current);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ref;
}

/**
 * Run `frame(dt)` on every animation frame while `running` (dt in seconds,
 * capped so a background tab does not jump). The latest callback is always used.
 */
export function useAnimationLoop(frame: (dt: number) => void, running: boolean) {
  const frameRef = useRef(frame);
  frameRef.current = frame;
  useEffect(() => {
    if (!running) return;
    let id = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      frameRef.current(dt);
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [running]);
}

/** Pointer position on a canvas, in CSS pixels. */
export function pointerPos(e: { clientX: number; clientY: number; currentTarget: Element }): [number, number] {
  const r = e.currentTarget.getBoundingClientRect();
  return [e.clientX - r.left, e.clientY - r.top];
}

export interface Plot {
  left: number;
  top: number;
  width: number;
  height: number;
  x: (v: number) => number;
  y: (v: number) => number;
  /** Inverse of x, for pointer interaction. */
  xInv: (px: number) => number;
}

/**
 * A rectangular chart area inside the canvas with linear scales. Pass log
 * values yourself for log axes (e.g. plot log₂ of a running time).
 */
export function makePlot(
  width: number,
  height: number,
  xRange: [number, number],
  yRange: [number, number],
  margin = { left: 52, right: 16, top: 16, bottom: 36 }
): Plot {
  const left = margin.left;
  const top = margin.top;
  const w = Math.max(1, width - margin.left - margin.right);
  const h = Math.max(1, height - margin.top - margin.bottom);
  const [x0, x1] = xRange;
  const [y0, y1] = yRange;
  return {
    left,
    top,
    width: w,
    height: h,
    x: (v) => left + ((v - x0) / (x1 - x0)) * w,
    y: (v) => top + h - ((v - y0) / (y1 - y0)) * h,
    xInv: (px) => x0 + ((px - left) / w) * (x1 - x0),
  };
}

/** Axes with ticks and labels. `fmt` formats tick values. */
export function drawAxes(
  ctx: CanvasRenderingContext2D,
  plot: Plot,
  xTicks: number[],
  yTicks: number[],
  {
    xLabel,
    yLabel,
    fmtX = (v: number) => String(v),
    fmtY = (v: number) => String(v),
  }: { xLabel?: string; yLabel?: string; fmtX?: (v: number) => string; fmtY?: (v: number) => string } = {}
) {
  ctx.save();
  ctx.strokeStyle = INK.grid;
  ctx.lineWidth = 1;
  ctx.font = FONT;
  ctx.fillStyle = INK.dim;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (const t of xTicks) {
    const px = plot.x(t);
    ctx.beginPath();
    ctx.moveTo(px, plot.top);
    ctx.lineTo(px, plot.top + plot.height);
    ctx.stroke();
    fillMathText(ctx, fmtX(t), px, plot.top + plot.height + 6);
  }
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (const t of yTicks) {
    const py = plot.y(t);
    ctx.beginPath();
    ctx.moveTo(plot.left, py);
    ctx.lineTo(plot.left + plot.width, py);
    ctx.stroke();
    fillMathText(ctx, fmtY(t), plot.left - 6, py);
  }
  ctx.strokeStyle = INK.axis;
  ctx.strokeRect(plot.left, plot.top, plot.width, plot.height);
  ctx.fillStyle = INK.text;
  if (xLabel) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    fillMathText(ctx, xLabel, plot.left + plot.width / 2, plot.top + plot.height + 34);
  }
  if (yLabel) {
    ctx.translate(14, plot.top + plot.height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    fillMathText(ctx, yLabel, 0, 0);
  }
  ctx.restore();
}

/** Stroke a curve through plot coordinates; skips non-finite points. */
export function drawCurve(
  ctx: CanvasRenderingContext2D,
  plot: Plot,
  pts: [number, number][],
  color: string,
  width = 2,
  dash: number[] = []
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(plot.left, plot.top, plot.width, plot.height);
  ctx.clip();
  // A fresh path, or the clipping rectangle would be stroked in the curve's colour.
  ctx.beginPath();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.lineJoin = 'round';
  let pen = false;
  for (const [x, y] of pts) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      pen = false;
      continue;
    }
    const px = plot.x(x);
    const py = plot.y(y);
    if (pen) ctx.lineTo(px, py);
    else ctx.moveTo(px, py);
    pen = true;
  }
  ctx.stroke();
  ctx.restore();
}

/** A filled circle in pixel coordinates. */
export function disc(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
}

/** Text with a dark halo so it stays readable over lines. */
export function label(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string = INK.text,
  align: CanvasTextAlign = 'left',
  font = FONT
) {
  ctx.save();
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK.background;
  strokeMathText(ctx, text, x, y);
  ctx.fillStyle = color;
  fillMathText(ctx, text, x, y);
  ctx.restore();
}

/** Format a power of two compactly: 2^20 → "1,048,576", 2^80 → "1.2 × 10²⁴". */
export function formatPow2(exp: number): string {
  if (exp < 40) return Math.round(2 ** exp).toLocaleString('en-US');
  const log10 = exp * Math.LOG10E * Math.LN2;
  const e = Math.floor(log10);
  const m = 10 ** (log10 - e);
  return `${m.toFixed(1)} × 10${superscript(e)}`;
}

const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

export function superscript(i: number): string {
  return String(i)
    .split('')
    .map((d) => (d === '-' ? '⁻' : SUPERSCRIPT[Number(d)]))
    .join('');
}
