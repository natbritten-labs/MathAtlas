'use client';

import React from 'react';
import { squarePoint, squareSegments } from '@/lib/poincare/lens';
import { GLUE, INK, disc, label, useCanvas } from '../shared/canvas';

/**
 * The boundary torus cut open into a square: the bottom and top edges are glued (the long way round,
 * λ), and so are the left and right edges (round the tube, μ). The curve p λ + q μ is a straight line
 * of slope q/p that leaves through one edge and comes back through the opposite one. The vertical line
 * through the middle is V₁’s meridian; the curve crosses it p times.
 */

interface TorusSquareProps {
  p: number;
  q: number;
  /** How much of the curve to draw, 0…1. */
  progress: number;
  valid: boolean;
  height: number;
}

function edgeArrow(ctx: CanvasRenderingContext2D, x: number, y: number, dx: number, dy: number, colour: string, count: number) {
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  ctx.fillStyle = colour;
  for (let i = 0; i < count; i++) {
    const cx = x + ux * (i - (count - 1) / 2) * 9;
    const cy = y + uy * (i - (count - 1) / 2) * 9;
    ctx.beginPath();
    ctx.moveTo(cx + ux * 6, cy + uy * 6);
    ctx.lineTo(cx - ux * 4 - uy * 5, cy - uy * 4 + ux * 5);
    ctx.lineTo(cx - ux * 4 + uy * 5, cy - uy * 4 - ux * 5);
    ctx.closePath();
    ctx.fill();
  }
}

export function TorusSquare({ p, q, progress, valid, height }: TorusSquareProps) {
  const ref = useCanvas(
    (ctx, width, h) => {
      const side = Math.max(60, Math.min(width - 56, h - 56));
      const x0 = (width - side) / 2 + 8;
      const y0 = (h - side) / 2 - 6;
      // Screen position of square point (u, v), v up.
      const S = (u: number, v: number): [number, number] => [x0 + u * side, y0 + (1 - v) * side];

      ctx.fillStyle = 'rgba(56, 189, 248, 0.07)';
      ctx.fillRect(x0, y0, side, side);

      // Glued edges: bottom and top (one arrow), left and right (two arrows).
      ctx.lineWidth = 3;
      ctx.strokeStyle = GLUE[0];
      for (const v of [0, 1]) {
        const [a, b] = S(0, v);
        ctx.beginPath();
        ctx.moveTo(a, b);
        ctx.lineTo(a + side, b);
        ctx.stroke();
        edgeArrow(ctx, a + side / 2, b, 1, 0, GLUE[0], 1);
      }
      ctx.strokeStyle = GLUE[1];
      for (const u of [0, 1]) {
        const [a, b] = S(u, 0);
        ctx.beginPath();
        ctx.moveTo(a, b);
        ctx.lineTo(a, b - side);
        ctx.stroke();
        edgeArrow(ctx, a, b - side / 2, 0, -1, GLUE[1], 2);
      }

      // V₁’s meridian: the vertical line through the middle.
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = INK.good;
      ctx.lineWidth = 2;
      const [mx, my] = S(0.5, 0);
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(mx, my - side);
      ctx.stroke();
      ctx.restore();

      // The curve, drawn up to `progress` of the way round.
      const colour = valid ? INK.loop : INK.bad;
      ctx.strokeStyle = colour;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      const total = squareSegments(p, q).length;
      ctx.beginPath();
      for (const [ua, va, ub, vb] of squareSegments(p, q, progress)) {
        ctx.moveTo(...S(ua, va));
        ctx.lineTo(...S(ub, vb));
      }
      ctx.stroke();
      if (total === 0) label(ctx, 'no curve: p = q = 0', x0 + side / 2, y0 + side / 2, INK.bad, 'center');

      // Where the curve crosses the meridian: p times, at u = (m + ½)/p.
      if (valid && p > 0) {
        for (let m = 0; m < p; m++) {
          const u = (m + 0.5) / p;
          if (u > progress + 1e-9) break;
          const [, v] = squarePoint(p, q, u);
          disc(ctx, ...S(0.5, v), 4.5, INK.good);
        }
      }
      if (progress < 1 && total > 0) {
        const [bu, bv] = squarePoint(p, q, progress);
        disc(ctx, ...S(bu, bv), 5.5, INK.accent);
      }

      label(ctx, 'λ: the long way →', x0 + side / 2, y0 + side + 20, INK.muted, 'center');
      label(ctx, 'μ ↑', x0 - 12, y0 + side / 2 + 4, INK.muted, 'right');
    },
    [p, q, progress, valid]
  );
  return <canvas ref={ref} className="block w-full" style={{ height }} aria-label={`The boundary torus cut open into a square, with the curve ${p} λ + ${q} μ`} />;
}
