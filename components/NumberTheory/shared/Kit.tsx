'use client';

import React, { useRef } from 'react';
import { panZoomKey, useWheelZoom } from '@/hooks/useWheelZoom';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { ActionButton } from '@/components/shared/DemoControls';
import { withMath } from '@/components/shared/MathText';
import { useCanvas } from '@/components/Complexity/shared/canvas';
import { INK } from './palette';

export { Board, Key, Panels, TextField, plural } from '@/components/Codes/shared/Kit';
export { PixelSvg, linear, niceTicks, tickText, useLoop, useWidth } from '@/components/CollatzConjecture/shared/chart';
export { Axes } from '@/components/Codes/shared/Kit';
export { useStill } from '@/components/Fractals/shared/kit';

export const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
export const count = (n: number): string => n.toLocaleString('en-US');
/** "2, 3 and 5" */
export const list = (names: readonly (string | number)[], word = 'and'): string => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} ${word} ${names[names.length - 1]}`);

export interface Press { x: number; y: number; w: number; h: number; /** Movement since the last event. */ dx: number; dy: number }

/**
 * A canvas that fills its width, sharp on any screen. Dragging, the wheel and the arrow keys are
 * optional; one finger drags and two still zoom the page.
 */
export function Stage({ height, label, draw, deps, onDrag, onNudge, onZoom, onRelease, cursor = 'crosshair' }: {
  /** Pixels, or CSS such as "min(100vw, 460px)" built from the ratio. */
  height: number | string;
  label: string;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  deps: unknown[];
  /** `first` is true for the press that starts a drag. */
  onDrag?: (p: Press, first: boolean) => void;
  onRelease?: () => void;
  /** Steps right and up from the arrow keys. */
  onNudge?: (right: number, up: number) => void;
  /** Magnification about a point. Return false at a limit. */
  onZoom?: (factor: number, x: number, y: number, w: number, h: number) => boolean;
  cursor?: string;
}) {
  const canvas = useCanvas(draw, deps);
  const box = useRef<HTMLDivElement>(null);
  const last = useRef<[number, number]>([0, 0]);
  const size = () => [canvas.current?.clientWidth || 600, canvas.current?.clientHeight || 400] as const;
  useWheelZoom(box, (e) => { const [w, h] = size(); return onZoom?.(e.factor, e.x, e.y, w, h) ?? false; }, { enabled: !!onZoom });
  const send = (e: React.PointerEvent<HTMLCanvasElement>, first: boolean) => {
    const r = e.currentTarget.getBoundingClientRect();
    const [x, y] = [e.clientX - r.left, e.clientY - r.top];
    if (first) last.current = [x, y];
    onDrag?.({ x, y, w: r.width || 1, h: r.height || 1, dx: x - last.current[0], dy: y - last.current[1] }, first);
    last.current = [x, y];
  };
  const drag = useSinglePointerDrag<true>({ onStart: (e) => { send(e, true); return true; }, onMove: (e) => send(e, false), onEnd: onRelease, onCancel: onRelease });
  const live = !!(onDrag || onNudge || onZoom);
  return (
    <div ref={box} className="w-full">
      <canvas
        ref={canvas}
        role={live ? 'application' : 'img'}
        aria-label={live ? `${label} ${onZoom ? 'Drag to move, plus and minus to zoom, arrow keys to pan.' : 'Drag, or use the arrow keys.'}` : label}
        tabIndex={live ? 0 : undefined}
        data-keyboard-scope={live || undefined}
        className={live ? 'block w-full rounded focus-visible:outline-2 focus-visible:outline-yellow-300' : 'block w-full'}
        style={{ height, touchAction: onDrag ? 'pinch-zoom' : undefined, cursor: onDrag ? cursor : undefined }}
        onKeyDown={live ? (e) => {
          const act = panZoomKey(e);
          if (!act) return;
          const [w, h] = size();
          if ('zoom' in act) {
            if (!onZoom) return;
            onZoom(act.zoom > 0 ? 1.4 : 1 / 1.4, w / 2, h / 2, w, h);
          } else {
            if (!onNudge) return;
            onNudge(act.pan[0], act.pan[1]);
          }
          e.preventDefault();
        } : undefined}
        {...(onDrag ? drag : {})}
      />
    </div>
  );
}

/** Plus and minus buttons for a stage that zooms. */
export function ZoomButtons({ onZoom, onReset }: { onZoom: (factor: number) => void; onReset?: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <ActionButton onClick={() => onZoom(1.6)} aria-label="Zoom in">Zoom in</ActionButton>
      <ActionButton onClick={() => onZoom(1 / 1.6)} aria-label="Zoom out">Zoom out</ActionButton>
      {onReset && <ActionButton onClick={onReset}>Whole view</ActionButton>}
    </div>
  );
}

export const FONT = (size: number, weight = 500): string => `${weight} ${size}px ui-sans-serif, system-ui, sans-serif`;
export const MONO = (size: number, weight = 600): string => `${weight} ${size}px ui-monospace, SFMono-Regular, Menlo, monospace`;

export function text(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, { colour = INK.text, size = 12, align = 'center', base = 'middle', mono = false, halo = false }: { colour?: string; size?: number; align?: CanvasTextAlign; base?: CanvasTextBaseline; mono?: boolean; halo?: boolean } = {}) {
  ctx.font = mono ? MONO(size) : FONT(size);
  ctx.textAlign = align;
  ctx.textBaseline = base;
  if (halo) {
    ctx.strokeStyle = INK.background;
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.strokeText(s, x, y);
  }
  ctx.fillStyle = colour;
  ctx.fillText(s, x, y);
}

export function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, colour: string, ring?: string) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, 2 * Math.PI);
  ctx.fillStyle = colour;
  ctx.fill();
  if (ring) {
    ctx.strokeStyle = ring;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

export function segment(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, colour: string, width = 1, dash: number[] = []) {
  ctx.beginPath();
  ctx.setLineDash(dash);
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.setLineDash([]);
}

/** A big readout inside a board: a short name over a value. */
export function Caption({ children }: { children: React.ReactNode }) {
  return <p className="text-xs" style={{ color: INK.dim }}>{withMath(children)}</p>;
}

export function Reading({ name, children, colour = INK.text }: { name: React.ReactNode; children: React.ReactNode; colour?: string }) {
  return (
    <div className="min-w-0">
      <div className="text-[11px] leading-tight" style={{ color: INK.dim }}>{withMath(name)}</div>
      <div className="font-mono text-base font-semibold tabular-nums [overflow-wrap:anywhere]" style={{ color: colour }}>{withMath(children)}</div>
    </div>
  );
}

export function Readings({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">{children}</div>;
}

/** A prime factorisation such as 2³ · 7, set with real superscripts. */
export function Factors({ of, colour = INK.prime }: { of: readonly { p: number | bigint; e: number }[]; colour?: string }) {
  if (!of.length) return <>1</>;
  return (
    <span style={{ color: colour }}>
      {of.map(({ p, e }, i) => (
        <React.Fragment key={i}>{i > 0 && ' · '}{p.toLocaleString('en-US')}{e > 1 && <sup>{e}</sup>}</React.Fragment>
      ))}
    </span>
  );
}
