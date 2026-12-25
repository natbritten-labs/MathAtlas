'use client';

import React, { useRef, useState } from 'react';
import { useCanvas } from '@/components/WavesAndOptics/shared/kit';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { cn } from '@/lib/utils';
import { clamp, INK, useSimLoop, useStill } from './kit';

export type P3 = readonly [number, number, number];
export interface Shot {
  width: number;
  height: number;
  /** Screen position and depth (larger is nearer). */
  at: (p: P3) => [number, number, number];
  /** A direction in space, seen by the camera: x to the side, y up, z towards the eye. */
  turn: (v: P3) => [number, number, number];
  scale: number;
}
export type Item = { depth: number; paint: (ctx: CanvasRenderingContext2D) => void };

export function shotFor(yaw: number, pitch: number, size: number, width: number, height: number, centre: P3 = [0, 0, 0]): Shot {
  const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
  const turn = ([x, y, z]: P3): [number, number, number] => {
    const [a, b] = [x * cy - y * sy, x * sy + y * cy];
    return [a, z * cp + b * sp, z * sp - b * cp];
  };
  const scale = Math.min(width, height) / (2 * size);
  const at = (p: P3): [number, number, number] => {
    const [a, b, d] = turn([p[0] - centre[0], p[1] - centre[1], p[2] - centre[2]]);
    const k = 1 / (1 - d / (size * 7));
    return [width / 2 + a * scale * k, height / 2 - b * scale * k, d];
  };
  return { width, height, at, turn, scale };
}

/** A tube through points, as short pieces that can be sorted with everything else. */
export function tube(shot: Shot, pts: readonly P3[], colour: string, width: number, closed = false): Item[] {
  const q = pts.map(shot.at);
  const n = closed ? q.length : q.length - 1;
  return Array.from({ length: n }, (_, i) => {
    const [a, b] = [q[i], q[(i + 1) % q.length]];
    const depth = (a[2] + b[2]) / 2;
    return {
      depth,
      paint: (ctx) => {
        const go = () => {
          ctx.beginPath();
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
          ctx.stroke();
        };
        ctx.lineCap = 'butt';
        ctx.strokeStyle = INK.background;
        ctx.lineWidth = width + 4;
        go();
        ctx.lineCap = 'round';
        ctx.strokeStyle = colour;
        ctx.lineWidth = width;
        go();
        ctx.lineCap = 'butt';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = width * 0.28;
        go();
      },
    };
  });
}
const LIGHT = [-0.4, 0.62, 0.68];
/** A flat patch, lit from the upper side of the picture. */
export function patch(shot: Shot, pts: readonly P3[], rgb: readonly [number, number, number], alpha = 1, edge?: string): Item {
  const q = pts.map(shot.at);
  const e = (i: number, j: number) => shot.turn([pts[j][0] - pts[i][0], pts[j][1] - pts[i][1], pts[j][2] - pts[i][2]]);
  const [u, v] = [e(0, 1), e(0, pts.length - 1)];
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const l = Math.hypot(...n) || 1;
  const s = 0.42 + 0.58 * Math.abs((n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) / l);
  const fill = `rgba(${rgb.map((c) => Math.round(clamp(c * s, 0, 255))).join(',')},${alpha})`;
  return {
    depth: q.reduce((d, p) => d + p[2], 0) / q.length,
    paint: (ctx) => {
      ctx.beginPath();
      q.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      // a hairline hides the seams between patches
      ctx.strokeStyle = edge ?? fill;
      ctx.lineWidth = edge ? 0.7 : 0.8;
      ctx.stroke();
    },
  };
}
export const paintSorted = (ctx: CanvasRenderingContext2D, items: Item[]) => items.sort((a, b) => a.depth - b.depth).forEach((i) => i.paint(ctx));

/** A small stage for things made of lines and patches. Drag, or use the arrow keys, to turn it. */
export function Space({ draw, deps, label, size, centre, start = { yaw: 0.6, pitch: 0.45 }, spin = false, className = 'aspect-square', children }: {
  draw: (ctx: CanvasRenderingContext2D, shot: Shot) => void;
  deps: unknown[];
  label: string;
  /** Half the width of what should fit. */
  size: number;
  centre?: P3;
  start?: { yaw: number; pitch: number };
  spin?: boolean;
  className?: string;
  children?: React.ReactNode;
}) {
  const still = useStill();
  const [view, setView] = useState(start);
  const [touched, setTouched] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => setView((v) => ({ ...v, yaw: v.yaw + Math.min(dt, 0.05) * 0.25 })), spin && !still && !touched, box);
  const canvas = useCanvas((ctx, w, h) => draw(ctx, shotFor(view.yaw, view.pitch, size, w, h, centre)), [view, size, ...deps]);
  const drag = useSinglePointerDrag<{ x: number; y: number; view: typeof view }, HTMLCanvasElement>({
    onStart: (e) => {
      setTouched(true);
      return { x: e.clientX, y: e.clientY, view };
    },
    onMove: (e, s) => setView({ yaw: s.view.yaw + (e.clientX - s.x) * 0.009, pitch: clamp(s.view.pitch + (e.clientY - s.y) * 0.009, -1.55, 1.55) }),
  });
  return (
    <div ref={box} className={cn('relative w-full select-none overflow-hidden', className)} style={{ background: INK.background, maxHeight: 620 }}>
      <canvas
        ref={canvas}
        role="img"
        tabIndex={0}
        data-keyboard-scope
        aria-label={`${label} Drag or use the arrow keys to turn it.`}
        className="absolute inset-0 h-full w-full cursor-grab outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white active:cursor-grabbing"
        style={{ touchAction: 'pan-y pinch-zoom' }}
        onKeyDown={(e) => {
          const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
          if (!by || e.altKey || e.ctrlKey || e.metaKey) return;
          e.preventDefault();
          setTouched(true);
          setView((v) => ({ yaw: v.yaw + by[0] * 0.12, pitch: clamp(v.pitch + by[1] * 0.12, -1.55, 1.55) }));
        }}
        {...drag}
      />
      {children}
    </div>
  );
}
