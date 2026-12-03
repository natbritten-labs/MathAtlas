'use client';

import React from 'react';
import { HEMISPHERES, chartAxes, fromHemisphereChart, hemispheresContaining, toHemisphereChart, type V2, type V3 } from '@/lib/poincare/charts';
import { INK, label, pointerPos, useCanvas } from '../shared/canvas';
import { ringAround } from './sphereView';
import { RING_RADIUS } from './GlobeCanvas';

/**
 * The six hemisphere charts of the sphere, each a flat disc: the chart for x > 0 forgets x and keeps
 * (y, z), and so on. The charts that contain the point light up and show it; tapping inside a disc
 * moves the point there.
 */

export const HEMI_COLOURS = ['#38bdf8', '#38bdf8', '#2dd4bf', '#2dd4bf', '#e879f9', '#e879f9'];
const AXIS = ['x', 'y', 'z'];

function layout(width: number, height: number) {
  const cols = width >= 420 ? 3 : 2;
  const rows = 6 / cols;
  const cw = width / cols;
  const ch = height / rows;
  const r = Math.max(12, Math.min(cw, ch) / 2 - 18);
  return HEMISPHERES.map((_, k) => ({ cx: cw * (k % cols) + cw / 2, cy: ch * Math.floor(k / cols) + ch / 2 + 6, r }));
}

export function HemisphereMaps({ p, onMove }: { p: V3; onMove: (p: V3) => void }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const cells = layout(width, height);
      const inside = new Set(hemispheresContaining(p));
      const ring = ringAround(p, RING_RADIUS, 64);
      HEMISPHERES.forEach((h, k) => {
        const { cx, cy, r } = cells[k];
        const on = inside.has(k);
        const colour = HEMI_COLOURS[k];
        const to = (u: V2): [number, number] => [cx + u[0] * r, cy - u[1] * r];
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, 2 * Math.PI);
        ctx.fillStyle = on ? `${colour}33` : 'rgba(148, 163, 184, 0.06)';
        ctx.fill();
        ctx.strokeStyle = on ? colour : 'rgba(148, 163, 184, 0.4)';
        ctx.lineWidth = on ? 2 : 1;
        ctx.stroke();
        ctx.clip();
        // the two lines where this chart meets four of the others
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.2)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx - r, cy);
        ctx.lineTo(cx + r, cy);
        ctx.moveTo(cx, cy - r);
        ctx.lineTo(cx, cy + r);
        ctx.stroke();
        // the ring, where it lies in this hemisphere
        ctx.strokeStyle = INK.loop;
        ctx.lineWidth = 2;
        ctx.beginPath();
        let pen = false;
        for (const q of [...ring, ring[0]]) {
          const u = toHemisphereChart(h, q);
          if (!u) {
            pen = false;
            continue;
          }
          const [x, y] = to(u);
          if (pen) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
          pen = true;
        }
        ctx.stroke();
        ctx.restore();
        const [a, b] = chartAxes(h);
        label(ctx, h.name, cx, cy - r - 9, on ? colour : INK.dim, 'center');
        label(ctx, AXIS[a], cx + r - 4, cy + 9, INK.dim, 'right');
        label(ctx, AXIS[b], cx + 6, cy - r + 9, INK.dim, 'left');
        const u = toHemisphereChart(h, p);
        if (u) {
          const [x, y] = to(u);
          ctx.fillStyle = INK.handle;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(x, y, 5, 0, 2 * Math.PI);
          ctx.fill();
          ctx.stroke();
        }
      });
    },
    [p],
  );

  return (
    <canvas
      ref={ref}
      className="h-[360px] w-full cursor-crosshair sm:h-[280px]"
      aria-label="Six flat disc maps, one per hemisphere. The maps that contain the point light up. Tap inside a disc to move the point there."
      onPointerDown={(e) => {
        const [x, y] = pointerPos(e);
        const rect = e.currentTarget.getBoundingClientRect();
        const cells = layout(rect.width, rect.height);
        cells.forEach((c, k) => {
          const u: V2 = [(x - c.cx) / c.r, (c.cy - y) / c.r];
          const q = fromHemisphereChart(HEMISPHERES[k], [u[0] * 0.999, u[1] * 0.999]);
          if (q && Math.hypot(u[0], u[1]) < 1) onMove(q);
        });
      }}
    />
  );
}
