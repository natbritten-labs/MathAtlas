'use client';

import React from 'react';
import { makeBoard, type Board } from '@/components/Geometry/shared/board';
import { vec, type Vec } from '@/lib/geometry/core';
import type { MeetingPoint } from '@/lib/hodge/cycles';
import { INK, useCanvas } from '../shared/canvas';
import { CURVE_BY_KEY, type CurveKey } from './curves';

/**
 * E × E drawn the way it is usually drawn: a square whose horizontal side is the first factor and whose
 * vertical side is the second, each side standing for a whole copy of E. Only the real lattice
 * coordinate x of each factor (z = x + yτ) is drawn, centred so that 0 sits in the middle. In those
 * coordinates Γₙ projects exactly to the wrapped line x₂ = n·x₁; Γᵢ does not project to a line (its
 * real parts fill the square), so it is drawn as a dashed schematic curve and its meeting points are
 * shown only on the picture of E. Other meeting points are drawn at their projections, several at one
 * spot when only their imaginary parts differ.
 */

const VIEW = { xMin: -0.72, xMax: 0.62, yMin: -0.68, yMax: 0.64 };

/** Reduce into [−½, ½). */
const centre = (t: number) => {
  const f = t - Math.floor(t + 0.5);
  return f >= 0.5 - 1e-12 ? f - 1 : f;
};

function drawCurve(b: Board, key: CurveKey, width: number, alpha: number) {
  const entry = CURVE_BY_KEY[key];
  const colour = entry.colour;
  b.ctx.globalAlpha = alpha;
  if (key === 'F1') b.segment(vec(-0.5, 0), vec(0.5, 0), { colour, width });
  else if (key === 'F2') b.segment(vec(0, -0.5), vec(0, 0.5), { colour, width });
  else if (key === 'Gi') {
    const pts: Vec[] = [];
    for (let k = 0; k <= 120; k++) {
      const x = -0.5 + k / 120;
      pts.push(vec(x, 0.3 * Math.sin(2 * Math.PI * x) + 0.12 * Math.sin(6 * Math.PI * x)));
    }
    b.path(pts, { colour, width, dash: [6, 5] });
  } else if (entry.n !== null) {
    const n = entry.n;
    // The line x₂ = n·x₁ wrapped into the square: |n| pieces.
    let piece: Vec[] = [];
    const steps = 240;
    let last = NaN;
    for (let k = 0; k <= steps; k++) {
      const x = -0.5 + k / steps;
      const y = centre(n * x);
      if (Number.isFinite(last) && Math.abs(y - last) > 0.5) {
        b.path(piece, { colour, width });
        piece = [];
      }
      piece.push(vec(x, y));
      last = y;
    }
    b.path(piece, { colour, width });
  }
  b.ctx.globalAlpha = 1;
}

/** Where a curve's name goes: near its end on the right-hand or top edge. */
function labelSpot(key: CurveKey): Vec {
  const entry = CURVE_BY_KEY[key];
  if (key === 'F1') return vec(0.5, 0);
  if (key === 'F2') return vec(0, 0.5);
  if (key === 'Gi') return vec(0.36, 0.3 * Math.sin(2 * Math.PI * 0.36) + 0.12 * Math.sin(6 * Math.PI * 0.36));
  const n = entry.n ?? 1;
  const x = Math.abs(n) <= 1 ? 0.45 : 0.5 / Math.abs(n) - 0.03;
  return vec(x, n * x);
}

export function SquareSchematic({ shown, pair, points }: { shown: CurveKey[]; pair: [CurveKey, CurveKey]; points: MeetingPoint[] | null }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const b = makeBoard(ctx, width, height, VIEW);
      b.polygon([vec(-0.5, -0.5), vec(0.5, -0.5), vec(0.5, 0.5), vec(-0.5, 0.5)], { colour: 'rgba(148, 163, 184, 0.6)', width: 1.5, fill: 'rgba(148, 163, 184, 0.05)' });
      b.text(vec(0, -0.5), 'first factor E (real part of z)', { colour: INK.muted, align: 'center', dy: 16 });
      ctx.save();
      const [sx, sy] = b.toScreen(vec(-0.5, 0));
      ctx.translate(sx - 14, sy);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = INK.muted;
      ctx.font = '12px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('second factor E (real part of w)', 0, 0);
      ctx.restore();

      const unique = Array.from(new Set([...shown, ...pair]));
      for (const key of unique) {
        const inPair = key === pair[0] || key === pair[1];
        drawCurve(b, key, inPair ? 3.2 : 1.6, inPair ? 1 : 0.45);
      }
      for (const key of unique) {
        const inPair = key === pair[0] || key === pair[1];
        if (!inPair) continue;
        b.text(labelSpot(key), CURVE_BY_KEY[key].curve.name, { colour: CURVE_BY_KEY[key].colour, dx: 6, dy: -6 });
      }
      if (points && pair[0] !== 'Gi' && pair[1] !== 'Gi') {
        // Projections of the meeting points; several can land on one spot.
        const spots = new Map<string, { p: Vec; count: number }>();
        for (const m of points) {
          const p = vec(centre(m.z[0]), centre(m.w[0]));
          const k = `${p.x.toFixed(6)},${p.y.toFixed(6)}`;
          const s = spots.get(k);
          if (s) s.count++;
          else spots.set(k, { p, count: 1 });
        }
        for (const { p, count } of spots.values()) {
          b.circle(p, 0.018, { colour: '#ffffff', width: 1.5, fill: INK.algebraic });
          if (count > 1 && spots.size <= 6) b.text(p, `×${count}`, { colour: INK.text, dx: 8, dy: 12 });
        }
      }
    },
    [shown.join(','), pair[0], pair[1], points],
  );
  return (
    <canvas
      ref={ref}
      className="h-[320px] w-full"
      aria-label="A schematic square for the surface E × E: the horizontal side is the first copy of E and the vertical side the second. The chosen curves are drawn as lines in the square, and their meeting points are marked."
    />
  );
}
