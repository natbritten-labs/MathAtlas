'use client';

import React, { useMemo } from 'react';
import { INK, drawAxes, drawCurve, makePlot, useCanvas } from '@/components/LinearAlgebra/shared/canvas';
import { DemoStat } from '@/components/shared/DemoControls';
import { fmt } from '@/lib/linear-algebra/dense';
import { GRID, innerProduct, wave } from '@/lib/linear-algebra/function-spaces';

/** Cosine waves and their coefficients are sky (like e₁), sine waves amber (like e₂). */
export const COS_COLOUR = INK.e1;
export const SIN_COLOUR = INK.e2;

/**
 * One coefficient as one dot product: the product f(x)·w(x) of the target and a basis wave, with its
 * signed area shaded (sky above the axis, rose below). That area is ⟨f, w⟩; dividing by ⟨w, w⟩ = π
 * gives the coordinate of f along w.
 */
export function WaveProduct({ f, kind, k, coefficient, name }: { f: number[]; kind: 'cos' | 'sin'; k: number; coefficient: number; name: string }) {
  const w = useMemo(() => wave(kind, k), [kind, k]);
  const product = useMemo(() => f.map((v, j) => v * w[j]), [f, w]);
  const inner = useMemo(() => innerProduct(f, w), [f, w]);
  const self = useMemo(() => innerProduct(w, w), [w]);
  const colour = kind === 'cos' ? COS_COLOUR : SIN_COLOUR;

  const ref = useCanvas(
    (ctx, width, height) => {
      let top = 1.1;
      for (const v of f) top = Math.max(top, Math.abs(v) * 1.05);
      top = Math.min(top, 5);
      const plot = makePlot(width, height, [-Math.PI, Math.PI], [-top, top], { left: 40, right: 12, top: 10, bottom: 26 });
      const unit = top > 2.5 ? 2 : 1;
      const ticks = [-2, -1, 0, 1, 2].map((m) => m * unit).filter((v) => Math.abs(v) <= top);
      drawAxes(ctx, plot, [-Math.PI, 0, Math.PI], ticks, { fmtX: (v) => (v < 0 ? '−π' : v > 0 ? 'π' : '0'), fmtY: (v) => fmt(v, 0) });
      const y0 = plot.y(0);
      // signed area of the product, one thin column per few samples
      const stride = 4;
      const colW = Math.max(1, plot.width / (GRID.length / stride)) + 0.5;
      for (let j = 0; j < GRID.length; j += stride) {
        const v = Math.max(-top, Math.min(top, product[j]));
        if (v === 0) continue;
        ctx.fillStyle = v > 0 ? 'rgba(56, 189, 248, 0.45)' : 'rgba(251, 113, 133, 0.45)';
        const y = plot.y(v);
        ctx.fillRect(plot.x(GRID[j]), Math.min(y, y0), colW, Math.abs(y - y0));
      }
      const pts = (vals: number[]) => {
        const out: [number, number][] = [];
        for (let j = 0; j < GRID.length; j += stride) out.push([GRID[j], vals[j]]);
        out.push([Math.PI, vals[0]]);
        return out;
      };
      drawCurve(ctx, plot, pts(f), 'rgba(203, 213, 225, 0.55)', 1.5);
      drawCurve(ctx, plot, pts(w), colour, 1.5, [4, 3]);
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(plot.left, y0);
      ctx.lineTo(plot.left + plot.width, y0);
      ctx.stroke();
    },
    [f, w, product, colour],
  );

  const waveName = `${kind} ${k === 1 ? '' : k}x`;
  return (
    <div className="space-y-2">
      <canvas
        ref={ref}
        className="h-[170px] w-full rounded-lg bg-[#0a0a1a]"
        aria-label={`The product of f and ${waveName}, with positive area shaded blue and negative area shaded rose`}
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <DemoStat label={`⟨f, ${waveName}⟩ = ∫ f · ${waveName} dx, the shaded area`} value={fmt(inner, 4)} />
        <DemoStat label={`⟨${waveName}, ${waveName}⟩, the wave’s squared length (π)`} value={fmt(self, 4)} />
        <DemoStat label={`${name} = ⟨f, ${waveName}⟩ / ⟨${waveName}, ${waveName}⟩`} value={fmt(coefficient, 4)} tone={kind === 'cos' ? 'cyan' : 'amber'} />
      </div>
    </div>
  );
}
