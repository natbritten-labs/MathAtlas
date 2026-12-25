'use client';

import React, { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { cn } from '@/lib/utils';
import { panZoomKey, useWheelZoom } from '@/hooks/useWheelZoom';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { INK, clamp, cssPoint, useStill } from './kit';
import { painter, type Net, type Painter, type View } from './netPainter';

export interface NetPen {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  x: (v: number) => number;
  y: (v: number) => number;
  /** Positions of points of the plane instead of vertices. */
  px: (x: number) => number;
  py: (y: number) => number;
  scale: number;
}

const boundsOf = ({ n, x, y }: Net) => {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (let v = 0; v < n; v++) {
    x0 = Math.min(x0, x[v]);
    x1 = Math.max(x1, x[v]);
    y0 = Math.min(y0, y[v]);
    y1 = Math.max(y1, y[v]);
  }
  return n ? { x0, y0, x1, y1 } : { x0: -1, y0: -1, x1: 1, y1: 1 };
};

/**
 * A large network to pan, zoom and pick from. `version` changes when the arrays do. While `moving`, `onFrame`
 * runs before every picture, and until the reader takes hold of the view it follows the network. With reduced motion
 * the pictures are a second apart, except while a vertex is dragged.
 */
export function NetworkView({
  net,
  version,
  moving = false,
  onFrame,
  over,
  onVertex,
  onGrab,
  className,
  label,
  fitKey = '',
  home,
}: {
  net: Net;
  version: unknown;
  moving?: boolean;
  /** May say that nothing is `fresh`, and then nothing is drawn. */
  onFrame?: (dt: number) => void | { fresh: boolean };
  over?: (pen: NetPen) => void;
  onVertex?: (v: number) => void;
  /** When given, vertices can be dragged; called with a place, and with null on letting go. */
  onGrab?: (v: number, to: { x: number; y: number } | null) => void;
  className?: string;
  label: string;
  /** The view is set afresh when this changes. */
  fitKey?: string;
  /** What to fit at first, instead of the whole network. */
  home?: { x0: number; y0: number; x1: number; y1: number };
}) {
  const box = useRef<HTMLDivElement>(null);
  const base = useRef<HTMLCanvasElement>(null);
  const top = useRef<HTMLCanvasElement>(null);
  const view = useRef<View | null>(null);
  const taken = useRef(false);
  const least = useRef(1);
  const paint = useRef<Painter | null>(null);
  const latest = useRef({ net, over, onFrame, home });
  latest.current = { net, over, onFrame, home };
  const [failed, setFailed] = useState(false);
  const still = useStill();
  const pulling = useRef(false);
  /** Pictures left in which the view glides back to the whole network after a pull. */
  const gliding = useRef(0);
  /** Whether something changed since the last picture, and when that was. */
  const due = useRef(true);
  const drawn = useRef(0);

  const draw = useCallback(() => {
    const [a, b] = [base.current, top.current];
    if (!a || !b || !a.clientWidth) return;
    const [w, h] = [a.clientWidth, a.clientHeight];
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    for (const c of [a, b]) {
      if (c.width !== Math.round(w * ratio) || c.height !== Math.round(h * ratio)) {
        c.width = Math.round(w * ratio);
        c.height = Math.round(h * ratio);
      }
    }
    paint.current ??= painter(a);
    if (!paint.current) return setFailed(true);
    const now = latest.current;
    const { x0, y0, x1, y1 } = now.home ?? boundsOf(now.net);
    const fit = { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, scale: Math.min((w - 28) / (x1 - x0 || 1), (h - 28) / (y1 - y0 || 1)) };
    least.current = fit.scale;
    const old = view.current;
    // The view keeps still while a vertex is pulled, so that the vertex stays under the finger.
    if (!old || (!taken.current && !pulling.current)) {
      const t = old && gliding.current > 0 ? 0.12 : 1;
      gliding.current--;
      view.current = old ? { cx: old.cx + t * (fit.cx - old.cx), cy: old.cy + t * (fit.cy - old.cy), scale: old.scale + t * (fit.scale - old.scale) } : fit;
    }
    const v = view.current!;
    paint.current(now.net, v, w, h, ratio);
    const ctx = b.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const [px, py] = [(x: number) => w / 2 + (x - v.cx) * v.scale, (y: number) => h / 2 + (y - v.cy) * v.scale];
    now.over?.({ ctx, width: w, height: h, x: (k) => px(now.net.x[k]), y: (k) => py(now.net.y[k]), px, py, scale: v.scale });
  }, []);

  useEffect(() => {
    taken.current = false;
    gliding.current = 0;
    draw();
  }, [fitKey, draw]);
  useEffect(() => draw(), [net, version, over, draw]);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => draw());
    ro.observe(el);
    // After a lost graphics context everything on the card has to be made again.
    const canvas = base.current;
    const lost = (e: Event) => e.preventDefault();
    const back = () => {
      paint.current = null;
      draw();
    };
    canvas?.addEventListener('webglcontextlost', lost);
    canvas?.addEventListener('webglcontextrestored', back);
    return () => {
      ro.disconnect();
      canvas?.removeEventListener('webglcontextlost', lost);
      canvas?.removeEventListener('webglcontextrestored', back);
    };
  }, [draw]);
  useNetLoop((dt) => {
    const said = latest.current.onFrame?.(dt);
    if (said && !said.fresh) {
      if (!due.current) return;
    } else due.current = true;
    const now = performance.now();
    if (still && !pulling.current && now - drawn.current < 1000) return;
    drawn.current = now;
    due.current = false;
    draw();
  }, moving, box);

  const zoom = (factor: number, x?: number, y?: number) => {
    const [el, v] = [top.current, view.current];
    if (!el || !v) return false;
    const scale = clamp(v.scale * factor, least.current * 0.8, least.current * 60);
    if (Math.abs(scale - v.scale) < 1e-12) return false;
    const [ox, oy] = [(x ?? el.clientWidth / 2) - el.clientWidth / 2, (y ?? el.clientHeight / 2) - el.clientHeight / 2];
    view.current = { cx: v.cx + ox / v.scale - ox / scale, cy: v.cy + oy / v.scale - oy / scale, scale };
    taken.current = true;
    draw();
    return true;
  };
  const pan = (dx: number, dy: number) => {
    const v = view.current;
    if (!v) return;
    view.current = { ...v, cx: v.cx - dx / v.scale, cy: v.cy - dy / v.scale };
    taken.current = true;
    draw();
  };
  useWheelZoom(top, (e) => zoom(e.factor, e.x, e.y));

  const pick = (x: number, y: number, reach: number) => {
    const [el, v] = [top.current, view.current];
    if (!el || !v) return -1;
    let [best, near] = [-1, reach];
    for (let k = 0; k < net.n; k++) {
      if (!net.colour[4 * k + 3]) continue;
      const d = Math.hypot(el.clientWidth / 2 + (net.x[k] - v.cx) * v.scale - x, el.clientHeight / 2 + (net.y[k] - v.cy) * v.scale - y) - Math.min(net.size[k], 10);
      if (d < near) [best, near] = [k, d];
    }
    return best;
  };
  const place = (x: number, y: number) => {
    const [el, v] = [top.current!, view.current!];
    return { x: v.cx + (x - el.clientWidth / 2) / v.scale, y: v.cy + (y - el.clientHeight / 2) / v.scale };
  };
  const letGo = () => {
    if (pulling.current && !still) gliding.current = 45;
    pulling.current = false;
  };
  const drag = useSinglePointerDrag<{ x: number; y: number; moved: boolean; v: number }>({
    onStart: (e) => {
      const [x, y] = cssPoint(e);
      return { x, y, moved: false, v: onGrab ? pick(x, y, 14) : -1 };
    },
    onMove: (e, s) => {
      const [x, y] = cssPoint(e);
      if (!s.moved && Math.hypot(x - s.x, y - s.y) < 5) return;
      if (s.v >= 0) {
        pulling.current = true;
        onGrab?.(s.v, place(x, y));
        if (!moving) draw();
      } else pan(x - s.x, y - s.y);
      [s.x, s.y, s.moved] = [x, y, true];
    },
    onEnd: (s) => {
      letGo();
      if (s.moved && s.v >= 0) onGrab?.(s.v, null);
      if (s.moved) return;
      const v = pick(s.x, s.y, 16);
      if (v >= 0) onVertex?.(v);
    },
    onCancel: (s) => {
      letGo();
      if (s.v >= 0 && s.moved) onGrab?.(s.v, null);
    },
  });
  const button = 'flex h-9 w-9 items-center justify-center rounded-md border border-white/20 bg-[#0a0a1a]/75 text-white hover:bg-[#0a0a1a] focus-visible:outline-2 focus-visible:outline-white';
  return (
    <div ref={box} className={cn('relative h-[380px] w-full overflow-hidden sm:h-[500px]', className)} style={{ background: INK.background }}>
      <canvas ref={base} aria-hidden className="absolute inset-0 h-full w-full" />
      <canvas
        ref={top}
        {...drag}
        tabIndex={0}
        role="application"
        data-keyboard-scope
        aria-label={`${label} Drag or use the arrow keys to move the view, and plus and minus to zoom.`}
        onKeyDown={(e) => {
          const a = panZoomKey(e);
          if (!a) return;
          e.preventDefault();
          if ('zoom' in a) zoom(a.zoom > 0 ? 1.3 : 1 / 1.3);
          else pan(-50 * a.pan[0], 50 * a.pan[1]);
        }}
        className="absolute inset-0 h-full w-full cursor-grab outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70 active:cursor-grabbing"
        style={{ touchAction: 'pinch-zoom' }}
      />
      {failed && <p className="absolute inset-x-4 top-4 text-sm text-white/80">This browser cannot draw the picture. The numbers below are still computed.</p>}
      <div className="absolute bottom-2 right-2 flex gap-1.5">
        <button type="button" className={button} aria-label="Zoom out" onClick={() => zoom(1 / 1.5)}>−</button>
        <button type="button" className={button} aria-label="Zoom in" onClick={() => zoom(1.5)}>+</button>
        <button type="button" className={cn(button, 'w-auto px-2.5 text-xs')} onClick={() => ((taken.current = false), (gliding.current = 0), draw())}>Fit</button>
      </div>
    </div>
  );
}

function useNetLoop(frame: (dt: number) => void, running: boolean, ref: RefObject<Element | null>) {
  const fn = useRef(frame);
  fn.current = frame;
  useEffect(() => {
    if (!running) return;
    let visible = typeof IntersectionObserver === 'undefined';
    const io = visible ? null : new IntersectionObserver(([e]) => (visible = e.isIntersecting), { rootMargin: '80px' });
    if (ref.current) io?.observe(ref.current);
    let id = 0;
    let last = performance.now();
    const go = (t: number) => {
      const dt = Math.min(0.05, Math.max(0, (t - last) / 1000));
      last = t;
      if (visible) fn.current(dt);
      id = requestAnimationFrame(go);
    };
    id = requestAnimationFrame(go);
    return () => {
      cancelAnimationFrame(id);
      io?.disconnect();
    };
  }, [running, ref]);
}

const parse = (c: string): [number, number, number, number] => {
  if (c.startsWith('#')) return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16), 255];
  const [r, g, b, a = 1] = c.match(/[\d.]+/g)!.map(Number);
  return [r, g, b, Math.round(255 * a)];
};
const known = new Map<string, [number, number, number, number]>();
/** A colour written as in CSS (#rrggbb or rgba) as four bytes. */
export function bytes(c: string): [number, number, number, number] {
  let b = known.get(c);
  if (!b) known.set(c, (b = parse(c)));
  return b;
}

/** Arrays for a network with everything the same colour and size, to be written over. */
export function makeNet(n: number, edges: readonly (readonly [number, number])[], { x, y, colour = INK.node, size = 3, edge = 'rgba(148, 163, 184, 0.35)' }: { x?: Float32Array; y?: Float32Array; colour?: string; size?: number; edge?: string } = {}): Net {
  const net: Net = {
    n,
    x: x ?? new Float32Array(n),
    y: y ?? new Float32Array(n),
    ends: Uint32Array.from(edges.flat()),
    colour: new Uint8Array(4 * n),
    size: new Float32Array(n).fill(size),
    edgeColour: Uint8Array.from(bytes(edge)),
  };
  for (let v = 0; v < n; v++) net.colour.set(bytes(colour), 4 * v);
  return net;
}
