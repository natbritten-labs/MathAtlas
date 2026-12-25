'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ActionButton, DemoStat } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { sci } from '@/components/QuantumMechanics/shared/kit';
import { useWidth } from '@/components/CollatzConjecture/shared/chart';
import { disc, label, line } from '@/components/WavesAndOptics/shared/kit';
import { prepareCanvas } from '@/components/Complexity/shared/canvas';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { fillMathText } from '@/lib/math-text';
import { cn } from '@/lib/utils';

export { Key, Legend, PlayButtons, clamp, disc, label, line, polyline } from '@/components/WavesAndOptics/shared/kit';
export { DemoCallout, sci, ticks, useSimLoop } from '@/components/QuantumMechanics/shared/kit';
export { count, several, useStill } from '@/components/Fractals/shared/kit';

/**
 * Shared pieces for the Real Analysis demos.
 *
 * Colour code, the same in every lesson:
 *  - the function or sequence in question:       INK.curve (emerald, the module accent)
 *  - a second function, an approximation:        INK.other (sky)
 *  - a point or number the reader holds:         INK.point (amber)
 *  - a tolerance in height, ε, and its band:     INK.epsilon (violet)
 *  - the answer to it, δ or N:                   INK.answer (sky), always as a bar on the axis
 *  - a counterexample, a gap, a failure:         INK.fail (rose), marked with a cross
 *  - an exact value, for comparison:             INK.exact (pale slate), dashed
 */
export const INK = {
  background: '#0a0a1a',
  grid: 'rgba(148, 163, 184, 0.13)',
  axis: 'rgba(148, 163, 184, 0.45)',
  text: 'rgba(226, 232, 240, 0.92)',
  dim: 'rgba(203, 213, 225, 0.72)',
  curve: '#34d399',
  curveSoft: 'rgba(52, 211, 153, 0.22)',
  other: '#38bdf8',
  otherSoft: 'rgba(56, 189, 248, 0.22)',
  answer: '#38bdf8',
  point: '#fbbf24',
  pointSoft: 'rgba(251, 191, 36, 0.25)',
  epsilon: '#a78bfa',
  epsilonSoft: 'rgba(167, 139, 250, 0.16)',
  fail: '#fb7185',
  failSoft: 'rgba(251, 113, 133, 0.22)',
  exact: '#e2e8f0',
};
export const FONT = '12px ui-sans-serif, system-ui, sans-serif';
export const SMALL = '11px ui-sans-serif, system-ui, sans-serif';
export const MONO = '12px ui-monospace, SFMono-Regular, Menlo, monospace';

export interface Frame {
  left: number;
  top: number;
  width: number;
  height: number;
  /** The whole canvas. */
  w: number;
  h: number;
  x: (v: number) => number;
  y: (v: number) => number;
  xInv: (px: number) => number;
  yInv: (py: number) => number;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}
export interface Margin {
  left: number;
  right: number;
  top: number;
  bottom: number;
}
export const MARGIN: Margin = { left: 40, right: 14, top: 14, bottom: 26 };
const BARE: Margin = { left: 10, right: 10, top: 10, bottom: 10 };

export function makeFrame(w: number, h: number, [x0, x1]: readonly [number, number], [y0, y1]: readonly [number, number], m: Margin = MARGIN): Frame {
  const width = Math.max(1, w - m.left - m.right);
  const height = Math.max(1, h - m.top - m.bottom);
  return {
    left: m.left, top: m.top, width, height, w, h, x0, x1, y0, y1,
    x: (v) => m.left + ((v - x0) / (x1 - x0)) * width,
    y: (v) => m.top + height - ((v - y0) / (y1 - y0)) * height,
    xInv: (px) => x0 + ((px - m.left) / width) * (x1 - x0),
    yInv: (py) => y0 + ((m.top + height - py) / height) * (y1 - y0),
  };
}
/** Grow one range so that a unit is the same length across and up. */
export function equalScales(w: number, h: number, x: readonly [number, number], y: readonly [number, number], m: Margin = BARE): Frame {
  const [W, H] = [w - m.left - m.right, h - m.top - m.bottom];
  const unit = Math.min(W / (x[1] - x[0]), H / (y[1] - y[0]));
  const [cx, cy] = [(x[0] + x[1]) / 2, (y[0] + y[1]) / 2];
  return makeFrame(w, h, [cx - W / unit / 2, cx + W / unit / 2], [cy - H / unit / 2, cy + H / unit / 2], m);
}

export type Ctx = CanvasRenderingContext2D;

export function clipTo(ctx: Ctx, f: Frame, draw: () => void) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(f.left, f.top, f.width, f.height);
  ctx.clip();
  draw();
  ctx.restore();
}

/** Grid lines, tick labels and the two axes where they cross the frame. */
export function axes(ctx: Ctx, f: Frame, xs: readonly number[], ys: readonly number[], fmtX: (v: number) => string = plain, fmtY: (v: number) => string = plain) {
  ctx.save();
  for (const v of xs) line(ctx, f.x(v), f.top, f.x(v), f.top + f.height, v === 0 && f.x0 < 0 ? INK.axis : INK.grid);
  for (const v of ys) line(ctx, f.left, f.y(v), f.left + f.width, f.y(v), v === 0 ? INK.axis : INK.grid);
  // exponents are drawn at three quarters of the size, so ticks that have one start larger
  const font = (text: string) => (ctx.font = !text.includes('^') ? SMALL : text.includes('×') ? '12px ui-sans-serif, system-ui, sans-serif' : '13px ui-sans-serif, system-ui, sans-serif');
  ctx.fillStyle = INK.dim;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  let edge = -Infinity;
  for (const v of xs) {
    const text = fmtX(v);
    font(text);
    const half = ctx.measureText(text).width / 2;
    const at = Math.max(half + 2, Math.min(f.w - half - 2, f.x(v)));
    if (at - half < edge + 6) continue;
    fillMathText(ctx, text, at, f.top + f.height + 7);
    edge = at + half;
  }
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (const v of ys) {
    font(fmtY(v));
    fillMathText(ctx, fmtY(v), f.left - 6, f.y(v));
  }
  ctx.restore();
}
export const plain = (v: number) => String(Number(v.toPrecision(6))).replace('-', '−');

/** Shorten a number without crossing it, so that "at most" and "at least" stay true of what is shown. */
export function shorten(v: number, way: 'down' | 'up', digits = 6): number {
  if (!Number.isFinite(v) || v === 0) return v;
  const near = Number(v.toPrecision(digits));
  if (way === 'down' ? near <= v : near >= v) return near;
  const unit = 10 ** (Math.floor(Math.log10(Math.abs(v))) - digits + 1);
  return Number((near + (way === 'down' ? -unit : unit)).toPrecision(digits));
}
export const sciDown = (v: number) => sci(shorten(v, 'down', 3));

/** Points of a graph with the pen lifted (NaN) where the function jumps or has no value. */
export function graphOf(f: (x: number) => number, frame: Frame, per = 1): [number, number][] {
  const n = Math.max(2, Math.round(frame.width * per));
  const tall = Math.abs(frame.y1 - frame.y0);
  const out: [number, number][] = [];
  let [px, py] = [NaN, NaN];
  for (let i = 0; i <= n; i++) {
    const x = frame.x0 + ((frame.x1 - frame.x0) * i) / n;
    const y = f(x);
    if (Math.abs(y - py) > 0.4 * tall) {
      // close in: a steep climb gets shallower, a jump does not
      let [a, ya, b, yb] = [px, py, x, y];
      for (let k = 0; k < 30; k++) {
        const m = (a + b) / 2;
        const ym = f(m);
        if (Math.abs(ym - ya) > Math.abs(yb - ym)) [b, yb] = [m, ym];
        else [a, ya] = [m, ym];
      }
      if (!(Math.abs(yb - ya) < 0.3 * Math.abs(y - py))) out.push([a, ya], [NaN, NaN], [b, yb]);
    }
    out.push([x, Number.isFinite(y) ? y : NaN]);
    [px, py] = [x, y];
  }
  return out;
}

export function trace(ctx: Ctx, f: Frame, pts: readonly (readonly [number, number])[], colour: string, width = 2.2, dash: number[] = [], glow = 0) {
  const far = 4 * f.h;
  clipTo(ctx, f, () => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.setLineDash(dash);
    if (glow) {
      ctx.shadowColor = colour;
      ctx.shadowBlur = glow;
    }
    ctx.beginPath();
    let pen = false;
    for (const [x, y] of pts) {
      if (!Number.isFinite(x) || Number.isNaN(y)) {
        pen = false;
        continue;
      }
      const py = Math.max(-far, Math.min(f.h + far, f.y(y)));
      if (pen) ctx.lineTo(f.x(x), py);
      else ctx.moveTo(f.x(x), py);
      pen = true;
    }
    ctx.stroke();
  });
}
export function box(ctx: Ctx, x: number, y: number, w: number, h: number, fill: string, stroke?: string) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);
  }
}
/** The terms of a sequence as dots: large while they stand apart, small once they crowd. Repeats of a pixel are skipped. */
export function dots(ctx: Ctx, f: Frame, values: ArrayLike<number>, xOf: (n: number) => number, colour: (n: number, v: number) => string, from = 1) {
  // one byte for every spot of two thirds of a pixel, so that a hundred thousand terms can follow a drag
  const [cols, rows] = [Math.ceil(f.w * 1.5) + 20, Math.ceil(f.h * 1.5) + 20];
  const seen = new Uint8Array(cols * rows);
  clipTo(ctx, f, () => {
    for (let k = from - 1; k < values.length; k++) {
      const v = values[k];
      const x = f.x(xOf(k + 1));
      const y = f.y(v);
      if (!Number.isFinite(y) || x < f.left - 5 || x > f.left + f.width + 5 || y < -5 || y > f.h + 5) continue;
      const room = Math.abs(f.x(xOf(k + 2)) - x);
      const r = room > 9 ? 4 : room > 4 ? 3 : room > 1.5 ? 2 : 1.2;
      const spot = (Math.round(y * 1.5) + 9) * cols + Math.round(x * 1.5) + 9;
      if (seen[spot]) continue;
      seen[spot] = 1;
      if (r < 2) {
        ctx.fillStyle = colour(k + 1, v);
        ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
      } else disc(ctx, x, y, r, colour(k + 1, v));
    }
  });
}
export const powerTick = (v: number) => (v === 0 ? '1' : v === 1 ? '10' : `10^${v}`);
/** Round numbers for the limits of a picture that has to hold all of `values`. */
export function spanOf(values: ArrayLike<number>, pad = 0.08, most = 1e6): [number, number] {
  let [lo, hi] = [Infinity, -Infinity];
  for (let k = 0; k < values.length; k++) {
    const v = Math.max(-most, Math.min(most, values[k]));
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  if (!(hi >= lo)) return [-1, 1];
  const room = (hi - lo || Math.max(1, Math.abs(hi))) * pad;
  return hi === lo ? [lo - 0.5, hi + 0.5] : [lo - room, hi + room];
}

/** A cross: the mark of a counterexample. */
export function cross(ctx: Ctx, x: number, y: number, r = 6, colour = INK.fail) {
  line(ctx, x - r, y - r, x + r, y + r, colour, 2.5);
  line(ctx, x - r, y + r, x + r, y - r, colour, 2.5);
}
/** An open circle: a point that is missing. */
export function ring(ctx: Ctx, x: number, y: number, r = 5, colour = INK.fail) {
  disc(ctx, x, y, r, INK.background);
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.stroke();
}
export const caption = (ctx: Ctx, text: string, x: number, y: number, colour = INK.dim, align: CanvasTextAlign = 'left') => label(ctx, text, x, y, colour, align, SMALL);

/* ---------------------------------------------------------------------------- the stage */

export interface Handle {
  id: string;
  label: string;
  x: number;
  y: number;
  colour: string;
  set: (x: number, y: number) => void;
  /** Which way it moves; both ways unless told otherwise. */
  axis?: 'x' | 'y';
  /** How far an arrow key moves it, in the picture's own units. */
  step?: number;
  text?: string;
}

/**
 * A canvas that fills its column, with handles laid over it. Each handle is a real slider for the
 * keyboard and for screen readers, and is large enough for a finger. `scrub` receives drags that
 * start on the picture itself.
 */
export function Stage({
  height,
  label: name,
  frame,
  draw,
  deps,
  handles = [],
  scrub,
  onKey,
  className,
  children,
}: {
  height: number | ((width: number) => number);
  label: string;
  frame: (w: number, h: number) => Frame;
  draw: (ctx: Ctx, f: Frame) => void;
  deps: readonly unknown[];
  handles?: readonly Handle[];
  scrub?: (x: number, y: number, phase: 'start' | 'move' | 'end' | 'cancel', f: Frame) => void;
  onKey?: (e: React.KeyboardEvent) => void;
  className?: string;
  children?: React.ReactNode;
}) {
  const [box, width] = useWidth<HTMLDivElement>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const h = Math.round(typeof height === 'function' ? height(width) : height);
  const f = frame(width, h);
  const latest = useRef(draw);
  latest.current = draw;
  const now = useRef(f);
  now.current = f;
  useEffect(() => {
    const p = canvas.current && prepareCanvas(canvas.current);
    if (!p) return;
    p.ctx.fillStyle = INK.background;
    p.ctx.fillRect(0, 0, p.width, p.height);
    latest.current(p.ctx, now.current);
    // the caller lists what the drawing depends on
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, h, ...deps]);
  const at = (e: { clientX: number; clientY: number }): [number, number] => {
    const r = canvas.current!.getBoundingClientRect();
    return [now.current.xInv(e.clientX - r.left), now.current.yInv(e.clientY - r.top)];
  };
  const drag = useSinglePointerDrag<number>({
    onStart: (e) => {
      if (!scrub) return null;
      scrub(...at(e), 'start', now.current);
      return 0;
    },
    onMove: (e) => scrub?.(...at(e), 'move', now.current),
    onEnd: () => scrub?.(NaN, NaN, 'end', now.current),
    onCancel: () => scrub?.(NaN, NaN, 'cancel', now.current),
  });
  return (
    <div ref={box} className={cn('relative w-full overflow-hidden', className)} style={{ background: INK.background, height: h }}>
      <canvas
        ref={canvas}
        className="block h-full w-full outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
        style={{ touchAction: scrub ? 'pinch-zoom' : 'auto', cursor: scrub ? 'crosshair' : undefined }}
        role="img"
        aria-label={name}
        tabIndex={onKey ? 0 : undefined}
        data-keyboard-scope={onKey ? '' : undefined}
        onKeyDown={onKey}
        {...(scrub ? drag : {})}
      />
      {handles.map((k) => (
        <Grip key={k.id} handle={k} frame={f} at={at} />
      ))}
      {children}
    </div>
  );
}

function Grip({ handle, frame, at }: { handle: Handle; frame: Frame; at: (e: { clientX: number; clientY: number }) => [number, number] }) {
  const { axis, x, y, colour, set, label: name, step, text } = handle;
  const drag = useSinglePointerDrag<[number, number], HTMLDivElement>({
    onStart: (e) => {
      const p = at(e);
      return [x - p[0], y - p[1]];
    },
    onMove: (e, off) => {
      const p = at(e);
      set(axis === 'y' ? x : p[0] + off[0], axis === 'x' ? y : p[1] + off[1]);
    },
  });
  const key = (e: React.KeyboardEvent) => {
    const big = e.shiftKey ? 10 : 1;
    const sx = (step ?? (frame.x1 - frame.x0) / 100) * big;
    const sy = (step ?? Math.abs(frame.y1 - frame.y0) / 100) * big;
    const move: Record<string, [number, number]> = { ArrowLeft: [-sx, 0], ArrowRight: [sx, 0], ArrowUp: [0, sy], ArrowDown: [0, -sy] };
    const m = move[e.key];
    if (!m) return;
    e.preventDefault();
    e.stopPropagation();
    // a handle that moves one way answers to either pair of arrows
    const one = m[0] + m[1];
    if (axis === 'x') set(x + (m[0] || Math.sign(one) * sx), y);
    else if (axis === 'y') set(x, y + (m[1] || Math.sign(one) * sy));
    else set(x + m[0], y + m[1]);
  };
  const [px, py] = [frame.x(x), frame.y(y)];
  if (!Number.isFinite(px + py)) return null;
  const [cx, cy] = [Math.max(8, Math.min(frame.w - 8, px)), Math.max(8, Math.min(frame.h - 8, py))];
  return (
    <div
      role="slider"
      tabIndex={0}
      data-keyboard-scope=""
      aria-label={name}
      aria-valuenow={axis === 'y' ? y : x}
      aria-valuetext={text ?? (axis === 'y' ? plain(y) : axis === 'x' ? plain(x) : `${plain(x)}, ${plain(y)}`)}
      aria-orientation={axis === 'y' ? 'vertical' : 'horizontal'}
      className="group absolute flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 cursor-grab items-center justify-center outline-none active:cursor-grabbing"
      style={{ left: cx, top: cy, touchAction: 'pinch-zoom' }}
      onKeyDown={key}
      {...drag}
    >
      <span
        className="h-4 w-4 rounded-full border-2 transition-transform group-hover:scale-125 group-focus-visible:scale-125 group-focus-visible:ring-4 group-focus-visible:ring-white/60"
        style={{ background: colour, borderColor: INK.background, boxShadow: `0 0 0 1.5px ${colour}, 0 0 14px ${colour}` }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------ inputs */

/** A text box that hands on only what `check` accepts, and says what is wrong with the rest. */
export function TypeBox({
  label: name,
  value,
  onChange,
  check,
  presets = [],
  className,
  'aria-label': aria,
}: {
  label: React.ReactNode;
  value: string;
  onChange: (source: string) => void;
  /** Null when the text is fine, otherwise what is wrong. */
  check: (source: string) => string | null;
  presets?: readonly (string | { label: string; value: string })[];
  className?: string;
  'aria-label': string;
}) {
  const [text, setText] = useState(value);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    setText(value);
    setError(null);
  }, [value]);
  const commit = (s: string) => {
    setText(s);
    const wrong = check(s);
    setError(wrong);
    if (!wrong) onChange(s);
  };
  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-center gap-2">
        <span className="shrink-0 font-serif text-sm italic text-muted-foreground">{name}</span>
        <input
          value={text}
          onChange={(e) => commit(e.target.value)}
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="off"
          aria-label={aria}
          aria-invalid={!!error}
          className={cn('min-w-0 flex-1 rounded-md border bg-background px-3 py-1.5 font-mono text-base outline-none focus-visible:ring-2 focus-visible:ring-primary/50 sm:text-sm', error && 'border-rose-500/70')}
        />
      </div>
      {error && <p role="status" className="text-xs text-rose-600 dark:text-rose-400">{error}. The picture still shows the last formula that worked.</p>}
      {presets.length > 0 && (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={`Examples for ${aria}`}>
          {presets.map((p) => {
            const [v, l] = typeof p === 'string' ? [p, p] : [p.value, p.label];
            return (
              <ActionButton key={v} primary={v === value} onClick={() => commit(v)} className="h-7 px-2 font-mono text-xs">
                <MathText>{l}</MathText>
              </ActionButton>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** A figure with its label. On a phone long values are set smaller, and lists break between their items. */
export function Stat({ className, value, ...rest }: React.ComponentProps<typeof DemoStat>) {
  const long = typeof value === 'string' ? Math.max(value.length - (value.includes('^') ? 1 : 0), 0) : 0;
  const size = long > 16 ? 'max-sm:[&>div:first-child]:text-sm' : long > 8 ? 'max-sm:[&>div:first-child]:text-base' : '';
  return <DemoStat {...rest} value={typeof value === 'string' ? value.replaceAll(' × ', '\u00a0×\u00a0') : value} className={cn('[&>div:first-child]:whitespace-normal', size, className)} />;
}

/** Long digits that wrap instead of running off the page. */
export function Digits({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={cn('break-all font-mono text-sm leading-relaxed tabular-nums', className)}>{children}</span>;
}
