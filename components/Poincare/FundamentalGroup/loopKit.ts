'use client';

/**
 * Pieces shared by the three "Fundamental Group" demos: drawing a loop freehand from a base point,
 * drawing a loop on a board with arrows showing its direction, the colour of each winding class, and
 * a short animation clock for "deform".
 */
import { useRef, useState } from 'react';
import type React from 'react';
import { fitView, type Board, type View } from '@/components/Geometry/shared/board';
import type { Point } from '@/lib/poincare/winding';
import { INK, useAnimationLoop } from '../shared/canvas';

/** The puncture's drawn radius and the closest a loop may come to it, in world units. */
export const CLEARANCE = 0.12;

/**
 * The colour of the winding class k: 0 (the loops that shrink) is INK.good, the rest have a colour
 * each, and classes beyond ±3 share a grey.
 */
export function classColour(k: number | null): string {
  if (k === null) return INK.bad;
  const map: Record<number, string> = { 0: INK.good, 1: INK.loop, [-1]: '#38bdf8', 2: '#fb923c', [-2]: '#a78bfa', 3: '#e879f9', [-3]: '#2dd4bf' };
  return map[k] ?? '#cbd5e1';
}

/** A loop on a board, with arrowheads along it showing which way it runs. */
export function drawLoop(b: Board, pts: readonly Point[], colour: string, options: { width?: number; dash?: number[]; arrows?: number; alpha?: number } = {}) {
  if (pts.length === 0) return;
  const { ctx } = b;
  ctx.save();
  ctx.globalAlpha = options.alpha ?? 1;
  b.path(pts, { colour, width: options.width ?? 3, dash: options.dash });
  const arrows = options.arrows ?? 4;
  if (arrows > 0 && pts.length > 1) {
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
    const total = cum[cum.length - 1];
    if (total * b.scale > 30) {
      let i = 1;
      for (let a = 0; a < arrows; a++) {
        const d = (total * (a + 0.5)) / arrows;
        while (i < pts.length - 1 && cum[i] < d) i++;
        const [x0, y0] = b.toScreen(pts[i - 1]);
        const [x1, y1] = b.toScreen(pts[i]);
        const len = Math.hypot(x1 - x0, y1 - y0);
        if (len < 1e-6) continue;
        const t = Math.max(0, Math.min(1, (d - cum[i - 1]) / Math.max(1e-12, cum[i] - cum[i - 1])));
        const x = x0 + (x1 - x0) * t;
        const y = y0 + (y1 - y0) * t;
        const ux = (x1 - x0) / len;
        const uy = (y1 - y0) / len;
        const h = 8;
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.moveTo(x + ux * h * 0.6, y + uy * h * 0.6);
        ctx.lineTo(x - ux * h * 0.6 - uy * h * 0.55, y - uy * h * 0.6 + ux * h * 0.55);
        ctx.lineTo(x - ux * h * 0.6 + uy * h * 0.55, y - uy * h * 0.6 - ux * h * 0.55);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

/** The base point: a white dot with a dark ring, and its name. */
export function drawBase(b: Board, p: Point, name = 'base point') {
  const [x, y] = b.toScreen(p);
  const { ctx } = b;
  ctx.save();
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = INK.background;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, 5.5, 0, 2 * Math.PI);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  if (name) b.text(p, name, { colour: INK.dim, dx: 9, dy: 12 });
}

/** A puncture: a hole in the plane, drawn as a red disc with a dark centre. */
export function drawPuncture(b: Board, p: Point, name?: string, colour: string = INK.bad) {
  b.circle(p, CLEARANCE, { fill: INK.badSoft, colour, width: 2 });
  b.point(p, colour, 3);
  if (name) b.text(p, name, { colour, dx: 10, dy: 12 });
}

const MAX_POINTS = 1500;

/**
 * Draw a loop freehand on a canvas showing `view`: it starts at `base` wherever the press lands
 * (a straight run joins the base point to the first touch), follows the pointer, and on release is
 * closed back to the base point. `onFinish` gets the closed loop.
 */
export function useFreehand(view: View, base: Point, onStart: () => void, onFinish: (loop: Point[]) => void) {
  const [stroke, setStroke] = useState<Point[] | null>(null);
  const strokeRef = useRef<Point[] | null>(null);
  const pointer = useRef<number | null>(null);
  const lastScreen = useRef<[number, number]>([0, 0]);
  const callbacks = useRef({ onStart, onFinish });
  callbacks.current = { onStart, onFinish };

  const toWorld = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = e.currentTarget;
    const r = c.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    return { screen: [x, y] as [number, number], world: fitView(view, c.clientWidth || 1, c.clientHeight || 1).toWorld(x, y) };
  };

  const set = (next: Point[] | null) => {
    strokeRef.current = next;
    setStroke(next);
  };

  const finish = () => {
    const s = strokeRef.current;
    pointer.current = null;
    set(null);
    if (s && s.length > 1) callbacks.current.onFinish([...s, { ...base }]);
  };

  const bind = {
    onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
      if (pointer.current !== null) return;
      const { screen, world } = toWorld(e);
      pointer.current = e.pointerId;
      lastScreen.current = screen;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      e.preventDefault();
      callbacks.current.onStart();
      set([{ ...base }, world]);
    },
    onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
      if (pointer.current !== e.pointerId || !strokeRef.current) return;
      const { screen, world } = toWorld(e);
      if (Math.hypot(screen[0] - lastScreen.current[0], screen[1] - lastScreen.current[1]) < 3) return;
      if (strokeRef.current.length >= MAX_POINTS) return;
      lastScreen.current = screen;
      set([...strokeRef.current, world]);
    },
    onPointerUp(e: React.PointerEvent<HTMLCanvasElement>) {
      if (pointer.current === e.pointerId) finish();
    },
    onPointerCancel(e: React.PointerEvent<HTMLCanvasElement>) {
      if (pointer.current === e.pointerId) finish();
    },
  };
  return { stroke, bind };
}

/**
 * A stage s running from 0 to 1 over `seconds` when started, for "deform" animations. Setting the
 * stage by hand (a slider) stops the animation.
 */
export function useStage(seconds = 1.6) {
  const [s, setS] = useState(0);
  const [running, setRunning] = useState(false);
  useAnimationLoop((dt) => {
    setS((old) => {
      const next = Math.min(1, old + dt / seconds);
      if (next >= 1) setRunning(false);
      return next;
    });
  }, running);
  return {
    s,
    running,
    play() {
      if (s >= 1) setS(0);
      setRunning(true);
    },
    set(value: number) {
      setRunning(false);
      setS(Math.max(0, Math.min(1, value)));
    },
  };
}
