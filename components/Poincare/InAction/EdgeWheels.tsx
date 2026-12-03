'use client';

import React from 'react';
import { edgeAngles, type Complex, type GluingAnalysis } from '@/lib/poincare/ideal';
import { INK, drawAxes, label, makePlot, useCanvas } from '../shared/canvas';
import { EDGE_CLASS_COLOURS, TET_COLOURS, fmtDeg } from './kit';

/**
 * The angle half of the edge equations, drawn: for each of the two edges of the glued space, the six
 * dihedral angles that meet round it, laid side by side as wedges of a wheel. They must fill exactly
 * 360°; a gap or an overlap shows in red. Below, the residual of Newton's method step by step.
 */

const PARAM_NAMES = ['', '′', '″'];

export function EdgeWheels({ z, w, analysis }: { z: Complex; w: Complex; analysis: GluingAnalysis }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const classes = edgeAngles(z, w, analysis);
      const half = width / 2;
      const r = Math.max(30, Math.min(half / 2 - 24, height / 2 - 34));
      classes.forEach((cls, k) => {
        const cx = half * k + half / 2;
        const cy = height / 2 + 6;
        let a = -Math.PI / 2;
        let total = 0;
        for (const e of cls) {
          const sweep = Number.isFinite(e.angle) ? e.angle : 0;
          const end = a + sweep;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.arc(cx, cy, r, Math.min(a, end), Math.max(a, end));
          ctx.closePath();
          ctx.fillStyle = sweep < 0 ? INK.badSoft : `${TET_COLOURS[e.tet]}55`;
          ctx.fill();
          ctx.strokeStyle = sweep < 0 ? INK.bad : TET_COLOURS[e.tet];
          ctx.lineWidth = 1.5;
          ctx.stroke();
          if (Math.abs(sweep) > 0.3) {
            const mid = a + sweep / 2;
            label(ctx, `${e.tet === 0 ? 'z' : 'w'}${PARAM_NAMES[e.param]}`, cx + 0.62 * r * Math.cos(mid), cy + 0.62 * r * Math.sin(mid) + 4, INK.text, 'center');
          }
          a = end;
          total += sweep;
        }
        const ok = Math.abs(total - 2 * Math.PI) < 1e-6;
        const start = -Math.PI / 2;
        if (!ok && total < 2 * Math.PI) {
          // A gap: the tetrahedra do not reach all the way round.
          ctx.beginPath();
          ctx.arc(cx, cy, r, start + total, start + 2 * Math.PI);
          ctx.strokeStyle = INK.bad;
          ctx.setLineDash([5, 4]);
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.setLineDash([]);
        } else if (!ok) {
          // An overlap: they go round more than once.
          ctx.beginPath();
          ctx.arc(cx, cy, r + 6, start, start + Math.min(total - 2 * Math.PI, 2 * Math.PI));
          ctx.strokeStyle = INK.bad;
          ctx.lineWidth = 4;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(cx, cy, 3, 0, 2 * Math.PI);
        ctx.fillStyle = EDGE_CLASS_COLOURS[k];
        ctx.fill();
        label(ctx, `edge ${k + 1}`, cx, 16, EDGE_CLASS_COLOURS[k], 'center');
        label(ctx, `${fmtDeg(total, 2)}${ok ? ' ✓' : ''}`, cx, height - 8, ok ? INK.good : INK.bad, 'center');
      });
    },
    [z[0], z[1], w[0], w[1], analysis],
  );
  return <canvas ref={ref} aria-label="The six angles round each edge" className="h-[230px] w-full" />;
}

const LOG_MIN = -16;
const LOG_MAX = 2;

export function ResidualHistory({ history }: { history: number[] }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const n = Math.max(8, history.length);
      const plot = makePlot(width, height, [-0.5, n - 0.5], [LOG_MIN, LOG_MAX], { left: 44, right: 10, top: 18, bottom: 24 });
      const xTicks = Array.from({ length: n }, (_, i) => i).filter((i) => i % Math.ceil(n / 8) === 0);
      drawAxes(ctx, plot, xTicks, [-15, -10, -5, 0], { fmtY: (v) => (v === 0 ? '1' : `10^${String(v).replace('-', '−')}`) });
      const bw = Math.max(3, Math.min(18, plot.width / n - 4));
      history.forEach((r, i) => {
        const lg = r > 0 ? Math.max(LOG_MIN, Math.min(LOG_MAX, Math.log10(r))) : LOG_MIN;
        const x = plot.x(i);
        const y = plot.y(lg);
        ctx.fillStyle = r < 1e-12 ? INK.good : INK.loop;
        ctx.fillRect(x - bw / 2, y, bw, plot.y(LOG_MIN) - y);
      });
      label(ctx, 'residual after each Newton step', plot.left + 4, 12, INK.muted);
    },
    [history],
  );
  return <canvas ref={ref} aria-label="Residual after each Newton step" className="h-[110px] w-full" />;
}
