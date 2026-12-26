'use client';

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { prepareCanvas } from '@/components/Complexity/shared/canvas';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import type { Vec } from '@/lib/polytopes/vec';
import { Card, Eye, find, paint, type Hit, type Shape3 } from './painters';
import { INK, label, SMALL } from './kit';

export type { Eye, Hit, Shape3 };
type Mover = { move: (x: number, y: number) => void; end?: () => void };

/**
 * A scene in space that the reader turns by dragging, or with the arrow keys. It is drawn by the graphics card
 * where there is one, and by sorting its parts from back to front where there is not. Things with an `id` can be
 * tapped (`onTap`) or taken hold of (`grab`). `onTurn` sends drags somewhere else, for instance into the fourth
 * dimension. Nothing is drawn while it is off screen or unchanged.
 */
export function Scene3({ shape, label: name, height, reach = 1.7, spin = false, onTap, grab, onTurn, onFrame, start, onKey, eyeRef, twin }: {
  shape: Shape3;
  label: string;
  height: (width: number) => number;
  /** Radius of the ball that has to fit in the picture. */
  reach?: number;
  spin?: boolean;
  onTap?: (hit: Hit, eye: Eye) => void;
  grab?: (hit: Hit, eye: Eye) => Mover | null;
  onTurn?: (dx: number, dy: number) => void;
  /** Called before each drawing while on screen; a returned shape is shown from then on. */
  onFrame?: (dt: number, eye: Eye) => Shape3 | void;
  /** The first point of view, as a turn of the scene. */
  start?: readonly Vec[];
  onKey?: (e: React.KeyboardEvent) => boolean;
  /** Hands the eye out, for demos that need to know which side the reader is looking at. */
  eyeRef?: RefObject<Eye | null>;
  /** Two pictures given the same object turn together. */
  twin?: { turn: number[][] | null };
}) {
  const box = useRef<HTMLDivElement>(null);
  const glass = useRef<HTMLCanvasElement>(null);
  const top = useRef<HTMLCanvasElement>(null);
  const eye = useRef<Eye | null>(null);
  if (!eye.current) {
    eye.current = new Eye(reach);
    if (start) eye.current.turn = start.map((r) => r.slice());
  }
  useEffect(() => {
    if (eyeRef) eyeRef.current = eye.current;
  }, [eyeRef]);
  const [w, setW] = useState(0);
  const h = Math.round(height(w || 360));
  const live = useRef({ shape, spin, onFrame, reach });
  const dirty = useRef(true);
  const held = useRef(false);
  useLayoutEffect(() => {
    live.current = { shape, spin, onFrame, reach };
    dirty.current = true;
  });
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const read = () => setW(el.clientWidth);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    const el = box.current;
    const [under, over] = [glass.current, top.current];
    if (!el || !under || !over || !w) return;
    const e = eye.current!;
    [e.w, e.h] = [w, h];
    dirty.current = true;
    let card: Card | null = null;
    let tried = false;
    let visible = typeof IntersectionObserver === 'undefined';
    const io = visible ? null : new IntersectionObserver((list) => list.forEach((i) => (visible = i.isIntersecting)), { rootMargin: '100px 0px' });
    io?.observe(el);
    const lost = (ev: Event) => {
      ev.preventDefault();
      card = null;
      under.style.visibility = 'hidden';
      dirty.current = true;
    };
    under.addEventListener('webglcontextlost', lost);
    let last = performance.now();
    let frame = 0;
    let shown = live.current.shape;
    let given = shown;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      if (!visible) return;
      const l = live.current;
      if (l.shape !== given) shown = given = l.shape;
      if (twin?.turn && twin.turn !== e.turn) {
        e.turn = twin.turn;
        dirty.current = true;
      }
      if (l.spin && !held.current) {
        e.by(dt * 0.35, 0);
        if (twin) twin.turn = e.turn;
        dirty.current = true;
      }
      const fresh = l.onFrame?.(dt, e);
      if (fresh) {
        shown = fresh;
        dirty.current = true;
      }
      if (!dirty.current) return;
      dirty.current = false;
      e.reach = l.reach;
      if (!tried) {
        tried = true;
        try {
          const context = under.getContext('webgl2', { antialias: true });
          if (context) {
            card = new Card(under, context);
            card.size(w, h);
          }
        } catch {
          card = null;
        }
        under.style.visibility = card ? 'visible' : 'hidden';
      }
      const p = prepareCanvas(over);
      if (!p) return;
      p.ctx.clearRect(0, 0, p.width, p.height);
      if (card) card.draw(e, shown);
      else {
        p.ctx.fillStyle = INK.background;
        p.ctx.fillRect(0, 0, p.width, p.height);
        paint(p.ctx, e, shown);
      }
      for (const t of shown.labels ?? []) {
        const [x, y] = e.project(t.at);
        p.ctx.font = SMALL;
        const wide = p.ctx.measureText(t.text).width;
        p.ctx.fillStyle = 'rgba(10, 10, 26, 0.7)';
        p.ctx.fillRect(x - wide / 2 - 3, y - 8, wide + 6, 16);
        label(p.ctx, t.text, x, y, t.colour ?? INK.text, 'center', SMALL);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      io?.disconnect();
      under.removeEventListener('webglcontextlost', lost);
      card?.dispose();
    };
  }, [w, h, twin]);
  const at = (e: React.PointerEvent): [number, number] => {
    const r = top.current!.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const turn = (dx: number, dy: number) => {
    if (onTurn) onTurn(dx, dy);
    else {
      eye.current!.by(dx, dy);
      if (twin) twin.turn = eye.current!.turn;
    }
    dirty.current = true;
  };
  type Drag = { x: number; y: number; x0: number; y0: number; mover: Mover | null; hit: Hit | null; far: boolean };
  const drag = useSinglePointerDrag<Drag, HTMLCanvasElement>({
    onStart: (e) => {
      const [x, y] = at(e);
      held.current = true;
      const hit = onTap || grab ? find(eye.current!, live.current.shape, x, y, e.pointerType === 'touch' ? 26 : 15) : null;
      return { x, y, x0: x, y0: y, hit, mover: hit && grab ? grab(hit, eye.current!) : null, far: false };
    },
    onMove: (e, d) => {
      const [x, y] = at(e);
      if (Math.hypot(x - d.x0, y - d.y0) > 6) d.far = true;
      if (d.mover) d.mover.move(x, y);
      else turn((x - d.x) * 0.0085, (y - d.y) * 0.0085);
      [d.x, d.y] = [x, y];
    },
    onEnd: (d) => {
      held.current = false;
      d.mover?.end?.();
      if (!d.far && d.hit) onTap?.(d.hit, eye.current!);
    },
    onCancel: (d) => {
      held.current = false;
      d.mover?.end?.();
    },
  });
  return (
    <div ref={box} data-keyboard-scope className="relative w-full overflow-hidden" style={{ height: h, background: INK.background }}>
      <canvas key={`${w}x${h}`} ref={glass} aria-hidden className="absolute inset-0 block h-full w-full" />
      <canvas
        ref={top}
        role="img"
        aria-label={`${name}. Turn it by dragging or with the arrow keys.`}
        tabIndex={0}
        className="absolute inset-0 block h-full w-full cursor-grab select-none outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70 active:cursor-grabbing"
        style={{ touchAction: 'pinch-zoom' }}
        onKeyDown={(e) => {
          if (e.altKey || e.ctrlKey || e.metaKey) return;
          if (onKey?.(e)) {
            e.preventDefault();
            return;
          }
          const d = { ArrowUp: [0, -1], ArrowRight: [1, 0], ArrowDown: [0, 1], ArrowLeft: [-1, 0] }[e.key];
          if (!d) return;
          e.preventDefault();
          turn(0.12 * d[0], 0.12 * d[1]);
        }}
        {...drag}
      />
    </div>
  );
}
