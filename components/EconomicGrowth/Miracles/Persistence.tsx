'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { pointerPos, useCanvas } from '@/components/Calculus/shared/plot';
import { DECADES, growthPairs, investmentPairs, pairAxis, pairCorrelation } from '@/lib/economic-growth/miracles';
import { ols } from '@/lib/economic-growth/regression';
import { ECON, TINY_FONT, drawScreenText, frame, line, num, pct, type Frame } from '../shared/chart';

/**
 * Easterly, Kremer, Pritchett and Summers (1993): a country's growth in one
 * decade against the next, compared with how persistent its investment
 * rate is. Penn World Table 11.0.
 */

const HEIGHT = 360;
type Var = 'growth' | 'inv';
const LABELS = DECADES.map(([a]) => `${a}s`);

export function Persistence() {
  const [i, setI] = useState(2);
  const [j, setJ] = useState(3);
  const [v, setV] = useState<Var>('growth');
  const [hover, setHover] = useState<string | null>(null);
  const fr = useRef<Frame | null>(null);
  const pts = useMemo(() => (v === 'growth' ? growthPairs(i, j) : investmentPairs(i, j)), [i, j, v]);
  const rGrowth = useMemo(() => pairCorrelation(growthPairs(i, j)), [i, j]);
  const rInv = useMemo(() => pairCorrelation(investmentPairs(i, j)), [i, j]);
  const fit = useMemo(() => ols(pts.map((p) => p.y), [pts.map((p) => p.x)]), [pts]);
  const lim = useMemo(() => (v === 'growth' ? pairAxis(pts, [-0.08, 0.12], 0.02) : pairAxis(pts, [0, 0.6], 0.1)), [pts, v]);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const f = frame(ctx, width, height, {
        xMin: lim[0], xMax: lim[1], yMin: lim[0], yMax: lim[1],
        xFormat: (x) => pct(x, 0), yFormat: (y) => pct(y, 0),
        xLabel: v === 'growth' ? `growth a year, ${LABELS[i]}` : `investment share of GDP, ${LABELS[i]}`,
        yLabel: v === 'growth' ? `growth a year, ${LABELS[j]}` : `investment share, ${LABELS[j]}`,
        pad: [28, 14, 34, 46],
      });
      fr.current = f;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(f.X(lim[0]), f.Y(lim[0]));
      ctx.lineTo(f.X(lim[1]), f.Y(lim[1]));
      ctx.stroke();
      ctx.setLineDash([]);
      for (const p of pts) {
        const sel = p.code === hover;
        ctx.beginPath();
        ctx.arc(f.X(p.x), f.Y(p.y), sel ? 5 : 3, 0, 2 * Math.PI);
        ctx.fillStyle = sel ? ECON.text : v === 'growth' ? 'rgba(52, 211, 153, 0.75)' : 'rgba(251, 146, 60, 0.75)';
        ctx.fill();
        if (sel) drawScreenText(ctx, p.name, f.X(p.x) + 7, f.Y(p.y) - 4, { color: ECON.text, baseline: 'bottom', font: TINY_FONT, align: f.X(p.x) > width - 100 ? 'right' : 'left' });
      }
      if (fit) line(ctx, f, [[lim[0], fit.coef[0] + fit.coef[1] * lim[0]], [lim[1], fit.coef[0] + fit.coef[1] * lim[1]]], ECON.price, { width: 2 });
      drawScreenText(ctx, 'same in both decades', f.X(lim[1]) - 4, f.Y(lim[1]) + 4, { color: ECON.muted, align: 'right', font: TINY_FONT });
    },
    [pts, hover, v, fit, lim]
  );

  const r = v === 'growth' ? rGrowth : rInv;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`${v === 'growth' ? 'Growth' : 'Investment'} in the ${LABELS[i]} against the ${LABELS[j]}, correlation ${num(r)}.`}
        onPointerMove={(e) => {
          const f = fr.current;
          if (!f) return;
          const [px, py] = pointerPos(e);
          let best: string | null = null;
          let bd = 64;
          for (const p of pts) {
            const d = (f.X(p.x) - px) ** 2 + (f.Y(p.y) - py) ** 2;
            if (d < bd) {
              bd = d;
              best = p.code;
            }
          }
          setHover(best);
        }}
        onPointerLeave={() => setHover(null)}
      />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={String(pts.length)} label="countries with both decades" />
          <DemoStat value={num(rGrowth)} label="correlation of growth" tone="emerald" />
          <DemoStat value={num(rInv)} label="correlation of investment shares" tone="orange" />
        </div>
        <DemoCallout>
          {i === j ? (
            <>Pick two different decades to compare.</>
          ) : (
            <>
              Growth in the {LABELS[i]} and the {LABELS[j]} has a correlation of only {num(rGrowth)}{rGrowth < 0.2 ? ': almost none' : ''}, while investment
              shares correlate at {num(rInv)}. Countries’ characteristics persist from decade to decade, but their growth rates mostly do not. Easterly,
              Kremer, Pritchett and Summers found correlations of 0.1 to 0.3 across 1960–88 and concluded that luck, such as commodity prices and wars,
              matters as much as policy for growth in any one decade.
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup aria-label="Variable" options={[{ value: 'growth' as Var, label: 'Growth' }, { value: 'inv' as Var, label: 'Investment share' }]} value={v} onValueChange={setV} />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="w-20">First decade</span>
          <OptionGroup aria-label="First decade" options={LABELS.map((l, k) => ({ value: k, label: l }))} value={i} onValueChange={setI} />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="w-20">Second decade</span>
          <OptionGroup aria-label="Second decade" options={LABELS.map((l, k) => ({ value: k, label: l }))} value={j} onValueChange={setJ} />
        </div>
        <DemoNote>
          Penn World Table 11.0, CC BY 4.0: average annual log growth of real GDP per person at constant national prices, and the investment share of
          GDP averaged over each decade (the 2010s run to 2019, before the pandemic). The dashed diagonal marks equal values in both decades; the gold
          line is the least-squares fit. Hover a dot to name it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
