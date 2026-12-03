'use client';

import React, { useEffect } from 'react';
import { useBoard, type Board } from '@/components/Geometry/shared/board';
import type { Vec as P } from '@/lib/geometry/core';
import type { Vec } from '@/lib/linear-algebra/dense';
import { INK } from '../shared/canvas';

/**
 * The chain itself: two walls, n masses and n + 1 springs. Displacements are drawn sideways (up and
 * down), which is easier to see than motion along the line and obeys the same equations for small
 * swings. With the motion paused, drag a mass up or down to set where the chain starts.
 */

const WIDTH = 10;
const Y_SCALE = 1.35;
/** How far a mass may be dragged, in displacement units. */
export const DRAG_LIMIT = 1;
const VIEW = { xMin: -0.6, xMax: WIDTH + 0.6, yMin: -2.3, yMax: 2.3 };

const key = (i: number) => `m${i}`;
const xOf = (i: number, n: number) => (WIDTH * (i + 1)) / (n + 1);

function zigzag(b: Board, p: P, q: P, colour: string) {
  const [x0, y0] = b.toScreen(p);
  const [x1, y1] = b.toScreen(q);
  const len = Math.hypot(x1 - x0, y1 - y0);
  if (len < 1) return;
  const ux = (x1 - x0) / len;
  const uy = (y1 - y0) / len;
  const turns = 8;
  const lead = Math.min(8, len * 0.15);
  const amp = 5;
  const ctx = b.ctx;
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x0 + ux * lead, y0 + uy * lead);
  const body = len - 2 * lead;
  for (let k = 1; k < 2 * turns; k++) {
    const s = lead + (body * k) / (2 * turns);
    const side = k % 2 === 1 ? amp : -amp;
    ctx.lineTo(x0 + ux * s - uy * side, y0 + uy * s + ux * side);
  }
  ctx.lineTo(x1 - ux * lead, y1 - uy * lead);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.restore();
}

export function ChainBoard({
  displacement,
  envelope,
  envelopeColour,
  onDrag,
}: {
  displacement: Vec;
  /** A pure mode's shape times its amplitude, drawn dashed as the two extremes it swings between. */
  envelope: { shape: Vec; mode: number; amplitude: number } | null;
  envelopeColour?: string;
  onDrag: (index: number, value: number) => void;
}) {
  const n = displacement.length;
  const toPoints = (d: Vec) => Object.fromEntries(d.map((v, i) => [key(i), { x: xOf(i, n), y: Y_SCALE * Math.max(-1.6, Math.min(1.6, v)) }])) as Record<string, P>;

  const { ref, setPoints, bind } = useBoard<string>({
    view: VIEW,
    initial: toPoints(displacement),
    constrain: (id, p) => {
      const i = Number(id.slice(1));
      const value = Math.max(-DRAG_LIMIT, Math.min(DRAG_LIMIT, p.y / Y_SCALE));
      onDrag(i, Math.round(value * 100) / 100);
      return { x: xOf(i, n), y: Y_SCALE * value };
    },
    draw: (b, pts) => {
      const count = Object.keys(pts).length;
      const ctx = b.ctx;
      // Walls, hatched.
      for (const wx of [0, WIDTH]) {
        const [sx, top] = b.toScreen({ x: wx, y: 2 });
        const [, bottom] = b.toScreen({ x: wx, y: -2 });
        const outward = wx === 0 ? -1 : 1;
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.75)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(sx, top);
        ctx.lineTo(sx, bottom);
        ctx.stroke();
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let y = top + 4; y < bottom; y += 10) {
          ctx.moveTo(sx, y);
          ctx.lineTo(sx + outward * 8, y + 8);
        }
        ctx.stroke();
        ctx.restore();
      }
      b.segment({ x: 0, y: 0 }, { x: WIDTH, y: 0 }, { colour: 'rgba(148, 163, 184, 0.25)', width: 1, dash: [4, 6] });
      if (envelope) {
        for (const sign of [1, -1]) {
          const curve: P[] = [];
          // The continuous sine through the mode shape: mode j is sin(ijπ/(n + 1)) at mass i, 0 at the walls.
          const j = envelope.mode + 1;
          const unit = envelope.shape[0] / Math.sin((j * Math.PI) / (count + 1));
          for (let s = 0; s <= 200; s++) {
            const x = (WIDTH * s) / 200;
            const y = sign * envelope.amplitude * unit * Math.sin((x / WIDTH) * j * Math.PI);
            curve.push({ x, y: Y_SCALE * Math.max(-1.6, Math.min(1.6, y)) });
          }
          b.path(curve, { colour: envelopeColour ?? INK.eigen, width: 1, dash: [5, 5] });
        }
      }
      const ordered: P[] = [{ x: 0, y: 0 }];
      for (let i = 0; i < count; i++) ordered.push(pts[key(i)]);
      ordered.push({ x: WIDTH, y: 0 });
      for (let i = 0; i + 1 < ordered.length; i++) zigzag(b, ordered[i], ordered[i + 1], 'rgba(203, 213, 225, 0.7)');
      for (let i = 0; i < count; i++) {
        const p = pts[key(i)];
        b.handle(p, undefined, INK.handle);
        b.text({ x: p.x, y: -2.05 }, `${i + 1}`, { colour: INK.muted, align: 'center' });
      }
    },
    deps: [envelope, envelopeColour],
  });

  // Follow the motion (and a change of n) from the parent.
  useEffect(() => {
    setPoints(toPoints(displacement));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [displacement, setPoints]);

  return (
    <canvas
      ref={ref}
      {...bind}
      className="h-[260px] w-full touch-none bg-[#0a0a1a] outline-none"
      aria-label={`A chain of ${n} masses joined by springs between two walls. Drag a mass up or down to set the starting displacement.`}
    />
  );
}
