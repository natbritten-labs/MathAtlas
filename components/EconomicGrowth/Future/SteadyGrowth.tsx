'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { useCanvas } from '@/components/Calculus/shared/plot';
import { tfpByPeriod, trendFit } from '@/lib/economic-growth/future';
import { pwtName } from '@/lib/economic-growth/pwt';
import { seriesPoints, valueAt } from '@/lib/economic-growth/series';
import { mpdSourcesFor } from '@/lib/economic-growth/data/maddison-sources';
import { ECON, PART, TINY_FONT, countryColor, drawScreenText, frame, line, money, pct, withAlpha } from '../shared/chart';

/**
 * Top: US GDP per person since 1870 on a log scale, with a constant-growth
 * trend fitted over a window the reader chooses and extended to 2050.
 * Bottom: TFP growth by period from the Penn World Table, for the US or
 * another rich economy.
 */

const HEIGHT = 440;
const TFP_CODES = ['USA', 'GBR', 'DEU', 'FRA', 'JPN', 'KOR'];

export function SteadyGrowth() {
  const us = useMemo(() => seriesPoints('USA').filter((p) => p.year >= 1870), []);
  const [from, setFrom] = useState(1870);
  const [to, setTo] = useState(1970);
  const [code, setCode] = useState('USA');
  const lo = Math.min(from, to - 10);
  const hi = Math.max(to, from + 10);
  const fit = useMemo(() => trendFit(us, lo, hi), [us, lo, hi]);
  const tfp = useMemo(() => tfpByPeriod(code), [code]);
  const actual2022 = valueAt(us, 2022) ?? 0;
  const gap = fit ? actual2022 / fit.at(2022) - 1 : 0;
  const recent = trendFit(us, 2007, 2022);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const split = Math.round(height * 0.62);
      const f = frame(ctx, width, height, {
        xMin: 1870, xMax: 2050, yMin: 2000, yMax: 200000, yLog: true, yFormat: money, xFormat: (v) => String(Math.round(v)),
        yLabel: 'US GDP per person, 2011 $ (log scale)', pad: [28, 14, 24, 50], size: [width, split],
      });
      ctx.fillStyle = withAlpha('#34d399', 0.1);
      ctx.fillRect(f.X(lo), f.top, f.X(hi) - f.X(lo), f.bottom - f.top);
      if (fit) {
        line(ctx, f, [[1870, fit.at(1870)], [2050, fit.at(2050)]], ECON.price, { width: 1.8, dash: [6, 4] });
        // below the trend along the label's whole width (the line rises to the right)
        const trendLabel = `trend ${pct(fit.rate, 2)} a year`;
        ctx.font = TINY_FONT;
        const labelLeft = f.invX(f.X(2050) - 4 - ctx.measureText(trendLabel).width);
        drawScreenText(ctx, trendLabel, f.X(2050) - 4, f.Y(fit.at(labelLeft)) + 6, { color: ECON.price, align: 'right', font: TINY_FONT });
      }
      line(ctx, f, us.map((p) => [p.year, p.value]), countryColor('USA'), { width: 2 });
      // bottom: TFP growth by period
      const lim = Math.max(0.02, ...tfp.map((t) => Math.abs(t.growth)));
      const g = frame(ctx, width, height, {
        xMin: 1960, xMax: 2023, yMin: -lim * 1.1, yMax: lim * 1.1, xTicks: [1960, 1970, 1980, 1990, 2000, 2010, 2019, 2023],
        xFormat: (v) => String(v), yFormat: (v) => pct(v, 1), pad: [26, 14, 26, 50], origin: [0, split], size: [width, height - split], noClear: true,
      });
      for (const t of tfp) {
        ctx.fillStyle = t.growth >= 0 ? PART.tfp : '#f43f5e';
        ctx.globalAlpha = 0.8;
        const x0 = g.X(t.from) + 2;
        const x1 = g.X(t.to) - 2;
        ctx.fillRect(x0, Math.min(g.Y(0), g.Y(t.growth)), x1 - x0, Math.abs(g.Y(t.growth) - g.Y(0)));
        ctx.globalAlpha = 1;
        if (x1 - x0 > 30) drawScreenText(ctx, pct(t.growth, 1), (x0 + x1) / 2, t.growth >= 0 ? g.Y(t.growth) - 13 : g.Y(t.growth) + 2, { color: ECON.text, align: 'center', font: TINY_FONT });
      }
      drawScreenText(ctx, `TFP growth a year, ${pwtName(code)} (Penn World Table)`, g.left + 4, g.top - 18, { color: PART.tfp, font: TINY_FONT });
    },
    [us, fit, lo, hi, tfp, code]
  );

  const slowdown = tfp.length >= 2 ? tfp[0].growth - tfp.filter((t) => t.from >= 2000).reduce((s, t, _, a) => s + t.growth / a.length, 0) : 0;

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`US GDP per person 1870 to 2022 with a ${fit ? pct(fit.rate, 2) : ''} trend fitted over ${lo}–${hi}; TFP growth by period.`} />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fit ? pct(fit.rate, 2) : '—'} label={`trend growth, ${lo}–${hi}`} tone="amber" />
          <DemoStat value={`${gap >= 0 ? '+' : ''}${pct(gap, 0)}`} label="2022 actual vs that trend" alarming={gap < -0.1} />
          <DemoStat value={recent ? pct(recent.rate, 2) : '—'} label="trend since 2007" />
          <DemoStat value={tfp[0] ? pct(tfp[0].growth, 1) : '—'} label={`TFP growth in the 1960s, ${pwtName(code)}`} tone="emerald" />
        </div>
        <DemoCallout>
          {Math.abs(gap) < 0.1 ? (
            <>
              A trend fitted to {lo}–{hi} grows at {pct(fit?.rate ?? 0, 2)} a year and lands within {pct(Math.abs(gap), 0)} of where the US actually was in
              2022. For a century and a half, through depressions and world wars, American income per person has stayed remarkably close to one straight
              line, the most famous fact in Charles Jones’s “The Facts of Economic Growth” (2016).
            </>
          ) : (
            <>
              Fitted to {lo}–{hi}, the trend is {pct(fit?.rate ?? 0, 2)} a year, and 2022 sits {pct(Math.abs(gap), 0)} {gap < 0 ? 'below' : 'above'} it. Since 2007 the
              US has grown at only {pct(recent?.rate ?? 0, 2)}. In the bottom panel, {pwtName(code)}’s TFP growth was {slowdown > 0 ? `${pct(slowdown, 1)} a year faster in the 1960s than since 2000` : 'not faster in the 1960s than since 2000'},
              the slowdown Robert Gordon argues is permanent.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Fit the trend from" value={from} min={1870} max={2012} onValueChange={setFrom} />
          <LabeledSlider label="to" value={to} min={1880} max={2022} onValueChange={setTo} />
        </div>
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          TFP for
          <select className="rounded border bg-background px-2 py-1 text-foreground" value={code} onChange={(e) => setCode(e.target.value)}>
            {TFP_CODES.map((c) => (
              <option key={c} value={c}>
                {pwtName(c)}
              </option>
            ))}
          </select>
        </label>
        <DemoNote>
          Top: Maddison Project Database 2023, CC BY 4.0; the trend is a least-squares line through log GDP per person over the shaded years. {mpdSourcesFor(['USA'])} Bottom:
          Penn World Table 11.0 TFP at constant national prices (rtfpna), CC BY 4.0, average annual log growth between benchmark years; the last bar,
          2019–2023, includes the pandemic.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
