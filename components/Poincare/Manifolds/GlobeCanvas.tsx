'use client';

import React, { useRef } from 'react';
import type { V3 } from '@/lib/poincare/charts';
import { INK, label, pointerPos, useCanvas } from '../shared/canvas';
import { latitudeCircle, makeSphereView, meridian, paintSphere, project, ringAround, sphereCurve, unproject, type SphereView } from './sphereView';

/**
 * The globe for "Maps of a round world": a shaded sphere coloured by `colour`, a latitude and
 * longitude grid, the poles, and the reader's point with a small ring round it. Drag the point to
 * move it; drag anywhere else to turn the globe. Arrow keys move the point when the canvas is focused.
 */

export const RING_RADIUS = 0.16;
const MAX_EL = (80 * Math.PI) / 180;

export function GlobeCanvas({
  p,
  onMove,
  az,
  el,
  onTurn,
  colour,
  overlay,
  deps,
}: {
  p: V3;
  onMove: (p: V3) => void;
  az: number;
  el: number;
  onTurn: (az: number, el: number) => void;
  colour: (q: V3) => readonly [number, number, number];
  overlay?: (ctx: CanvasRenderingContext2D, v: SphereView) => void;
  deps: unknown[];
}) {
  const buffer = useRef<HTMLCanvasElement | null>(null);
  const drag = useRef<{ kind: 'point' | 'turn'; x: number; y: number; az: number; el: number } | null>(null);

  const ref = useCanvas(
    (ctx, width, height) => {
      const v = makeSphereView(width, height, az, el);
      paintSphere(ctx, v, buffer, colour);
      for (const lat of [-60, -30, 0, 30, 60]) sphereCurve(ctx, v, latitudeCircle((lat * Math.PI) / 180), 'rgba(226, 232, 240, 0.35)', lat === 0 ? 1.4 : 0.8, { closed: true, back: false });
      for (let k = 0; k < 12; k++) sphereCurve(ctx, v, meridian((k * Math.PI) / 6), 'rgba(226, 232, 240, 0.22)', 0.8, { back: false });
      overlay?.(ctx, v);
      for (const [q, name] of [
        [[0, 0, 1], 'N'],
        [[0, 0, -1], 'S'],
      ] as [V3, string][]) {
        const s = project(v, q);
        if (!s.front) continue;
        ctx.fillStyle = INK.text;
        ctx.beginPath();
        ctx.arc(s.x, s.y, 3, 0, 2 * Math.PI);
        ctx.fill();
        label(ctx, name, s.x + 7, s.y - 7, INK.text);
      }
      sphereCurve(ctx, v, ringAround(p, RING_RADIUS), INK.loop, 2, { closed: true });
      const s = project(v, p);
      ctx.save();
      ctx.globalAlpha = s.front ? 1 : 0.35;
      ctx.fillStyle = INK.handle;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 7, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      if (!s.front) label(ctx, 'point is round the back', s.x, s.y - 14, INK.dim, 'center');
    },
    [p, az, el, ...deps],
  );

  const viewFor = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return makeSphereView(r.width, r.height, az, el);
  };

  return (
    <canvas
      ref={ref}
      tabIndex={0}
      className="h-[280px] w-full cursor-grab touch-none outline-none focus-visible:ring-2 focus-visible:ring-primary"
      aria-label="A globe with your point on it. Drag the point to move it, drag elsewhere to turn the globe; arrow keys move the point."
      onPointerDown={(e) => {
        const [x, y] = pointerPos(e);
        const v = viewFor(e);
        const s = project(v, p);
        const near = s.front && Math.hypot(x - s.x, y - s.y) < (e.pointerType === 'touch' ? 28 : 16);
        drag.current = { kind: near ? 'point' : 'turn', x, y, az, el };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        const [x, y] = pointerPos(e);
        const v = viewFor(e);
        if (d.kind === 'point') {
          onMove(unproject(v, x, y).p);
        } else {
          const k = 1 / v.r;
          onTurn(d.az - (x - d.x) * k, Math.max(-MAX_EL, Math.min(MAX_EL, d.el + (y - d.y) * k)));
        }
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
      onKeyDown={(e) => {
        const step = e.shiftKey ? 0.15 : 0.05;
        const lat = Math.asin(Math.max(-1, Math.min(1, p[2])));
        const lon = Math.atan2(p[1], p[0]);
        const moves: Record<string, [number, number]> = { ArrowUp: [step, 0], ArrowDown: [-step, 0], ArrowLeft: [0, -step], ArrowRight: [0, step] };
        const m = moves[e.key];
        if (!m) return;
        e.preventDefault();
        const nl = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, lat + m[0]));
        const no = lon + m[1];
        onMove([Math.cos(nl) * Math.cos(no), Math.cos(nl) * Math.sin(no), Math.sin(nl)]);
      }}
    />
  );
}
