'use client';

import { useEffect, useRef } from 'react';
import { niceStep, sampleCurve, type Fn1 } from '@/lib/calculus/numeric';
import { formatNumber } from '@/lib/calculus/expr';
import { fillMathText, strokeMathText } from '@/lib/math-text';

/**
 * 2D plotting for the calculus modules. One semantic palette is shared by
 * all three modules so that a reader can rely on it: f is always sky blue,
 * f′ always pink, f″ always amber, accumulated area always indigo.
 */
export const INK = {
  background: '#0a0a1a',
  panel: '#0f0f24',
  grid: 'rgba(148, 163, 184, 0.10)',
  gridStrong: 'rgba(148, 163, 184, 0.22)',
  axis: 'rgba(203, 213, 225, 0.55)',
  muted: 'rgba(148, 163, 184, 0.65)',
  text: 'rgba(226, 232, 240, 0.92)',
  f: '#38bdf8',
  fSoft: 'rgba(56, 189, 248, 0.25)',
  df: '#f472b6',
  dfSoft: 'rgba(244, 114, 182, 0.25)',
  ddf: '#fbbf24',
  ddfSoft: 'rgba(251, 191, 36, 0.25)',
  area: 'rgba(129, 140, 248, 0.35)',
  areaStrong: '#818cf8',
  negativeArea: 'rgba(244, 63, 94, 0.30)',
  good: '#34d399',
  bad: '#f43f5e',
  highlight: '#fde68a',
  white: '#f8fafc',
  violet: '#a78bfa',
};

export interface PlotBox {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

/** A world ↔ screen mapping for a rectangle of the plane, y up. */
export interface PlotView extends PlotBox {
  width: number;
  height: number;
  /** world → screen */
  sx: (x: number) => number;
  sy: (y: number) => number;
  /** screen → world */
  wx: (px: number) => number;
  wy: (py: number) => number;
  /** pixels per world unit */
  scaleX: number;
  scaleY: number;
}

/**
 * Map `box` onto a `width × height` canvas. With `equal` the aspect ratio is
 * preserved (circles stay round) by growing whichever range is too short.
 */
export function makeView(box: PlotBox, width: number, height: number, { equal = false, pad = 0 } = {}): PlotView {
  let { xMin, xMax, yMin, yMax } = box;
  const w = width - 2 * pad;
  const h = height - 2 * pad;
  if (equal) {
    const sx = w / (xMax - xMin);
    const sy = h / (yMax - yMin);
    if (sx > sy) {
      const extra = (w / sy - (xMax - xMin)) / 2;
      xMin -= extra;
      xMax += extra;
    } else {
      const extra = (h / sx - (yMax - yMin)) / 2;
      yMin -= extra;
      yMax += extra;
    }
  }
  const scaleX = w / (xMax - xMin);
  const scaleY = h / (yMax - yMin);
  return {
    xMin, xMax, yMin, yMax, width, height, scaleX, scaleY,
    sx: (x) => pad + (x - xMin) * scaleX,
    sy: (y) => pad + (yMax - y) * scaleY,
    wx: (px) => xMin + (px - pad) / scaleX,
    wy: (py) => yMax - (py - pad) / scaleY,
  };
}

/** Clear to the dark background. */
export function clear(ctx: CanvasRenderingContext2D, view: { width: number; height: number }, color = INK.background) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, view.width, view.height);
}

/** Grid lines, axes and tick labels. */
export function drawAxes(
  ctx: CanvasRenderingContext2D,
  view: PlotView,
  {
    grid = true,
    labels = true,
    xLabel,
    yLabel,
    piTicks = false,
    xStep,
    yStep,
  }: { grid?: boolean; labels?: boolean; xLabel?: string; yLabel?: string; piTicks?: boolean; xStep?: number; yStep?: number } = {}
) {
  const dx = xStep ?? (piTicks ? piStep(view.xMax - view.xMin) : niceStep(view.xMax - view.xMin, view.width / 80));
  const dy = yStep ?? niceStep(view.yMax - view.yMin, view.height / 60);
  ctx.lineWidth = 1;
  if (grid) {
    ctx.strokeStyle = INK.grid;
    ctx.beginPath();
    for (let x = Math.ceil(view.xMin / dx) * dx; x <= view.xMax; x += dx) {
      const px = Math.round(view.sx(x)) + 0.5;
      ctx.moveTo(px, 0);
      ctx.lineTo(px, view.height);
    }
    for (let y = Math.ceil(view.yMin / dy) * dy; y <= view.yMax; y += dy) {
      const py = Math.round(view.sy(y)) + 0.5;
      ctx.moveTo(0, py);
      ctx.lineTo(view.width, py);
    }
    ctx.stroke();
  }
  // axes, pinned to the edge when the origin is off screen
  const ax = Math.round(clamp(view.sx(0), 0, view.width - 1)) + 0.5;
  const ay = Math.round(clamp(view.sy(0), 0, view.height - 1)) + 0.5;
  ctx.strokeStyle = INK.axis;
  ctx.beginPath();
  ctx.moveTo(0, ay);
  ctx.lineTo(view.width, ay);
  ctx.moveTo(ax, 0);
  ctx.lineTo(ax, view.height);
  ctx.stroke();
  if (!labels) return;
  ctx.fillStyle = INK.muted;
  ctx.font = '10px ui-sans-serif, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const labelY = ay + 4 > view.height - 14 ? ay - 14 : ay + 4;
  for (let x = Math.ceil(view.xMin / dx) * dx; x <= view.xMax; x += dx) {
    if (Math.abs(x) < dx / 2) continue;
    const px = view.sx(x);
    if (px < 10 || px > view.width - 10) continue;
    ctx.fillText(piTicks ? piLabel(x) : formatNumber(round(x, dx)), px, labelY);
  }
  ctx.textAlign = ax + 30 > view.width ? 'right' : 'left';
  ctx.textBaseline = 'middle';
  const labelX = ax + 30 > view.width ? ax - 4 : ax + 4;
  for (let y = Math.ceil(view.yMin / dy) * dy; y <= view.yMax; y += dy) {
    if (Math.abs(y) < dy / 2) continue;
    const py = view.sy(y);
    if (py < 8 || py > view.height - 8) continue;
    ctx.fillText(formatNumber(round(y, dy)), labelX, py);
  }
  ctx.font = 'italic 12px ui-serif, Georgia, serif';
  ctx.fillStyle = INK.text;
  if (xLabel) {
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    fillMathText(ctx, xLabel, view.width - 6, ay - 4);
  }
  if (yLabel) {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    fillMathText(ctx, yLabel, ax + 6, 4);
  }
}

function round(v: number, step: number): number {
  const digits = Math.max(0, -Math.floor(Math.log10(step)) + 1);
  return Number(v.toFixed(digits));
}

function piStep(span: number): number {
  const candidates = [Math.PI / 6, Math.PI / 4, Math.PI / 2, Math.PI, 2 * Math.PI, 4 * Math.PI];
  return candidates.find((c) => span / c <= 12) ?? 8 * Math.PI;
}

function piLabel(x: number): string {
  const k = x / Math.PI;
  for (const d of [1, 2, 3, 4, 6]) {
    const n = Math.round(k * d);
    if (Math.abs(k * d - n) < 1e-6) {
      if (d === 1) return n === 1 ? 'π' : n === -1 ? '−π' : `${n}π`.replace('-', '−');
      return `${n === 1 ? '' : n === -1 ? '−' : n}π/${d}`.replace('-', '−');
    }
  }
  return formatNumber(x);
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

/**
 * Stroke y = f(x) across the view, broken at poles and gaps. Returns the
 * pieces in world coordinates in case the caller wants to fill under them.
 */
export function drawFunction(
  ctx: CanvasRenderingContext2D,
  view: PlotView,
  f: Fn1,
  { color = INK.f, width = 2.25, dash, from = view.xMin, to = view.xMax, samples }: {
    color?: string; width?: number; dash?: number[]; from?: number; to?: number; samples?: number;
  } = {}
): [number, number][][] {
  const n = samples ?? Math.max(200, Math.round(view.width * 1.5));
  const span = view.yMax - view.yMin;
  const pieces = sampleCurve(f, Math.max(from, view.xMin - 1e-9), Math.min(to, view.xMax + 1e-9), n, span * 1.5);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.setLineDash(dash ?? []);
  for (const piece of pieces) {
    ctx.beginPath();
    piece.forEach(([x, y], i) => {
      const py = clamp(view.sy(y), -view.height, 2 * view.height);
      if (i) ctx.lineTo(view.sx(x), py);
      else ctx.moveTo(view.sx(x), py);
    });
    ctx.stroke();
  }
  ctx.setLineDash([]);
  return pieces;
}

/** Shade between y = f(x) and the x-axis on [a, b]; positive and negative parts in different colours. */
export function shadeArea(
  ctx: CanvasRenderingContext2D,
  view: PlotView,
  f: Fn1,
  a: number,
  b: number,
  { positive = INK.area, negative = INK.negativeArea, n = 400, base = (_x: number) => 0 }: {
    positive?: string; negative?: string; n?: number; base?: Fn1;
  } = {}
) {
  if (a === b) return;
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  for (const [color, keep] of [
    [positive, (d: number) => Math.max(0, d)],
    [negative, (d: number) => Math.min(0, d)],
  ] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(view.sx(lo), view.sy(base(lo)));
    for (let i = 0; i <= n; i++) {
      const x = lo + ((hi - lo) * i) / n;
      const y0 = base(x);
      const y = f(x);
      const d = Number.isFinite(y) ? keep(y - y0) : 0;
      ctx.lineTo(view.sx(x), clamp(view.sy(y0 + d), -view.height, 2 * view.height));
    }
    ctx.lineTo(view.sx(hi), view.sy(base(hi)));
    ctx.closePath();
    ctx.fill();
  }
}

/** A filled dot with an optional dark ring, in world coordinates. */
export function drawPoint(
  ctx: CanvasRenderingContext2D,
  view: PlotView,
  x: number,
  y: number,
  { color = INK.white, r = 5, ring = true, hollow = false }: { color?: string; r?: number; ring?: boolean; hollow?: boolean } = {}
) {
  const px = view.sx(x);
  const py = view.sy(y);
  ctx.beginPath();
  ctx.arc(px, py, r, 0, 2 * Math.PI);
  if (hollow) {
    ctx.fillStyle = INK.background;
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
    return;
  }
  ctx.fillStyle = color;
  ctx.fill();
  if (ring) {
    ctx.strokeStyle = 'rgba(10, 10, 26, 0.9)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

/** A straight segment in world coordinates. */
export function drawSegment(
  ctx: CanvasRenderingContext2D,
  view: PlotView,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  { color = INK.white, width = 1.5, dash }: { color?: string; width?: number; dash?: number[] } = {}
) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash ?? []);
  ctx.beginPath();
  ctx.moveTo(view.sx(x0), view.sy(y0));
  ctx.lineTo(view.sx(x1), view.sy(y1));
  ctx.stroke();
  ctx.setLineDash([]);
}

/** The full line through (x0, y0) with the given slope, clipped to the view. */
export function drawLine(
  ctx: CanvasRenderingContext2D,
  view: PlotView,
  x0: number,
  y0: number,
  slope: number,
  opts: { color?: string; width?: number; dash?: number[] } = {}
) {
  if (!Number.isFinite(slope)) {
    drawSegment(ctx, view, x0, view.yMin, x0, view.yMax, opts);
    return;
  }
  drawSegment(ctx, view, view.xMin, y0 + slope * (view.xMin - x0), view.xMax, y0 + slope * (view.xMax - x0), opts);
}

/** An arrow from (x0, y0) to (x1, y1) in world coordinates. */
export function drawArrow(
  ctx: CanvasRenderingContext2D,
  view: PlotView,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  { color = INK.white, width = 2, head = 8 }: { color?: string; width?: number; head?: number } = {}
) {
  const ax = view.sx(x0);
  const ay = view.sy(y0);
  const bx = view.sx(x1);
  const by = view.sy(y1);
  const len = Math.hypot(bx - ax, by - ay);
  if (len < 0.5) return;
  const ux = (bx - ax) / len;
  const uy = (by - ay) / len;
  const h = Math.min(head, len * 0.6);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx - ux * h * 0.8, by - uy * h * 0.8);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.lineTo(bx - ux * h - uy * h * 0.5, by - uy * h + ux * h * 0.5);
  ctx.lineTo(bx - ux * h + uy * h * 0.5, by - uy * h - ux * h * 0.5);
  ctx.closePath();
  ctx.fill();
}

/** A text label in world coordinates, offset in pixels, with a dark halo for legibility. */
export function drawLabel(
  ctx: CanvasRenderingContext2D,
  view: PlotView,
  text: string,
  x: number,
  y: number,
  {
    color = INK.text, dx = 6, dy = -6, align = 'left', baseline = 'bottom', font = '12px ui-sans-serif, system-ui, sans-serif',
  }: { color?: string; dx?: number; dy?: number; align?: CanvasTextAlign; baseline?: CanvasTextBaseline; font?: string } = {}
) {
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(10, 10, 26, 0.85)';
  strokeMathText(ctx, text, view.sx(x) + dx, view.sy(y) + dy);
  ctx.fillStyle = color;
  fillMathText(ctx, text, view.sx(x) + dx, view.sy(y) + dy);
}

/** Text in screen pixels with the same halo, for legends and readouts drawn on the canvas. */
export function drawScreenText(
  ctx: CanvasRenderingContext2D,
  text: string,
  px: number,
  py: number,
  { color = INK.text, align = 'left', baseline = 'top', font = '12px ui-sans-serif, system-ui, sans-serif' }: {
    color?: string; align?: CanvasTextAlign; baseline?: CanvasTextBaseline; font?: string;
  } = {}
) {
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(10, 10, 26, 0.85)';
  strokeMathText(ctx, text, px, py);
  ctx.fillStyle = color;
  fillMathText(ctx, text, px, py);
}

/**
 * A 2D canvas sized to its CSS box at the device pixel ratio, redrawn whenever
 * `deps` change or the box resizes. `draw` receives a context in CSS pixels.
 * Returns the ref and a `redraw` function for animation loops.
 */
export function useCanvas(
  draw: (ctx: CanvasRenderingContext2D, width: number, height: number) => void,
  deps: unknown[]
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef(draw);
  drawRef.current = draw;
  const redrawRef = useRef<() => void>(() => {});

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const render = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width === 0 || height === 0) return;
      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawRef.current(ctx, width, height);
    };
    redrawRef.current = render;
    render();
    const observer = new ResizeObserver(render);
    observer.observe(canvas);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { canvasRef, redraw: () => redrawRef.current() };
}

/**
 * Call `frame(dt, t)` every animation frame while `running` (dt in seconds,
 * capped at 50 ms so a background tab does not jump). The latest callback is
 * always used.
 */
export function useAnimationFrame(frame: (dt: number, t: number) => void, running: boolean) {
  const frameRef = useRef(frame);
  frameRef.current = frame;
  useEffect(() => {
    if (!running) return;
    let id = 0;
    let last = performance.now();
    const start = last;
    const tick = (now: number) => {
      // the first rAF timestamp can predate the performance.now() above, so clamp at 0
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      frameRef.current(dt, (now - start) / 1000);
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [running]);
}

/** Pointer position relative to the element, in CSS pixels. */
export function pointerPos(e: { clientX: number; clientY: number; currentTarget: Element }): [number, number] {
  const r = e.currentTarget.getBoundingClientRect();
  return [e.clientX - r.left, e.clientY - r.top];
}

/**
 * Pan by dragging empty space and zoom with the wheel or a pinch, keeping
 * the point under the cursor fixed. Returns handlers to spread on the canvas.
 * `onBoxChange` receives the new box; `isFree(px, py)` lets a demo reserve
 * pointer-downs for its own draggable handles.
 */
export function panZoomHandlers(
  getView: () => PlotView | null,
  onBoxChange: (box: PlotBox) => void,
  { isFree = () => true, minSpan = 1e-6, maxSpan = 1e6 }: {
    isFree?: (px: number, py: number) => boolean; minSpan?: number; maxSpan?: number;
  } = {}
) {
  let drag: { px: number; py: number; box: PlotBox } | null = null;
  return {
    onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
      const view = getView();
      if (!view) return;
      const [px, py] = pointerPos(e);
      if (!isFree(px, py)) return;
      drag = { px, py, box: { xMin: view.xMin, xMax: view.xMax, yMin: view.yMin, yMax: view.yMax } };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
      const view = getView();
      if (!drag || !view) return;
      const [px, py] = pointerPos(e);
      const dx = (px - drag.px) / view.scaleX;
      const dy = (py - drag.py) / view.scaleY;
      onBoxChange({ xMin: drag.box.xMin - dx, xMax: drag.box.xMax - dx, yMin: drag.box.yMin + dy, yMax: drag.box.yMax + dy });
    },
    onPointerUp() {
      drag = null;
    },
    onWheel(e: React.WheelEvent<HTMLCanvasElement>) {
      const view = getView();
      if (!view) return;
      const [px, py] = pointerPos(e);
      const factor = Math.exp(e.deltaY * 0.0015);
      const span = (view.xMax - view.xMin) * factor;
      if (span < minSpan || span > maxSpan) return;
      const cx = view.wx(px);
      const cy = view.wy(py);
      onBoxChange({
        xMin: cx - (cx - view.xMin) * factor,
        xMax: cx + (view.xMax - cx) * factor,
        yMin: cy - (cy - view.yMin) * factor,
        yMax: cy + (view.yMax - cy) * factor,
      });
    },
  };
}

/** Zoom a box about a world point by `factor` (< 1 zooms in). */
export function zoomBox(box: PlotBox, cx: number, cy: number, factor: number): PlotBox {
  return {
    xMin: cx - (cx - box.xMin) * factor,
    xMax: cx + (box.xMax - cx) * factor,
    yMin: cy - (cy - box.yMin) * factor,
    yMax: cy + (box.yMax - cy) * factor,
  };
}

/** A colour ramp for heights and magnitudes: deep indigo → sky → mint → amber → cream. */
export function ramp(t: number): [number, number, number] {
  const u = clamp(t, 0, 1);
  const stops: [number, number, number][] = [
    [30, 27, 75],
    [67, 56, 202],
    [56, 189, 248],
    [52, 211, 153],
    [251, 191, 36],
    [254, 243, 199],
  ];
  const x = u * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(x));
  const f = x - i;
  return [0, 1, 2].map((k) => Math.round(stops[i][k] + f * (stops[i + 1][k] - stops[i][k]))) as [number, number, number];
}

/** A diverging ramp for signed values in [−1, 1]: rose ← dark → sky. */
export function diverging(t: number): [number, number, number] {
  const u = clamp(t, -1, 1);
  const dark: [number, number, number] = [15, 15, 36];
  const pos: [number, number, number] = [56, 189, 248];
  const neg: [number, number, number] = [244, 63, 94];
  const end = u >= 0 ? pos : neg;
  const a = Math.abs(u);
  return [0, 1, 2].map((k) => Math.round(dark[k] + a * (end[k] - dark[k]))) as [number, number, number];
}
