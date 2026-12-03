'use client';

import React from 'react';
import type { Complex } from '@/lib/hodge/lattice';
import { INK, SERIES, arrow, label, useCanvas } from '../shared/canvas';

/**
 * The (1,1) test drawn in the complex plane: the six Plücker coordinates p_ij (faint, from the origin) and
 * the chain e₁₂p₁₂ + e₁₃p₁₃ + … laid head to tail. The chain closes up, ending back at 0, exactly when the
 * class is of type (1, 1).
 */

const NAMES = ['12', '13', '14', '23', '24', '34'];
const SUBS: Record<string, string> = { '1': '₁', '2': '₂', '3': '₃', '4': '₄' };
const sub = (s: string) => s.split('').map((c) => SUBS[c]).join('');

export function ChainCanvas({ p, e, closes }: { p: Complex[] | null; e: number[]; closes: boolean }) {
  const ref = useCanvas(
    (ctx, w, h) => {
      if (!p) {
        label(ctx, 'Not a lattice: the four columns are dependent over ℝ.', w / 2, h / 2, INK.dim, 'center');
        return;
      }
      const partial: Complex[] = [{ re: 0, im: 0 }];
      for (let k = 0; k < 6; k++) {
        const last = partial[partial.length - 1];
        partial.push({ re: last.re + e[k] * p[k].re, im: last.im + e[k] * p[k].im });
      }
      const pts = [...partial, ...p];
      let extent = 0.5;
      for (const z of pts) if (Number.isFinite(z.re) && Number.isFinite(z.im)) extent = Math.max(extent, Math.abs(z.re), Math.abs(z.im));
      const pad = 26;
      const scale = (Math.min(w, h) / 2 - pad) / (extent * 1.08);
      const ox = w / 2;
      const oy = h / 2;
      const X = (z: Complex) => ox + z.re * scale;
      const Y = (z: Complex) => oy - z.im * scale;

      // axes
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, oy);
      ctx.lineTo(w, oy);
      ctx.moveTo(ox, 0);
      ctx.lineTo(ox, h);
      ctx.stroke();
      label(ctx, 'Re', w - 18, oy - 6, INK.muted, 'right');
      label(ctx, 'Im', ox + 6, 14, INK.muted, 'left');

      // the six periods of dz₁ ∧ dz₂
      p.forEach((z, k) => {
        arrow(ctx, ox, oy, z.re * scale, -z.im * scale, 'rgba(148, 163, 184, 0.35)', 1.2);
        const len = Math.hypot(z.re, z.im);
        if (len * scale > 14) label(ctx, `p_{${NAMES[k]}}`, X(z) + (z.re >= 0 ? 6 : -6), Y(z) - 4, INK.muted, z.re >= 0 ? 'left' : 'right');
      });

      // the chain
      for (let k = 0; k < 6; k++) {
        if (e[k] === 0) continue;
        const a = partial[k];
        const b = partial[k + 1];
        arrow(ctx, X(a), Y(a), X(b) - X(a), Y(b) - Y(a), SERIES[k % SERIES.length], 3);
        const mx = (X(a) + X(b)) / 2;
        const my = (Y(a) + Y(b)) / 2;
        label(ctx, `${e[k] < 0 ? '−' : ''}${Math.abs(e[k]) === 1 ? '' : Math.abs(e[k])}p${sub(NAMES[k])}`, mx + 6, my - 6, SERIES[k % SERIES.length]);
      }
      const end = partial[6];
      ctx.beginPath();
      ctx.arc(ox, oy, 5, 0, 2 * Math.PI);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      if (closes) {
        ctx.beginPath();
        ctx.arc(ox, oy, 13, 0, 2 * Math.PI);
        ctx.strokeStyle = INK.hodge;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        label(ctx, 'closes up: type (1, 1)', ox + 16, oy + 22, INK.hodge);
      } else if (e.some((x) => x !== 0)) {
        ctx.beginPath();
        ctx.arc(X(end), Y(end), 5, 0, 2 * Math.PI);
        ctx.fillStyle = INK.coexact;
        ctx.fill();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(251, 113, 133, 0.6)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(X(end), Y(end));
        ctx.lineTo(ox, oy);
        ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, 'gap: not (1, 1)', X(end) + 8, Y(end) + 16, INK.coexact);
      }
    },
    [p, e, closes],
  );
  return (
    <canvas
      ref={ref}
      className="h-[320px] w-full rounded-md"
      aria-label="The complex plane: the six Plücker numbers, the integrals of dz1 wedge dz2 over the six basic tori, drawn faintly from the origin, and the chosen class's sum of each integer times its Plücker number, laid head to tail. A gold ring at the origin means the chain closes and the class is of type (1, 1); a rose gap means it is not."
    />
  );
}
