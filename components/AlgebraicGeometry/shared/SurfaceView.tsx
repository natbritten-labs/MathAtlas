'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { useWheelZoom } from '@/hooks/useWheelZoom';
import { cn } from '@/lib/utils';
import { clamp, INK, useStill } from './kit';
import { processorPainter, webglPainter, type Camera, type Painter, type SurfaceScene } from './surfaceRenderer';

/** Frames slower than this, in milliseconds at full size, are drawn smaller while things move. */
const SMOOTH = 14;

/**
 * An algebraic surface traced pixel by pixel. It draws only when something changes. The graphics card is
 * timed first, so slow ones get a coarser picture while moving and a sharp one when still. Without WebGL
 * the processor draws the same picture, more slowly.
 */
export function SurfaceView({ scene, label, className = 'aspect-square sm:aspect-[8/5]', start = { yaw: 0.6, pitch: 0.42, zoom: 1 }, spin = true, children }: { scene: SurfaceScene; label: string; className?: string; start?: Camera; spin?: boolean; children?: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const camera = useRef<Camera>({ ...start });
  const latest = useRef(scene);
  latest.current = scene;
  const state = useRef<{ painter: Painter | null; cost: number; key: string; frame: number; rest: ReturnType<typeof setTimeout> | undefined; visible: boolean; turning: boolean }>({ painter: null, cost: 0, key: '', frame: 0, rest: undefined, visible: true, turning: false });
  const [slow, setSlow] = useState(false);
  // which painter to use, and how often the graphics card has come back after dropping the picture
  const [setup, setSetup] = useState({ processor: false, turn: 0 });
  const still = useStill();

  const settle = useCallback(() => {
    const s = state.current;
    clearTimeout(s.rest);
    s.rest = setTimeout(() => {
      if (s.painter && !s.turning) s.painter.paint(latest.current, camera.current, s.cost > 400 ? 0.6 : 1, s.cost < 60);
    }, 140);
  }, []);
  const redraw = useCallback(() => {
    const s = state.current;
    if (s.frame || !s.visible) return;
    s.frame = requestAnimationFrame(() => {
      s.frame = 0;
      if (!s.painter) return;
      const { degree, exponents } = latest.current.shape;
      const key = `${degree}/${exponents.length}/${latest.current.lines?.length ?? 0}`;
      if (s.key !== key) {
        s.key = key;
        s.cost = s.painter.cost(latest.current, camera.current);
      }
      const drawn = s.painter.paint(latest.current, camera.current, clamp(Math.sqrt(SMOOTH / Math.max(1, s.cost)), 0.3, 1), false);
      if (drawn) settle();
      else setSetup((v) => ({ ...v, processor: true }));
    });
  }, [settle]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const s = state.current;
    const canvas = document.createElement('canvas');
    canvas.className = 'absolute inset-0 h-full w-full';
    canvas.setAttribute('aria-hidden', 'true');
    el.prepend(canvas);
    s.key = '';
    s.painter = setup.processor ? null : webglPainter(canvas, latest.current.shape);
    let used = canvas;
    if (!s.painter) {
      // a canvas that was asked for WebGL cannot be used for 2D
      used = canvas.cloneNode() as HTMLCanvasElement;
      canvas.replaceWith(used);
      s.painter = processorPainter(used);
    }
    setSlow(used !== canvas && !!s.painter);
    const onLost = (e: Event) => e.preventDefault();
    const onBack = () => setSetup((v) => ({ ...v, turn: v.turn + 1 }));
    used.addEventListener('webglcontextlost', onLost);
    used.addEventListener('webglcontextrestored', onBack);
    const io = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(([e]) => {
      s.visible = e.isIntersecting;
      if (s.visible) redraw();
    }, { rootMargin: '100px' });
    io?.observe(el);
    const ro = new ResizeObserver(redraw);
    ro.observe(el);
    redraw();
    return () => {
      cancelAnimationFrame(s.frame);
      s.frame = 0;
      clearTimeout(s.rest);
      io?.disconnect();
      ro.disconnect();
      used.removeEventListener('webglcontextlost', onLost);
      used.removeEventListener('webglcontextrestored', onBack);
      s.painter?.dispose();
      s.painter = null;
      used.remove();
    };
  }, [redraw, setup]);
  useEffect(redraw, [scene, redraw]);

  // A slow turn until the reader takes over, on machines that can afford it.
  useEffect(() => {
    if (!spin || still) return;
    const s = state.current;
    s.turning = true;
    let id = 0;
    let last = performance.now();
    const tick = (now: number) => {
      if (!s.turning) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (s.cost > 60) {
        s.turning = false;
        settle();
        return;
      }
      if (s.visible && s.cost) {
        camera.current.yaw += 0.16 * dt;
        redraw();
      }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => {
      s.turning = false;
      cancelAnimationFrame(id);
    };
  }, [spin, still, redraw, settle]);

  const turn = (yaw: number, pitch: number, zoom = 1) => {
    state.current.turning = false;
    const c = camera.current;
    c.yaw += yaw;
    c.pitch = clamp(c.pitch + pitch, -1.5, 1.5);
    const z = clamp(c.zoom * zoom, 0.6, 6);
    const changed = z !== c.zoom;
    c.zoom = z;
    redraw();
    return changed;
  };
  useWheelZoom(box, ({ factor }) => turn(0, 0, factor));
  const drag = useSinglePointerDrag<{ x: number; y: number }, HTMLDivElement>({
    onStart: (e) => ((e.target as Element).closest('button') ? null : { x: e.clientX, y: e.clientY }),
    onMove: (e, s) => {
      turn((s.x - e.clientX) * 0.009, (e.clientY - s.y) * 0.009);
      s.x = e.clientX;
      s.y = e.clientY;
    },
  });
  const tool = 'flex h-9 w-9 items-center justify-center rounded-md border border-white/20 bg-[#0a0a1a]/75 text-white hover:bg-[#1e1b4b] focus-visible:outline-2 focus-visible:outline-white';
  const KEYS: Record<string, [number, number, number]> = { ArrowLeft: [0.15, 0, 1], ArrowRight: [-0.15, 0, 1], ArrowUp: [0, 0.12, 1], ArrowDown: [0, -0.12, 1], '+': [0, 0, 1.15], '=': [0, 0, 1.15], '-': [0, 0, 1 / 1.15] };
  return (
    <div className="w-full" style={{ background: INK.background }}>
      <div
        ref={box}
        role="img"
        aria-label={`${label} Turn it by dragging, or with the arrow keys.`}
        tabIndex={0}
        data-keyboard-scope
        className={cn('relative w-full cursor-grab select-none overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70 active:cursor-grabbing', className)}
        style={{ touchAction: 'pan-y pinch-zoom', maxHeight: 640 }}
        onKeyDown={(e) => {
          const k = KEYS[e.key];
          if (!k || e.altKey || e.ctrlKey || e.metaKey) return;
          e.preventDefault();
          turn(...k);
        }}
        {...drag}
      >
        {children}
        {slow && <p className="pointer-events-none absolute left-2 top-2 rounded bg-[#0a0a1a]/80 px-2 py-1 text-[11px] text-slate-300">Drawn without WebGL, so it sharpens slowly.</p>}
      </div>
      <div className="flex justify-center gap-1.5 py-2 sm:hidden">
        {([['Turn left', '←', 0.35, 0, 1], ['Turn right', '→', -0.35, 0, 1], ['Look from higher up', '↑', 0, 0.25, 1], ['Look from lower down', '↓', 0, -0.25, 1], ['Zoom out', '−', 0, 0, 1 / 1.25], ['Zoom in', '+', 0, 0, 1.25]] as const).map(([name, sign, y, p, z]) => (
          <button key={name} type="button" className={tool} aria-label={name} onClick={() => turn(y, p, z)}>{sign}</button>
        ))}
      </div>
    </div>
  );
}
