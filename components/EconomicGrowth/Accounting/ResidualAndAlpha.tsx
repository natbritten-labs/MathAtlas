'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { useCanvas } from '@/components/Calculus/shared/plot';
import { growthAccount, periodLabourShare } from '@/lib/economic-growth/accounting';
import { pwtName } from '@/lib/economic-growth/pwt';
import { ECON, PART, TINY_FONT, dot, drawScreenText, frame, line, pct, vMarker } from '../shared/chart';

/**
 * How big the Solow residual is depends on how much weight capital gets.
 * Slide α and watch TFP's share of US (or another country's) growth since
 * 1960 shrink as capital is credited with more.
 */

const HEIGHT = 300;
const CHOICES = ['USA', 'GBR', 'JPN', 'KOR'];

export function ResidualAndAlpha() {
  const [code, setCode] = useState('USA');
  const [alpha, setAlpha] = useState(0.35);
  const g = growthAccount(code, 1960, 2019, alpha);
  const share = g && g.output > 0 ? g.tfp / g.output : 0;
  const measured = periodLabourShare(code, 1960, 2019);
  const measuredAlpha = measured != null ? 1 - measured : null;

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const f = frame(ctx, width, height, {
        xMin: 0.1,
        xMax: 0.7,
        yMin: -0.4,
        yMax: 1,
        xFormat: (v) => v.toFixed(1),
        yFormat: (v) => `${Math.round(v * 100)}%`,
        xLabel: 'capital share α',
        yLabel: 'share of growth left to TFP',
        pad: [30, 14, 34, 48],
      });
      const pts: [number, number][] = [];
      for (let a = 0.1; a <= 0.7001; a += 0.01) {
        const r = growthAccount(code, 1960, 2019, a);
        if (r && r.output > 0) pts.push([a, r.tfp / r.output]);
      }
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.4)';
      ctx.beginPath();
      ctx.moveTo(f.left, f.Y(0));
      ctx.lineTo(f.right, f.Y(0));
      ctx.stroke();
      line(ctx, f, pts, PART.tfp, { width: 2.4 });
      if (measuredAlpha != null) {
        vMarker(ctx, f, measuredAlpha, '', ECON.price);
        drawScreenText(ctx, `measured α = ${measuredAlpha.toFixed(2)}`, f.X(measuredAlpha) + 4, f.bottom - 16, { color: ECON.price, font: TINY_FONT });
      }
      line(ctx, f, [[0.1, 0.875], [0.7, 0.875]], 'rgba(244, 114, 182, 0.7)', { width: 1.2, dash: [5, 4] });
      drawScreenText(ctx, 'Solow (1957): 87.5%, US 1909–49', f.right - 4, f.Y(0.875) - 14, { color: '#f9a8d4', align: 'right', font: TINY_FONT });
      dot(ctx, f.X(alpha), f.Y(share), 6, PART.tfp, ECON.background);
    },
    [code, alpha],
  );

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`TFP share of growth in ${pwtName(code)} 1960–2019 for capital share ${alpha.toFixed(2)}: ${pct(share, 0)}.`} />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={g ? pct(g.output, 2) : '—'} label="output per worker, a year" />
          <DemoStat value={g ? pct(g.capital, 2) : '—'} label="capital per worker, a year" tone="orange" />
          <DemoStat value={g ? pct(g.tfp, 2) : '—'} label="TFP residual, a year" tone="emerald" />
          <DemoStat value={pct(share, 0)} label="TFP’s share of growth" tone="emerald" />
        </div>
        <DemoCallout>
          {share > 0.6 ? (
            <>
              With α = {alpha.toFixed(2)}, capital gets little credit and {pct(share, 0)} of {pwtName(code)}’s growth is unexplained,{' '}
              {share >= 0.8 ? 'close to' : 'though still short of'} the seven-eighths Solow found for 1909–49
              {share >= 0.8 ? '' : ', partly because rising schooling now claims a share too'}. Capital per worker grew {g ? pct(g.capital, 1) : ''} a year, but a small α turns that into a small
              contribution.
            </>
          ) : share > 0.2 ? (
            <>
              At α = {alpha.toFixed(2)} the residual is {pct(share, 0)} of growth. National accounts put capital’s share of income near one third in
              most rich countries, which is why the standard answer is that roughly half of long-run growth in output per worker is productivity.
            </>
          ) : (
            <>
              Crediting capital with α = {alpha.toFixed(2)} leaves almost nothing, or less than nothing, for productivity. Some economists (Mankiw, Romer
              and Weil 1992; the endogenous-growth models of the 1980s) argued that a broad notion of capital, with spillovers, deserves a share this
              large. The residual is only as good as the weights.
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup aria-label="Country" options={CHOICES.map((c) => ({ value: c, label: pwtName(c) }))} value={code} onValueChange={setCode} />
        </div>
        <LabeledSlider label="Capital share α" value={alpha} displayValue={alpha.toFixed(2)} min={0.1} max={0.7} step={0.01} onValueChange={setAlpha} />
        <DemoNote>
          Growth of output per person engaged, 1960–2019, Penn World Table 11.0. TFP share = residual ÷ output growth, where the residual is output
          growth minus α × capital growth minus (1 − α) × schooling growth. The gold line marks the α implied by PWT’s measured labour share.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
