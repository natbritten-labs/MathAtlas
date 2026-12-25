'use client';

import React, { useCallback, useEffect, useRef, type RefObject } from 'react';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { combine, tidy, turn, UPRIGHT, type Mat3 } from '@/lib/group-theory/solids';
import { INK, cssPoint, useSimLoop, useStill } from './kit';
import type { View } from './perspective';

export interface Grip {
  move: (x: number, y: number) => void;
  end?: () => void;
}

/** A pleasant angle to look from: a little from above and to one side. */
export const TILTED: Mat3 = combine(turn([0, 1, 0], -0.5), turn([1, 0, 0], 0.42));

/**
 * A canvas with a scene in it that turns when dragged and drifts to a stop when let go. It redraws
 * when React renders it, while it is moving, and on every frame if `lively`; never off screen.
 */
export function Space({
  draw, frame, label, height = 380, turnRef, lively = false, spin = 0, scale = 0.42, onTap, onGrab, onRelease, hold = false, touch = 'pan-y', still = false, onKey, className = '',
}: {
  draw: (ctx: CanvasRenderingContext2D, view: View) => void;
  /** Called before each frame with the seconds since the last. Return true to have the scene painted again. */
  frame?: (dt: number) => boolean | void;
  label: string;
  height?: number;
  /** How the scene is turned; pass one to read or set it from outside. */
  turnRef?: RefObject<Mat3>;
  lively?: boolean;
  /** Turns by itself at this many radians a second until first touched. */
  spin?: number;
  /** Pixels per unit, as a share of the smaller side. */
  scale?: number;
  onTap?: (x: number, y: number, view: View) => void;
  /** Take hold of something in the scene instead of turning it. */
  onGrab?: (x: number, y: number, view: View) => Grip | null;
  onRelease?: () => void;
  /** Stop where it is let go, with no drift. */
  hold?: boolean;
  /**
   * Pictures that need every direction of a finger take 'pinch-zoom'; others leave up and down to the page.
   * With 'grab' a finger that has hold of something moves it any way it likes, and any other scrolls the page.
   */
  touch?: 'pan-y' | 'pinch-zoom' | 'grab';
  /** Dragging does not turn the scene. */
  still?: boolean;
  /** Return true if the key was used. */
  onKey?: (key: string) => boolean;
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const own = useRef<Mat3>(TILTED);
  const orientation = turnRef ?? own;
  const reduced = useStill();
  const dirty = useRef(true);
  const drift = useRef<[number, number]>([0, 0]);
  const touched = useRef(false);
  const latest = useRef({ draw, frame, onTap, onGrab, onRelease, onKey });
  latest.current = { draw, frame, onTap, onGrab, onRelease, onKey };
  const viewNow = useRef<View | null>(null);
  const gripping = useRef(false);

  const paint = useCallback(() => {
    const el = canvas.current;
    if (!el) return;
    const [w, h] = [el.clientWidth, el.clientHeight];
    if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const [pw, ph] = [Math.round(w * dpr), Math.round(h * dpr)];
    if (el.width !== pw || el.height !== ph) {
      el.width = pw;
      el.height = ph;
    }
    const ctx = el.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = INK.background;
    ctx.fillRect(0, 0, w, h);
    const view: View = { width: w, height: h, cx: w / 2, cy: h / 2, scale: scale * Math.min(w, h * 1.15), turn: orientation.current ?? UPRIGHT };
    viewNow.current = view;
    latest.current.draw(ctx, view);
  }, [orientation, scale]);

  // Every render may have changed what is drawn.
  useEffect(() => {
    dirty.current = true;
    if (typeof requestAnimationFrame === 'undefined') paint();
  });
  useEffect(() => {
    const el = canvas.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => (dirty.current = true));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = canvas.current;
    if (!el || touch !== 'grab') return;
    // This comes after the pointer event that took hold, and before the browser decides to scroll.
    const keep = (e: TouchEvent) => {
      if (gripping.current && e.touches.length === 1 && e.cancelable) e.preventDefault();
    };
    el.addEventListener('touchstart', keep, { passive: false });
    return () => el.removeEventListener('touchstart', keep);
  }, [touch]);

  const rotate = (dx: number, dy: number) => {
    orientation.current = tidy(combine(combine(orientation.current, turn([0, 1, 0], dx)), turn([1, 0, 0], dy)));
    dirty.current = true;
  };

  useSimLoop((dt) => {
    if (latest.current.frame?.(dt)) dirty.current = true;
    if (spin && !touched.current && !reduced) rotate(spin * dt, 0);
    const [vx, vy] = drift.current;
    if (Math.abs(vx) + Math.abs(vy) > 0.02) {
      rotate(vx * dt, vy * dt);
      const k = Math.exp(-3.2 * dt);
      drift.current = [vx * k, vy * k];
    }
    if (lively) dirty.current = true;
    if (!dirty.current) return;
    dirty.current = false;
    paint();
  }, true, canvas);

  interface Drag { x: number; y: number; t: number; from: [number, number]; far: boolean; grip: Grip | null }
  const drag = useSinglePointerDrag<Drag>({
    onStart: (e) => {
      const [x, y] = cssPoint(e);
      touched.current = true;
      drift.current = [0, 0];
      const grip = (viewNow.current && latest.current.onGrab?.(x, y, viewNow.current)) || null;
      gripping.current = !!grip;
      return { x, y, t: performance.now(), from: [x, y], far: false, grip };
    },
    onMove: (e, d) => {
      const [x, y] = cssPoint(e);
      if (Math.hypot(x - d.from[0], y - d.from[1]) > 5) d.far = true;
      if (!d.far) return;
      if (d.grip) {
        d.grip.move(x, y);
        dirty.current = true;
      } else if (!still) {
        const k = 2.6 / Math.max(180, Math.min(e.currentTarget.clientWidth, e.currentTarget.clientHeight));
        const [dx, dy] = [(x - d.x) * k, (y - d.y) * k];
        rotate(dx, dy);
        const now = performance.now();
        const dt = Math.max(0.008, (now - d.t) / 1000);
        d.t = now;
        const mix = (o: number, v: number) => 0.6 * o + 0.4 * Math.max(-9, Math.min(9, v / dt));
        drift.current = hold || reduced ? [0, 0] : [mix(drift.current[0], dx), mix(drift.current[1], dy)];
      }
      [d.x, d.y] = [x, y];
    },
    onEnd: (d) => {
      gripping.current = false;
      if (performance.now() - d.t > 90) drift.current = [0, 0];
      if (!d.far) {
        d.grip?.end?.();
        if (viewNow.current) latest.current.onTap?.(d.x, d.y, viewNow.current);
      } else if (d.grip) d.grip.end?.();
      else latest.current.onRelease?.();
      dirty.current = true;
    },
    onCancel: (d) => {
      gripping.current = false;
      drift.current = [0, 0];
      d.grip?.end?.();
    },
  });

  const keys = (e: React.KeyboardEvent) => {
    // Leave the browser its own shortcuts.
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (latest.current.onKey?.(e.key)) {
      e.preventDefault();
      e.stopPropagation();
      dirty.current = true;
      return;
    }
    const step = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.15], ArrowDown: [0, 0.15] }[e.key];
    if (!step || still) return;
    e.preventDefault();
    e.stopPropagation();
    touched.current = true;
    rotate(step[0], step[1]);
  };

  return (
    <div data-keyboard-scope className={className} style={{ background: INK.background }}>
      <canvas
        ref={canvas}
        role="application"
        aria-label={label}
        tabIndex={0}
        className="block w-full cursor-grab select-none outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-300 active:cursor-grabbing"
        style={{ height, touchAction: touch === 'pinch-zoom' ? 'pinch-zoom' : 'pan-y pinch-zoom' }}
        onKeyDown={keys}
        {...drag}
      />
    </div>
  );
}
