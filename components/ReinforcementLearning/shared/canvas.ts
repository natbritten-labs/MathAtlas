'use client';

import { useEffect, useRef } from 'react';

/**
 * Canvas helpers for the Reinforcement Learning demos.
 *
 * Colour code, used consistently across the module:
 *  - the agent / module accent:  INK.agent (orange)
 *  - reward, goals, good:        INK.reward (emerald)
 *  - penalties, pits, danger:    INK.penalty (rose)
 *  - walls / blocked cells:      INK.wall
 *  - values and Q-values:        valueColor(v, scale), a diverging rose → dark → emerald map
 *  - the policy (greedy arrows): INK.policy (near-white)
 *  - the true / optimal answer:  INK.truth (slate-200, often dashed)
 *  - comparing algorithms:       SERIES[0..5] (sky, violet, amber, pink, lime, teal), and the
 *                                fixed assignments in ALGO_COLOURS so a method keeps its colour
 *                                from lesson to lesson
 */
export const INK = {
  background: '#0a0a1a',
  panel: 'rgba(30, 27, 75, 0.35)',
  grid: 'rgba(148, 163, 184, 0.14)',
  axis: 'rgba(148, 163, 184, 0.5)',
  muted: 'rgba(148, 163, 184, 0.55)',
  text: 'rgba(226, 232, 240, 0.9)',
  dim: 'rgba(226, 232, 240, 0.55)',
  agent: '#fb923c',
  agentSoft: 'rgba(251, 146, 60, 0.3)',
  reward: '#34d399',
  rewardSoft: 'rgba(52, 211, 153, 0.25)',
  penalty: '#fb7185',
  penaltySoft: 'rgba(251, 113, 133, 0.25)',
  wall: '#334155',
  floor: '#131a2e',
  policy: 'rgba(241, 245, 249, 0.92)',
  truth: '#e2e8f0',
};

/** Colours for comparing several learners or settings on one chart. */
export const SERIES = ['#38bdf8', '#a78bfa', '#fbbf24', '#f472b6', '#a3e635', '#2dd4bf'];

/**
 * Fixed colours for named methods, so a method looks the same in every lesson.
 * Use these whenever one of these methods appears on a chart.
 */
export const ALGO_COLOURS = {
  greedy: '#94a3b8',
  epsilonGreedy: '#38bdf8',
  ucb: '#a78bfa',
  thompson: '#fbbf24',
  monteCarlo: '#f472b6',
  td: '#38bdf8',
  qLearning: '#38bdf8',
  sarsa: '#fbbf24',
  doubleQ: '#a3e635',
  dyna: '#a78bfa',
  human: '#fb923c',
} as const;

function mix(a: [number, number, number], b: [number, number, number], t: number): string {
  const r = Math.round(a[0] + (b[0] - a[0]) * t);
  const g = Math.round(a[1] + (b[1] - a[1]) * t);
  const bl = Math.round(a[2] + (b[2] - a[2]) * t);
  return `rgb(${r}, ${g}, ${bl})`;
}

const NEG: [number, number, number] = [244, 63, 94];
const MID: [number, number, number] = [19, 26, 46];
const POS: [number, number, number] = [16, 185, 129];

/**
 * Diverging colour for a value: negative → rose, zero → the dark floor colour,
 * positive → emerald. `scale` is the magnitude that saturates the colour.
 */
export function valueColor(v: number, scale: number): string {
  if (!Number.isFinite(v) || scale <= 0) return mix(MID, MID, 0);
  const t = Math.max(-1, Math.min(1, v / scale));
  return t >= 0 ? mix(MID, POS, Math.sqrt(t)) : mix(MID, NEG, Math.sqrt(-t));
}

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
    ctx.fillText(fmtX(t), px, plot.top + plot.height + 6);
  }
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (const t of yTicks) {
    const py = plot.y(t);
    ctx.beginPath();
    ctx.moveTo(plot.left, py);
    ctx.lineTo(plot.left + plot.width, py);
    ctx.stroke();
    ctx.fillText(fmtY(t), plot.left - 6, py);
  }
  ctx.strokeStyle = INK.axis;
  ctx.strokeRect(plot.left, plot.top, plot.width, plot.height);
  ctx.fillStyle = INK.text;
  if (xLabel) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(xLabel, plot.left + plot.width / 2, plot.top + plot.height + 34);
  }
  if (yLabel) {
    ctx.translate(14, plot.top + plot.height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(yLabel, 0, 0);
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
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

export function superscript(i: number): string {
  return String(i)
    .split('')
    .map((d) => (d === '-' ? '⁻' : SUPERSCRIPT[Number(d)]))
    .join('');
}

/**
 * Run a resumable computation (training, sampling) in ~`budgetMs` slices on
 * animation frames while `running`. `step(budgetMs)` does as much work as fits
 * in the budget and returns false when it is finished, which stops the loop
 * and calls `onDone`. The latest callbacks are always used.
 */
export function useTrainingLoop(
  step: (budgetMs: number) => boolean | void,
  running: boolean,
  { budgetMs = 10, onDone }: { budgetMs?: number; onDone?: () => void } = {}
) {
  const stepRef = useRef(step);
  stepRef.current = step;
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  useEffect(() => {
    if (!running) return;
    let id = 0;
    let cancelled = false;
    const tick = () => {
      if (cancelled) return;
      const more = stepRef.current(budgetMs);
      if (more === false) {
        doneRef.current?.();
        return;
      }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      cancelAnimationFrame(id);
    };
  }, [running, budgetMs]);
}

/** Exponential moving average of a series, for smoothing noisy learning curves. */
export function smooth(values: readonly number[], alpha = 0.1): number[] {
  const out: number[] = [];
  let m = values.length ? values[0] : 0;
  for (const v of values) {
    m = m + alpha * (v - m);
    out.push(m);
  }
  return out;
}
