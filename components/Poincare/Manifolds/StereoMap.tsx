'use client';

import React, { useRef } from 'react';
import { northChart, northInverse, northToSouth, southChart, southInverse, type V2, type V3 } from '@/lib/poincare/charts';
import { INK, arrow, label, pointerPos, useCanvas } from '../shared/canvas';
import { latitudeCircle, meridian, ringAround } from './sphereView';
import { RING_RADIUS } from './GlobeCanvas';

/**
 * One stereographic map of the sphere, drawn out to radius R: the north map (projection from the
 * north pole, which it cannot show) or the south map. The band both maps show is shaded; with the
 * grid on, the north map carries a square grid over that band and the south map shows the same
 * lines after the transition map u ↦ u/|u|², where they become circles through the centre.
 */

export type Pole = 'north' | 'south';

export const MAP_COLOUR: Record<Pole, string> = { north: '#e879f9', south: '#a3e635' };

const chart = (pole: Pole, p: V3): V2 | null => (pole === 'north' ? northChart(p) : southChart(p));
const inverse = (pole: Pole, u: V2): V3 => (pole === 'north' ? northInverse(u) : southInverse(u));

/** Grid lines of the transition picture, in north-map coordinates: x = k·step and y = k·step inside the overlap band. */
function gridLines(R: number): V2[][] {
  const lines: V2[][] = [];
  const step = R / 4;
  for (let k = -4; k <= 4; k++) {
    for (const vertical of [true, false]) {
      const c = k * step;
      const line: V2[] = [];
      const n = 160;
      for (let m = 0; m <= n; m++) {
        const t = -R + (2 * R * m) / n;
        line.push(vertical ? [c, t] : [t, c]);
      }
      lines.push(line);
    }
  }
  return lines;
}

export function StereoMap({ pole, p, R, showGrid, onMove }: { pole: Pole; p: V3; R: number; showGrid: boolean; onMove: (p: V3) => void }) {
  const dragging = useRef(false);
  const colour = MAP_COLOUR[pole];
  const geom = (width: number, height: number) => {
    const cx = width / 2;
    const cy = height / 2 + 6;
    const s = (Math.min(width, height - 12) / 2 - 10) / (R * 1.06);
    return { cx, cy, s };
  };

  const ref = useCanvas(
    (ctx, width, height) => {
      const { cx, cy, s } = geom(width, height);
      const to = (u: V2): [number, number] => [cx + u[0] * s, cy - u[1] * s];
      const inBand = (u: V2) => {
        const r = Math.hypot(u[0], u[1]);
        return r <= R && r >= 1 / R;
      };
      // the map disc
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R * s, 0, 2 * Math.PI);
      ctx.fillStyle = `${colour}22`;
      ctx.fill();
      ctx.clip();
      // the overlap band 1/R ≤ |u| ≤ R
      if (R > 1) {
        ctx.beginPath();
        ctx.arc(cx, cy, R * s, 0, 2 * Math.PI);
        ctx.arc(cx, cy, s / R, 0, 2 * Math.PI, true);
        ctx.fillStyle = 'rgba(226, 232, 240, 0.12)';
        ctx.fill('evenodd');
      }
      // latitude circles and meridians, carried over from the globe
      const curve = (pts: V3[], stroke: string, width = 0.8) => {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = width;
        ctx.beginPath();
        let pen = false;
        for (const q of pts) {
          const u = chart(pole, q);
          if (!u || Math.hypot(u[0], u[1]) > R * 1.5) {
            pen = false;
            continue;
          }
          const [x, y] = to(u);
          if (pen) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
          pen = true;
        }
        ctx.stroke();
      };
      for (const lat of [-60, -30, 30, 60]) curve(latitudeCircle((lat * Math.PI) / 180), 'rgba(226, 232, 240, 0.25)');
      for (let k = 0; k < 12; k++) curve(meridian((k * Math.PI) / 6), 'rgba(226, 232, 240, 0.18)');
      ctx.setLineDash([4, 4]);
      curve(latitudeCircle(0), 'rgba(226, 232, 240, 0.6)', 1.2);
      ctx.setLineDash([]);
      // the transition grid
      if (showGrid && R > 1) {
        ctx.strokeStyle = MAP_COLOUR.north;
        ctx.lineWidth = 1.1;
        for (const line of gridLines(R)) {
          ctx.beginPath();
          let pen = false;
          for (const u of line) {
            const w = pole === 'north' ? u : northToSouth(u);
            if (!w || !inBand(u)) {
              pen = false;
              continue;
            }
            const [x, y] = to(w);
            if (pen) ctx.lineTo(x, y);
            else ctx.moveTo(x, y);
            pen = true;
          }
          ctx.stroke();
        }
      }
      // the little ring and the point
      curve(ringAround(p, RING_RADIUS, 64), INK.loop, 2);
      ctx.restore();
      // rim of the map
      ctx.strokeStyle = colour;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, R * s, 0, 2 * Math.PI);
      ctx.stroke();
      // the opposite pole sits at the centre
      ctx.fillStyle = INK.text;
      ctx.beginPath();
      ctx.arc(cx, cy, 2.5, 0, 2 * Math.PI);
      ctx.fill();
      label(ctx, pole === 'north' ? 'S' : 'N', cx + 6, cy + 9, INK.dim);
      label(ctx, pole === 'north' ? 'North map (no north pole)' : 'South map (no south pole)', 8, 12, colour);
      const u = chart(pole, p);
      const r = u ? Math.hypot(u[0], u[1]) : Infinity;
      if (u && r <= R) {
        const [x, y] = to(u);
        ctx.fillStyle = INK.handle;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, 6, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();
      } else {
        // point the way off the map
        const dir: V2 = u && r > 0 ? [u[0] / r, u[1] / r] : [0, 1];
        const [x, y] = to([dir[0] * R * 0.84, dir[1] * R * 0.84]);
        arrow(ctx, x, y, dir[0] * R * s * 0.14, -dir[1] * R * s * 0.14, INK.bad, 2.5);
        label(ctx, u ? 'off this map' : 'at the missing pole', cx, cy - R * s * 0.45, INK.bad, 'center');
      }
    },
    [pole, p, R, showGrid],
  );

  const moveFrom = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pointerPos(e);
    const rect = e.currentTarget.getBoundingClientRect();
    const { cx, cy, s } = geom(rect.width, rect.height);
    let u: V2 = [(x - cx) / s, (cy - y) / s];
    const r = Math.hypot(u[0], u[1]);
    if (r > R) u = [(u[0] / r) * R, (u[1] / r) * R];
    onMove(inverse(pole, u));
  };

  return (
    <canvas
      ref={ref}
      className="h-[280px] w-full cursor-crosshair touch-none"
      aria-label={`The ${pole} map: stereographic projection from the ${pole} pole. Drag on it to move the point.`}
      onPointerDown={(e) => {
        dragging.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        moveFrom(e);
      }}
      onPointerMove={(e) => dragging.current && moveFrom(e)}
      onPointerUp={() => (dragging.current = false)}
      onPointerCancel={() => (dragging.current = false)}
    />
  );
}
