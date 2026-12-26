'use client';

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { prepareCanvas } from '@/components/Complexity/shared/canvas';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { newField, type Dab, type Field, type Rule } from '@/lib/pdes/field';
import { cpuEngine, gpuEngine, type Engine, type Look } from './fieldEngine';
import { holdsStill, INK, useSimLoop } from './kit';

/** Longest that one frame may calculate on the processor, in milliseconds. */
const BUDGET = 13;

export interface FieldHandle {
  engine: Engine | null;
  /** Steps taken since the last reset. */
  steps: number;
  reset: () => void;
  redraw: () => void;
  /** Take steps at once, for “skip ahead”. */
  advance: (n: number) => void;
}
export const newHandle = (): FieldHandle => ({ engine: null, steps: 0, reset() {}, redraw() {}, advance() {} });

export interface FieldViewProps {
  rule: Rule;
  look: Look;
  /** Up to four numbers that the look may use. */
  options?: readonly number[];
  nx: number;
  ny: number;
  /** Fills a new field; called on every reset. */
  setup: (f: Field) => void;
  /** Start again when this changes. */
  resetKey?: string;
  /** The numbers of the rule, or a function of the step for rules that change in time. */
  params: readonly number[] | ((step: number) => readonly number[]);
  running: boolean;
  /** Steps a second, and the most in one frame. */
  speed: number;
  most?: number;
  /** Steps to take at once after every start for readers who have asked for less motion, so that a paused picture has something to show. */
  still?: number;
  /** What a stroke of the brush does, in cells. */
  brush?: (from: [number, number], to: [number, number], first: boolean) => Dab | readonly Dab[] | null;
  /** Called when a stroke ends. */
  onStroke?: () => void;
  /** After every frame that took steps. */
  onFrame?: (h: FieldHandle, dt: number) => void;
  /** Drawn on top, whenever the parent renders or a frame passes. One cell is `cell` pixels wide. */
  overlay?: (ctx: CanvasRenderingContext2D, w: number, h: number, cell: number) => void;
  handle: RefObject<FieldHandle>;
  label: string;
  children?: React.ReactNode;
}

/**
 * A square grid on which an equation runs, on the graphics card where that is possible and trusted, otherwise on the processor.
 * The reader paints on it with a mouse, a finger, or the arrow keys and Space.
 */
export function FieldView(props: FieldViewProps) {
  const { rule, nx, ny, resetKey = '', running, speed, handle, label } = props;
  const latest = useRef(props);
  latest.current = props;
  const box = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLCanvasElement>(null);
  const [kind, setKind] = useState<Engine['kind'] | null>(null);
  const [broken, setBroken] = useState(false);
  const cursor = useRef<[number, number] | null>(null);
  const owed = useRef(0);
  const share = useRef(1);

  const redraw = useCallback(() => {
    const { look, options = [], overlay } = latest.current;
    handle.current.engine?.draw(look, options);
    const p = top.current && prepareCanvas(top.current);
    if (!p) return;
    p.ctx.clearRect(0, 0, p.width, p.height);
    const cell = p.width / latest.current.nx;
    overlay?.(p.ctx, p.width, p.height, cell);
    if (cursor.current) {
      p.ctx.strokeStyle = '#ffffff';
      p.ctx.lineWidth = 2;
      p.ctx.strokeRect((cursor.current[0] + 0.5) * cell - 7, (cursor.current[1] + 0.5) * cell - 7, 14, 14);
    }
  }, [handle]);

  const steps = useCallback(
    (n: number, budget: number) => {
      const h = handle.current;
      const e = h.engine;
      if (!e) return 0;
      const { params } = latest.current;
      const until = performance.now() + budget;
      const chunk = typeof params === 'function' ? 1 : e.kind === 'processor' ? 1 : 64;
      let done = 0;
      while (done < n && (done === 0 || e.kind === 'graphics card' || performance.now() < until)) {
        const k = Math.min(chunk, n - done);
        e.step(typeof params === 'function' ? params(h.steps) : params, k);
        h.steps += k;
        done += k;
      }
      return done;
    },
    [handle],
  );

  useLayoutEffect(() => {
    const el = host.current;
    if (!el) return;
    const make = () => {
      const c = document.createElement('canvas');
      c.className = 'absolute inset-0 block h-full w-full';
      const scale = Math.min(2, window.devicePixelRatio || 1);
      c.width = Math.max(1, Math.round((el.clientWidth || 360) * scale));
      c.height = Math.max(1, Math.round((c.width * ny) / nx));
      el.appendChild(c);
      return c;
    };
    let canvas = make();
    let engine = broken ? null : gpuEngine(canvas, rule, nx, ny, () => setBroken(true));
    if (!engine) {
      canvas.remove();
      canvas = make();
      engine = cpuEngine(canvas, rule, nx, ny);
    }
    const h = handle.current;
    h.engine = engine;
    h.redraw = redraw;
    h.reset = () => {
      const f = newField(nx, ny);
      latest.current.setup(f);
      engine.load(f);
      h.steps = 0;
      owed.current = 0;
      if (latest.current.still && holdsStill()) {
        steps(latest.current.still, 400);
        latest.current.onFrame?.(h, 1);
      }
      redraw();
    };
    h.advance = (n) => {
      steps(n, 400);
      redraw();
    };
    setKind(engine.kind);
    h.reset();
    const ro = new ResizeObserver(() => {
      const scale = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.round(el.clientWidth * scale);
      if (!w || w === canvas.width) return;
      canvas.width = w;
      canvas.height = Math.round((w * ny) / nx);
      redraw();
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      h.engine = null;
      engine.close();
      canvas.remove();
    };
  }, [rule, nx, ny, broken, handle, redraw, steps]);

  const first = useRef(true);
  useEffect(() => {
    if (first.current) first.current = false;
    else handle.current.reset();
  }, [resetKey, handle]);
  useEffect(redraw);

  useSimLoop(
    (dt) => {
      const h = handle.current;
      if (!h.engine) return;
      // Where frames come slowly, ask for less.
      share.current = Math.max(0.1, Math.min(1, share.current * (dt > 0.045 ? 0.85 : 1.03)));
      owed.current = Math.min(owed.current + Math.min(dt, 0.05) * speed * share.current, latest.current.most ?? 64);
      const n = Math.floor(owed.current);
      if (!n) return;
      owed.current -= n;
      steps(n, BUDGET);
      latest.current.onFrame?.(h, dt);
      redraw();
    },
    running,
    box,
  );

  const paint = (from: [number, number], to: [number, number], start: boolean) => {
    const d = latest.current.brush?.(from, to, start);
    if (!d) return;
    for (const one of Array.isArray(d) ? (d as readonly Dab[]) : [d as Dab]) handle.current.engine?.dab(one);
    redraw();
  };
  const at = (e: React.PointerEvent): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - r.left) / (r.width || 1)) * nx - 0.5, ((e.clientY - r.top) / (r.height || 1)) * ny - 0.5];
  };
  const drag = useSinglePointerDrag<{ last: [number, number] }>({
    onStart: (e) => {
      if (!latest.current.brush) return null;
      cursor.current = null;
      const p = at(e);
      paint(p, p, true);
      return { last: p };
    },
    onMove: (e, s) => {
      const p = at(e);
      paint(s.last, p, false);
      s.last = p;
    },
    onEnd: () => latest.current.onStroke?.(),
    onCancel: () => latest.current.onStroke?.(),
  });
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    const here = cursor.current ?? [Math.round(nx / 2), Math.round(ny / 2)];
    if (move) {
      const k = Math.max(1, Math.round(nx / 60)) * (e.shiftKey ? 4 : 1);
      cursor.current = [Math.max(0, Math.min(nx - 1, here[0] + k * move[0])), Math.max(0, Math.min(ny - 1, here[1] + k * move[1]))];
      redraw();
    } else if (e.key === ' ' || e.key === 'Enter') {
      cursor.current = here as [number, number];
      paint(cursor.current, cursor.current, !e.repeat);
      latest.current.onStroke?.();
    } else return;
    e.preventDefault();
  };
  const paints = !!props.brush;
  return (
    <div ref={box} className="relative w-full overflow-hidden" style={{ aspectRatio: `${nx} / ${ny}`, background: INK.background }}>
      <div ref={host} className="absolute inset-0" />
      <canvas
        ref={top}
        role={paints ? 'application' : 'img'}
        aria-label={paints ? `${label}. Paint with the pointer, or move the cursor with the arrow keys and press Space.` : label}
        tabIndex={paints ? 0 : undefined}
        data-keyboard-scope={paints ? '' : undefined}
        className="absolute inset-0 block h-full w-full select-none outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70"
        style={{ touchAction: paints ? 'pinch-zoom' : undefined, cursor: paints ? 'crosshair' : undefined }}
        {...(paints
          ? {
              ...drag,
              onKeyDown,
              onBlur: () => {
                cursor.current = null;
                redraw();
              },
            }
          : {})}
      />
      {props.children}
      {kind === 'processor' && (
        <span className="pointer-events-none absolute bottom-1 right-2 text-[10px] text-white/60">without the graphics card, slower</span>
      )}
    </div>
  );
}
