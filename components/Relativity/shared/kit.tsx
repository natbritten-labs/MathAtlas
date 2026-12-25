'use client';

import React, { useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode, type RefObject } from 'react';
import { DemoCallout as SharedCallout, LabeledSlider as SharedSlider } from '@/components/shared/DemoControls';
import { useDemoField } from '@/components/shared/DemoShare';
import { withMath } from '@/components/shared/MathText';
import { numeric } from '@/lib/share/demo';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { prepareCanvas } from '@/components/Complexity/shared/canvas';
import { clamp, disc, label, line, polyline, useSimLoop as useSharedSimLoop } from '@/components/WavesAndOptics/shared/kit';
import type { Event2 } from '@/lib/relativity/minkowski';

export { Key, Legend, PlayButtons, clamp, disc, drawAxes, drawCurve, fmt, label, line, makePlot, polyline } from '@/components/WavesAndOptics/shared/kit';
export { sci, ticks, percent } from '@/components/QuantumMechanics/shared/kit';

/**
 * Shared pieces for the Relativity demos.
 *
 * Colour code, the same in every lesson:
 *  - the frame at rest, home, the platform:       INK.home (sky)
 *  - whatever moves: the train, the traveller:    INK.mover (fuchsia)
 *  - light:                                       INK.light (yellow)
 *  - matter, mass, gravity:                       INK.mass (orange)
 *  - an exact formula, or Einstein's prediction:  INK.exact (teal), usually dashed
 *  - real measurements:                           INK.data (rose)
 *  - Newton, or the answer before 1905:           INK.old (slate)
 *  - events, and things the reader has placed:    INK.event (white)
 */
export const INK = {
  background: '#0a0a1a',
  grid: 'rgba(148, 163, 184, 0.14)',
  axis: 'rgba(148, 163, 184, 0.5)',
  text: 'rgba(226, 232, 240, 0.92)',
  dim: 'rgba(226, 232, 240, 0.62)',
  home: '#38bdf8',
  homeSoft: 'rgba(56, 189, 248, 0.22)',
  mover: '#e879f9',
  moverSoft: 'rgba(232, 121, 249, 0.22)',
  light: '#fde047',
  lightSoft: 'rgba(253, 224, 71, 0.28)',
  mass: '#fb923c',
  massSoft: 'rgba(251, 146, 60, 0.25)',
  exact: '#2dd4bf',
  exactSoft: 'rgba(45, 212, 191, 0.22)',
  data: '#fb7185',
  dataSoft: 'rgba(251, 113, 133, 0.35)',
  old: '#94a3b8',
  event: '#f8fafc',
};
export const SMALL = '11px ui-sans-serif, system-ui, sans-serif';
export const BOLD = '600 13px ui-sans-serif, system-ui, sans-serif';

/** An animation loop that runs only while `ref` is on screen; the step is never negative. */
export function useSimLoop(frame: (dt: number) => void, running: boolean, ref: RefObject<Element | null>) {
  useSharedSimLoop((dt) => frame(Math.max(0, dt)), running, ref);
}
const calm = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Play state that starts running, unless the reader has asked their system for less motion. */
export function useRunning(start = true): [boolean, (v: boolean) => void] {
  const [running, setRunning] = useState(() => start && !calm());
  return [running, setRunning];
}

/** Scripts such as 10^{−7} typeset inside fragments too. */
function mathInside(node: ReactNode): ReactNode {
  if (Array.isArray(node)) return node.map((c, i) => <React.Fragment key={i}>{mathInside(c)}</React.Fragment>);
  if (React.isValidElement<{ children?: ReactNode }>(node) && node.type === React.Fragment) return mathInside(node.props.children);
  return withMath(node);
}
/** The shared callout, for sentences with computed numbers in them. */
export function Callout({ children, ...props }: ComponentProps<typeof SharedCallout>) {
  return (
    <div aria-live="off">
      <SharedCallout {...props}>{mathInside(children)}</SharedCallout>
    </div>
  );
}

export interface PointerAction<S> {
  start: (x: number, y: number, w: number, h: number) => S | null;
  move: (x: number, y: number, state: S, w: number, h: number) => void;
  end?: (state: S) => void;
}

/**
 * A canvas that fills its column and redraws whenever its parent renders or its box changes size.
 * `overlay` puts ordinary elements (grips, buttons) on top, given the size in CSS pixels. Without a
 * `pointer`, one finger scrolls the page as usual.
 */
export function Stage<S>({
  height,
  draw,
  label: name,
  overlay,
  pointer,
  onKeyDown,
  canvasRef,
}: {
  /** Height for a given width. */
  height: (width: number) => number;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  label: string;
  overlay?: (w: number, h: number) => ReactNode;
  pointer?: PointerAction<S>;
  /** Makes the canvas focusable, for demos driven from the keyboard. */
  onKeyDown?: (e: React.KeyboardEvent) => void;
  canvasRef?: RefObject<HTMLCanvasElement | null>;
}) {
  const box = useRef<HTMLDivElement>(null);
  const own = useRef<HTMLCanvasElement>(null);
  const canvas = canvasRef ?? own;
  const [w, setW] = useState(0);
  const h = Math.round(height(w || 360));
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const read = () => setW(el.clientWidth);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useLayoutEffect(() => {
    const p = canvas.current && prepareCanvas(canvas.current);
    if (!p) return;
    p.ctx.fillStyle = INK.background;
    p.ctx.fillRect(0, 0, p.width, p.height);
    draw(p.ctx, p.width, p.height);
  });
  const at = (e: React.PointerEvent): [number, number] => {
    const r = canvas.current!.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const drag = useSinglePointerDrag<{ s: S }, HTMLCanvasElement>({
    onStart: (e) => {
      const s = pointer?.start(...at(e), w, h) ?? null;
      return s === null ? null : { s };
    },
    onMove: (e, { s }) => pointer?.move(...at(e), s, w, h),
    onEnd: ({ s }) => pointer?.end?.(s),
    onCancel: ({ s }) => pointer?.end?.(s),
  });
  return (
    <div ref={box} className="relative w-full overflow-hidden" style={{ height: h, background: INK.background }}>
      <canvas
        ref={canvas}
        role="img"
        aria-label={name}
        tabIndex={onKeyDown ? 0 : undefined}
        onKeyDown={onKeyDown}
        className="absolute inset-0 block h-full w-full select-none outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70"
        style={{ touchAction: pointer ? 'pinch-zoom' : undefined, cursor: pointer ? 'crosshair' : undefined }}
        {...(pointer ? drag : {})}
      />
      {w > 0 && overlay?.(w, h)}
    </div>
  );
}

/** A round handle at a point of a Stage. Drag it, or move it with the arrow keys. */
export function Grip({ x, y, colour, name, value, onMove, onNudge, size = 16, clear = false }: { x: number; y: number; colour: string; name: string; /** Read out by screen readers. */ value: string; onMove: (x: number, y: number) => void; onNudge: (dx: number, dy: number) => void; size?: number; /** See-through and without a rim, over something drawn on the canvas. */ clear?: boolean }) {
  const drag = useSinglePointerDrag<{ dx: number; dy: number }, HTMLDivElement>({
    onStart: (e) => ({ dx: x - e.clientX, dy: y - e.clientY }),
    onMove: (e, s) => onMove(e.clientX + s.dx, e.clientY + s.dy),
  });
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={name}
      aria-valuenow={0}
      aria-valuetext={value}
      className="absolute flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 cursor-grab items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white active:cursor-grabbing"
      style={{ left: x, top: y, touchAction: 'pinch-zoom' }}
      onKeyDown={(e) => {
        const d = { ArrowUp: [0, 1], ArrowRight: [1, 0], ArrowDown: [0, -1], ArrowLeft: [-1, 0] }[e.key];
        if (!d || e.altKey || e.ctrlKey || e.metaKey) return;
        e.preventDefault();
        const k = e.shiftKey ? 5 : 1;
        onNudge(k * d[0], k * d[1]);
      }}
      {...drag}
    >
      <span aria-hidden className="block rounded-full border-2 shadow" style={{ width: size, height: size, borderColor: clear ? 'transparent' : colour, background: clear ? 'transparent' : 'rgba(10, 10, 26, 0.7)' }} />
    </div>
  );
}

/**
 * The shared slider, held to its own steps. A running animation or a handle can leave a value between two
 * steps, and a link to such a setting would be refused when it is opened.
 */
export function LabeledSlider(props: ComponentProps<typeof SharedSlider>) {
  return <SharedSlider {...props} value={onStep(props.value, props.min, props.max, props.step)} />;
}
export function onStep(value: number, min: number, max: number, step = 1): number {
  const k = Math.min(Math.floor((max - min) / step + 1e-9), Math.max(0, Math.round((value - min) / step)));
  return Number((min + k * step).toFixed(10));
}
/** Puts something dragged on a picture into the demo's share link. Goes after the controls, so that it is restored last. */
export function Keep({ name, value, min, max, onRestore }: { name: string; value: number; min: number; max: number; onRestore: (value: number) => void }) {
  useDemoField(numeric(`drag:${name}`, Number(value.toPrecision(6)), min, max, onRestore));
  return null;
}

/** The same for a point that has to stay within a ring round the middle. */
export function KeepPoint({ name, x, y, min = 0, max, onRestore }: { name: string; x: number; y: number; min?: number; max: number; onRestore: (x: number, y: number) => void }) {
  const far = Math.hypot(x, y);
  const angle = Math.atan2(y, x);
  return (
    <>
      <Keep name={`${name} distance`} value={far} min={min} max={max} onRestore={(r) => onRestore(r * Math.cos(angle), r * Math.sin(angle))} />
      <Keep name={`${name} direction`} value={angle} min={-3.15} max={3.15} onRestore={(a) => onRestore(far * Math.cos(a), far * Math.sin(a))} />
    </>
  );
}

/** Two pictures side by side on a wide screen, stacked on a phone. */
export function Pair({ children }: { children: ReactNode }) {
  return <div className="grid gap-px bg-border md:grid-cols-2">{children}</div>;
}
/** The caption over one picture of a pair. */
export function Panel({ title, tone, children }: { title: ReactNode; tone?: string; children: ReactNode }) {
  return (
    <div className="min-w-0" style={{ background: INK.background }}>
      <p className="px-3 pt-2 text-xs font-medium" style={{ color: tone ?? INK.dim }}>
        {title}
      </p>
      {children}
    </div>
  );
}

/** A spacetime diagram's window: space across, time up, both to the same scale, so light runs at 45°. */
export interface Plane {
  w: number;
  h: number;
  unit: number;
  px: (x: number) => number;
  py: (t: number) => number;
  at: (px: number, py: number) => Event2;
}
export function makePlane(w: number, h: number, unit: number, originX = w / 2, originY = h / 2): Plane {
  return { w, h, unit, px: (x) => originX + x * unit, py: (t) => originY - t * unit, at: (px, py) => ({ x: (px - originX) / unit, t: (originY - py) / unit }) };
}
export function drawPlane(ctx: CanvasRenderingContext2D, p: Plane, { step = 1, labels = true, space = 'space', time = 'time' }: { step?: number; labels?: boolean; space?: string; time?: string } = {}) {
  const lo = p.at(0, p.h);
  const hi = p.at(p.w, 0);
  for (let k = Math.ceil(lo.x / step); k * step <= hi.x; k++) line(ctx, p.px(k * step), 0, p.px(k * step), p.h, k === 0 ? INK.axis : INK.grid);
  for (let k = Math.ceil(lo.t / step); k * step <= hi.t; k++) line(ctx, 0, p.py(k * step), p.w, p.py(k * step), k === 0 ? INK.axis : INK.grid);
  if (labels) {
    label(ctx, `${time} ↑`, clamp(p.px(0) + 8, 4, p.w - 60), 12, INK.dim, 'left', SMALL);
    label(ctx, `${space} →`, p.w - 6, clamp(p.py(0) - 10, 12, p.h - 8), INK.dim, 'right', SMALL);
  }
}
/** The light lines through an event. */
export function drawCone(ctx: CanvasRenderingContext2D, p: Plane, e: Event2, { colour = INK.light, width = 1.2, dash = [5, 4], fill }: { colour?: string; width?: number; dash?: number[]; fill?: string } = {}) {
  const X = p.px(e.x);
  const Y = p.py(e.t);
  const r = p.w + p.h;
  if (fill) {
    ctx.save();
    ctx.fillStyle = fill;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(X, Y);
      ctx.lineTo(X - r, Y + s * r);
      ctx.lineTo(X + r, Y + s * r);
      ctx.fill();
    }
    ctx.restore();
  }
  line(ctx, X - r, Y - r, X + r, Y + r, colour, width, dash);
  line(ctx, X - r, Y + r, X + r, Y - r, colour, width, dash);
}
export function drawWorldline(ctx: CanvasRenderingContext2D, p: Plane, pts: readonly Event2[], colour: string, width = 2.5, dash: number[] = []) {
  polyline(ctx, pts.map((e) => [p.px(e.x), p.py(e.t)] as [number, number]), colour, width, dash);
}
/** An event: a white dot with a dark rim and an optional name. */
export function drawEvent(ctx: CanvasRenderingContext2D, x: number, y: number, name?: string, colour = INK.event, side: 'left' | 'right' = 'right') {
  disc(ctx, x, y, 6, INK.background);
  disc(ctx, x, y, 4.2, colour);
  if (name) label(ctx, name, x + (side === 'right' ? 9 : -9), y - 9, colour, side === 'right' ? 'left' : 'right', BOLD);
}
export function arrow(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, colour: string, width = 2, head = 8) {
  const len = Math.hypot(x1 - x0, y1 - y0);
  if (!(len > 1)) return;
  const ux = (x1 - x0) / len;
  const uy = (y1 - y0) / len;
  const k = Math.min(head, len * 0.6);
  line(ctx, x0, y0, x1 - ux * k * 0.7, y1 - uy * k * 0.7, colour, width);
  ctx.save();
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - ux * k - uy * k * 0.5, y1 - uy * k + ux * k * 0.5);
  ctx.lineTo(x1 - ux * k + uy * k * 0.5, y1 - uy * k - ux * k * 0.5);
  ctx.fill();
  ctx.restore();
}
/** A clock face showing `value` turns. */
export function drawClock(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, turns: number, colour: string) {
  disc(ctx, x, y, r, '#111827');
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.restore();
  const a = 2 * Math.PI * (turns % 1) - Math.PI / 2;
  line(ctx, x, y, x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78, colour, 1.8);
}
