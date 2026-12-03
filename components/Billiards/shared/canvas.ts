'use client';

import { useEffect, useRef } from 'react';
import type { Piece, Vec } from '@/lib/billiards/table';
import { outline } from '@/lib/billiards/table';

/** The module's palette: felt green for the ball, sky for the second ball, amber for light. */
export const INK = {
  background: '#0a0a1a',
  grid: 'rgba(148, 163, 184, 0.14)',
  muted: 'rgba(148, 163, 184, 0.55)',
  text: 'rgba(226, 232, 240, 0.9)',
  wall: 'rgba(226, 232, 240, 0.85)',
  felt: 'rgba(16, 185, 129, 0.07)',
  accent: '#34d399',
  accentSoft: 'rgba(52, 211, 153, 0.35)',
  cool: '#38bdf8',
  coolSoft: 'rgba(56, 189, 248, 0.3)',
  warm: '#fbbf24',
  violet: '#a78bfa',
  rose: '#f43f5e',
};

export interface View {
  scale: number;
  ox: number;
  oy: number;
  toScreen: (p: Vec) => [number, number];
  toWorld: (x: number, y: number) => Vec;
}

/** Fit a world-space box into a canvas, y pointing up, with `pad` pixels of margin. */
export function fitView(
  box: { xMin: number; xMax: number; yMin: number; yMax: number },
  width: number,
  height: number,
  pad = 16
): View {
  const w = box.xMax - box.xMin;
  const h = box.yMax - box.yMin;
  const scale = Math.min((width - 2 * pad) / w, (height - 2 * pad) / h);
  const ox = (width - scale * w) / 2 - scale * box.xMin;
  const oy = (height - scale * h) / 2 + scale * box.yMax;
  return {
    scale,
    ox,
    oy,
    toScreen: (p) => [ox + scale * p.x, oy - scale * p.y],
    toWorld: (x, y) => ({ x: (x - ox) / scale, y: (oy - y) / scale }),
  };
}

/** Fill the closed outer boundary with felt and stroke every wall. */
export function drawTable(
  ctx: CanvasRenderingContext2D,
  view: View,
  walls: Piece[],
  obstacles: Piece[] = [],
  { fill = INK.felt, stroke = INK.wall, width = 2, closed = true } = {}
) {
  if (closed) {
    ctx.beginPath();
    let first = true;
    for (const poly of outline(walls))
      for (const p of poly) {
        const [x, y] = view.toScreen(p);
        if (first) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        first = false;
      }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (const poly of outline([...walls, ...obstacles])) {
    ctx.beginPath();
    poly.forEach((p, i) => {
      const [x, y] = view.toScreen(p);
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    });
    ctx.stroke();
  }
  if (obstacles.length) {
    for (const poly of outline(obstacles)) {
      ctx.beginPath();
      poly.forEach((p, i) => {
        const [x, y] = view.toScreen(p);
        if (i) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      });
      ctx.fillStyle = 'rgba(226, 232, 240, 0.12)';
      ctx.fill();
    }
  }
}

export function polyline(ctx: CanvasRenderingContext2D, view: View, pts: Vec[], closed = false) {
  ctx.beginPath();
  pts.forEach((p, i) => {
    const [x, y] = view.toScreen(p);
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  });
  if (closed) ctx.closePath();
}

export function dot(ctx: CanvasRenderingContext2D, view: View, p: Vec, r: number, color: string) {
  const [x, y] = view.toScreen(p);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
}

/** Size a canvas to its CSS box at the device pixel ratio; returns a context in CSS pixels. */
export function prepareCanvas(canvas: HTMLCanvasElement): { ctx: CanvasRenderingContext2D; width: number; height: number } | null {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!width || !height) return null;
  if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, width, height };
}

/**
 * Run `frame(dt)` on every animation frame while `running` (dt in seconds,
 * capped so a background tab does not jump, and never negative). The latest callback is always used.
 */
export function useAnimationLoop(frame: (dt: number) => void, running: boolean) {
  const frameRef = useRef(frame);
  frameRef.current = frame;
  useEffect(() => {
    if (!running) return;
    let id = 0;
    let last = performance.now();
    const tick = (now: number) => {
      // The first frame's timestamp can precede performance.now() above, so never go backwards.
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      frameRef.current(dt);
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [running]);
}

/** Pointer position on a canvas, in CSS pixels. */
export function pointerPos(e: { clientX: number; clientY: number; currentTarget: Element }): [number, number] {
  const r = e.currentTarget.getBoundingClientRect();
  return [e.clientX - r.left, e.clientY - r.top];
}

/** Map a number in [0, 1] to a colour on a dark-to-felt-to-amber ramp. */
export function heat(t: number): [number, number, number] {
  const u = Math.max(0, Math.min(1, t));
  const stops: [number, number, number][] = [
    [10, 10, 26],
    [6, 78, 59],
    [16, 185, 129],
    [251, 191, 36],
    [255, 251, 235],
  ];
  const x = u * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(x));
  const f = x - i;
  return [0, 1, 2].map((k) => Math.round(stops[i][k] + f * (stops[i + 1][k] - stops[i][k]))) as [number, number, number];
}

/** A colour for a small integer (orbit period, word length …), cycling a fixed palette. */
export function categorical(n: number, alpha = 1): string {
  const hues = [158, 199, 43, 268, 340, 24, 188, 90, 300, 220, 0, 130];
  const h = hues[((n % hues.length) + hues.length) % hues.length];
  const l = 52 + ((10 * Math.floor(n / hues.length)) % 30);
  return `hsla(${h}, 75%, ${l}%, ${alpha})`;
}
