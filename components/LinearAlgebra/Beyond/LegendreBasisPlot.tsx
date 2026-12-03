'use client';

import React, { useMemo, useState } from 'react';
import { INK, SERIES, drawAxes, drawCurve, label, makePlot, useCanvas } from '@/components/LinearAlgebra/shared/canvas';
import { OptionGroup } from '@/components/shared/DemoControls';
import { fmt } from '@/lib/linear-algebra/dense';
import { exactEval, legendreBasis, polyEval } from '@/lib/linear-algebra/function-spaces';

/** One colour per basis element: 1, x, x², x³, x⁴ (or P₀ … P₄). Lime is kept for the output Dp. */
export const COEF_COLOURS = [SERIES[0], SERIES[1], SERIES[3], SERIES[4], SERIES[5]];

const NAMES = ['P_0', 'P_1', 'P_2', 'P_3', 'P_4'];
/** Where each label sits along the curve, spread out so they do not collide. */
const LABEL_AT = [-0.9, 0.55, 0.2, -0.45, 0.85];

type Mode = 'basis' | 'pieces';

/**
 * The Legendre polynomials P₀ … P₄ on [−1, 1] (the basis), or the pieces cₖPₖ of the reader’s
 * polynomial, which add up to it (the white curve).
 */
export function LegendreBasisPlot({ coords, current }: { coords: number[]; current: number[] }) {
  const [mode, setMode] = useState<Mode>('basis');
  const basis = useMemo(() => legendreBasis(4), []);

  const ref = useCanvas(
    (ctx, width, height) => {
      const pieces = mode === 'pieces';
      const xs = Array.from({ length: 161 }, (_, i) => -1 + i / 80);
      const curves = basis.map((b, k) => xs.map((x): [number, number] => [x, (pieces ? coords[k] : 1) * exactEval(b, x)]));
      const sum = xs.map((x): [number, number] => [x, polyEval(current, x)]);
      let top = 1.1;
      if (pieces) for (const c of [...curves, sum]) for (const [, y] of c) top = Math.max(top, Math.abs(y) * 1.08);
      top = Math.min(top, 40);
      const plot = makePlot(width, height, [-1, 1], [-top, top], { left: 40, right: 12, top: 12, bottom: 28 });
      const unit = top <= 1.5 ? 0.5 : Number((top / 2).toPrecision(1));
      const ticks = [-2, -1, 0, 1, 2].map((k) => k * unit).filter((v) => Math.abs(v) <= top);
      drawAxes(ctx, plot, [-1, -0.5, 0, 0.5, 1], ticks, { fmtX: (v) => fmt(v, 1), fmtY: (v) => fmt(v, 1) });
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(plot.left, plot.y(0));
      ctx.lineTo(plot.left + plot.width, plot.y(0));
      ctx.stroke();
      if (pieces) drawCurve(ctx, plot, sum, INK.vector, 3);
      curves.forEach((c, k) => {
        drawCurve(ctx, plot, c, COEF_COLOURS[k], 2, pieces ? [5, 3] : []);
        const x = LABEL_AT[k];
        const y = (pieces ? coords[k] : 1) * exactEval(basis[k], x);
        const name = pieces ? `${fmt(coords[k], 2)}${NAMES[k]}` : NAMES[k];
        label(ctx, name, plot.x(x), plot.y(y) - 11, COEF_COLOURS[k], 'center');
      });
    },
    [mode, coords, current, basis],
  );

  return (
    <div className="space-y-2">
      <OptionGroup
        aria-label="What the Legendre plot shows"
        options={[
          { value: 'basis', label: 'The basis P₀ … P₄' },
          { value: 'pieces', label: 'The pieces cₖPₖ, adding up to the polynomial' },
        ]}
        value={mode}
        onValueChange={setMode}
      />
      <canvas
        ref={ref}
        className="h-[220px] w-full rounded-lg bg-[#0a0a1a]"
        aria-label={mode === 'basis' ? 'Graphs of the Legendre polynomials P0 to P4 on −1 to 1' : 'The Legendre pieces of the polynomial and their sum'}
      />
    </div>
  );
}
