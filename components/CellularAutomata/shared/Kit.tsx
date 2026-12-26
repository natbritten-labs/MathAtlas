'use client';

import React, { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { disc, drawAxes, drawCurve, label, makePlot, useCanvas, useSimLoop, type Box } from '@/components/Fractals/shared/kit';
import { blankImage } from '@/components/Fractals/shared/image';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';

export { CanvasBox, Key, Legend, PlayButtons, clamp, count, disc, label, line, several, useCanvas, useSimLoop, useStill } from '@/components/Fractals/shared/kit';
export { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
export { useWidth, WRAP_STAT } from '@/components/CollatzConjecture/shared/chart';

/**
 * Shared pieces for the Cellular Automata demos.
 *
 * Colour code, the same in every lesson:
 *  - a live cell, a grain, the thing being watched:  INK.live (amber, the module accent)
 *  - a second kind of cell, or a comparison:         INK.other (sky)
 *  - a cell about to die, damage, a jam:             INK.warn (rose)
 *  - walls, bodies, things that do not change:       INK.wall (slate)
 *  - an exact value:                                 INK.exact (pale), dashed
 */
export const INK = {
  background: '#0a0a1a',
  grid: 'rgba(148, 163, 184, 0.16)',
  text: 'rgba(226, 232, 240, 0.9)',
  dim: 'rgba(226, 232, 240, 0.65)',
  live: '#fbbf24',
  liveSoft: 'rgba(251, 191, 36, 0.3)',
  other: '#38bdf8',
  warn: '#fb7185',
  third: '#a78bfa',
  fourth: '#2dd4bf',
  wall: '#64748b',
  exact: '#e2e8f0',
};
export type Rgb = readonly [number, number, number];
export const rgb = (hex: string): Rgb => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
export const GROUND: Rgb = [16, 16, 38];
/** For readouts such as 4.5%. */
export const share = (v: number, digits = 0) => `${(100 * v).toFixed(digits)}%`;

/** Whether the demo has the width of a desk screen; phones get squarer grids so that cells stay visible. */
export function useWide(limit = 640): boolean {
  const [wide, setWide] = useState(() => typeof window === 'undefined' || window.innerWidth >= limit);
  useEffect(() => {
    const read = () => setWide(window.innerWidth >= limit);
    read();
    window.addEventListener('resize', read);
    return () => window.removeEventListener('resize', read);
  }, [limit]);
  return wide;
}
/** Redraw counter for simulations held in refs. */
export function useTick(): [number, () => void] {
  const [tick, set] = useState(0);
  return [tick, useCallback(() => set((t) => (t + 1) % 1e9), [])];
}
/** Calls `step` a given number of times a second while running and on screen, at most `most` times per frame, then `after` once. */
export function useStepper(perSecond: number, running: boolean, ref: RefObject<Element | null>, step: () => void, after: () => void, most = 400): void {
  const owed = useRef(0);
  useSimLoop(
    (dt) => {
      owed.current += dt * perSecond;
      const n = Math.min(most, Math.floor(owed.current));
      if (!n) return;
      owed.current = Math.min(1, owed.current - n);
      for (let i = 0; i < n; i++) step();
      after();
    },
    running,
    ref,
  );
}

/** Paints an array of colours, one per cell, crisp at any size. */
export function drawCells(ctx: CanvasRenderingContext2D, width: number, height: number, colour: (i: number, data: Uint8ClampedArray, at: number) => void, box: { x: number; y: number; w: number; h: number }, smooth = false): void {
  const img = blankImage(width, height);
  if (!img) return;
  for (let i = 0, at = 0; i < width * height; i++, at += 4) {
    img.data[at + 3] = 255;
    colour(i, img.data, at);
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const c = canvas.getContext('2d');
  if (!c) return;
  c.putImageData(img, 0, 0);
  ctx.imageSmoothingEnabled = smooth;
  ctx.drawImage(canvas, box.x, box.y, box.w, box.h);
  ctx.imageSmoothingEnabled = true;
}

export interface CellBoardProps {
  width: number;
  height: number;
  /** The state of every cell, read at drawing time. */
  read: () => ArrayLike<number>;
  /** One colour per state, or a function writing red, green and blue. */
  colours: readonly Rgb[] | ((state: number, data: Uint8ClampedArray, at: number, i: number) => void);
  /** Anything that changes when the board has to be drawn again. */
  redraw: unknown;
  label: string;
  /** Called for every cell the pointer passes over; `first` on the cell where the stroke begins. */
  onPaint?: (x: number, y: number, first: boolean) => void;
  overlay?: (ctx: CanvasRenderingContext2D, cell: number, width: number, height: number) => void;
  smooth?: boolean;
  boxRef?: RefObject<HTMLDivElement | null>;
}
/**
 * A board that fills the width it is given. With `onPaint` it can be drawn on with a mouse, a finger or the keyboard: the arrow
 * keys move a cursor, and Space or Enter paints under it.
 */
export function CellBoard({ width, height, read, colours, redraw, label: name, onPaint, overlay, smooth = false, boxRef }: CellBoardProps) {
  const [cursor, setCursor] = useState<[number, number] | null>(null);
  const ref = useCanvas(
    (ctx, w, h) => {
      const cells = read();
      const cell = w / width;
      drawCells(ctx, width, height, typeof colours === 'function' ? (i, data, at) => colours(cells[i], data, at, i) : (i, data, at) => {
        const c = colours[cells[i]] ?? GROUND;
        data[at] = c[0];
        data[at + 1] = c[1];
        data[at + 2] = c[2];
      }, { x: 0, y: 0, w, h }, smooth);
      if (cell >= 7) {
        ctx.strokeStyle = INK.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = 1; x < width; x++) {
          ctx.moveTo(x * cell, 0);
          ctx.lineTo(x * cell, h);
        }
        for (let y = 1; y < height; y++) {
          ctx.moveTo(0, y * cell);
          ctx.lineTo(w, y * cell);
        }
        ctx.stroke();
      }
      overlay?.(ctx, cell, w, h);
      if (cursor) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.strokeRect(cursor[0] * cell - 1, cursor[1] * cell - 1, cell + 2, cell + 2);
      }
    },
    [redraw, cursor, width, height],
  );
  const at = (e: { clientX: number; clientY: number; currentTarget: Element }): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect();
    return [Math.floor(((e.clientX - r.left) / (r.width || 1)) * width), Math.floor(((e.clientY - r.top) / (r.height || 1)) * height)];
  };
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < width && y < height;
  const drag = useSinglePointerDrag<{ x: number; y: number }>({
    onStart: (e) => {
      if (!onPaint) return null;
      const [x, y] = at(e);
      if (!inside(x, y)) return null;
      setCursor(null);
      onPaint(x, y, true);
      return { x, y };
    },
    onMove: (e, last) => {
      const [x, y] = at(e);
      const n = Math.max(Math.abs(x - last.x), Math.abs(y - last.y));
      for (let k = 1; k <= n; k++) {
        const [a, b] = [Math.round(last.x + ((x - last.x) * k) / n), Math.round(last.y + ((y - last.y) * k) / n)];
        if (inside(a, b)) onPaint?.(a, b, false);
      }
      last.x = x;
      last.y = y;
    },
  });
  const onKeyDown = (e: React.KeyboardEvent) => {
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    const [x, y] = cursor ?? [width >> 1, height >> 1];
    if (move) setCursor([Math.max(0, Math.min(width - 1, x + move[0])), Math.max(0, Math.min(height - 1, y + move[1]))]);
    else if (e.key === ' ' || e.key === 'Enter') {
      setCursor([x, y]);
      onPaint?.(x, y, true);
    } else return;
    e.preventDefault();
  };
  return (
    <div ref={boxRef} style={{ background: INK.background }}>
      <canvas
        ref={ref}
        role={onPaint ? 'application' : 'img'}
        aria-label={name}
        tabIndex={onPaint ? 0 : undefined}
        className="block w-full outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
        style={{ aspectRatio: `${width} / ${height}`, touchAction: onPaint ? 'pinch-zoom' : undefined, cursor: onPaint ? 'crosshair' : undefined }}
        {...(onPaint ? { ...drag, onKeyDown, onBlur: () => setCursor(null) } : {})}
      />
    </div>
  );
}

export interface Series {
  points: readonly (readonly [number, number])[];
  colour: string;
  /** Joined by a line, or drawn as dots. */
  dots?: boolean;
  dash?: number[];
  width?: number;
}
const power = (v: number) => {
  const p = 10 ** v;
  return p >= 1 && p < 1e4 ? String(+p.toPrecision(2)) : p < 1 && p >= 0.001 ? String(+p.toPrecision(1)) : p >= 1e4 && p < 1e6 ? `${+(p / 1000).toPrecision(2)}k` : p >= 1e6 && p < 1e9 ? `${+(p / 1e6).toPrecision(2)}M` : `1e${v}`;
};
const steps = (lo: number, hi: number, about: number) => {
  const raw = (hi - lo) / about;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const s = [1, 2, 5, 10].map((m) => m * mag).find((v) => v >= raw * 0.999)!;
  const out: number[] = [];
  for (let v = Math.ceil(lo / s - 1e-9) * s; v <= hi + s * 1e-6; v += s) out.push(+v.toPrecision(12));
  return out;
};
/** A line or dot chart with the name of the vertical axis above it. On a logarithmic axis the ticks are powers of ten. */
export function Chart({ series, x, y, xName, yName, label: name, logX = false, logY = false, height = 230, mark, fmtX, fmtY, redraw }: { series: readonly Series[]; x: [number, number]; y: [number, number]; xName: string; yName: string; label: string; logX?: boolean; logY?: boolean; height?: number; mark?: { x: number; says?: string }; fmtX?: (v: number) => string; fmtY?: (v: number) => string; redraw?: unknown }) {
  const lx = (v: number) => (logX ? Math.log10(v) : v);
  const ly = (v: number) => (logY ? Math.log10(v) : v);
  const ref = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [lx(x[0]), lx(x[1])], [ly(y[0]), ly(y[1])], { left: 50, right: 14, top: 26, bottom: 40 });
      const ticks = (lo: number, hi: number, log: boolean, about: number) => (log ? steps(Math.ceil(lo - 1e-9), Math.floor(hi + 1e-9) || Math.ceil(lo) + 1, about).filter((v) => Number.isInteger(v)) : steps(lo, hi, about));
      drawAxes(ctx, plot, ticks(lx(x[0]), lx(x[1]), logX, w < 480 ? 4 : 7), ticks(ly(y[0]), ly(y[1]), logY, 4), { xLabel: xName, fmtX: fmtX ?? (logX ? power : undefined), fmtY: fmtY ?? (logY ? power : undefined) });
      label(ctx, yName, 6, 12, INK.text);
      for (const s of series) {
        const pts = s.points.map(([a, b]): [number, number] => [lx(a), ly(b)]);
        if (!s.dots) drawCurve(ctx, plot, pts, s.colour, s.width ?? 2, s.dash);
        else for (const [a, b] of pts) if (Number.isFinite(a) && Number.isFinite(b) && plot.y(b) >= plot.top - 2 && plot.y(b) <= plot.top + plot.height + 2) disc(ctx, plot.x(a), plot.y(b), s.width ?? 3, s.colour);
      }
      if (mark) {
        const px = plot.x(lx(mark.x));
        ctx.strokeStyle = INK.exact;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(px, plot.top);
        ctx.lineTo(px, plot.top + plot.height);
        ctx.stroke();
        ctx.setLineDash([]);
        if (mark.says) label(ctx, mark.says, px + (px > w * 0.6 ? -6 : 6), plot.top + 12, INK.exact, px > w * 0.6 ? 'right' : 'left');
      }
    },
    [series, x[0], x[1], y[0], y[1], mark?.x, mark?.says, redraw],
  );
  return (
    <div style={{ background: INK.background }}>
      <canvas ref={ref} role="img" aria-label={name} className="block w-full" style={{ height }} />
    </div>
  );
}
export type { Box };

/** A coloured square with a name, for keys to cell colours. */
export function Swatch({ colour, children }: { colour: string; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden className="inline-block h-3 w-3 rounded-sm border border-white/20" style={{ background: colour }} />
      <span>{children}</span>
    </span>
  );
}
/** Four numbers in a row, two by two on a phone. */
export function Stats({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{children}</div>;
}
