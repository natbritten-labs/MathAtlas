'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { useCanvas } from '@/components/Calculus/shared/plot';
import { MPD_BENCHMARKS } from '@/lib/economic-growth/data/maddison';
import { annualGrowth, seriesPoints, valueAt } from '@/lib/economic-growth/series';
import { mpdSourcesFor } from '@/lib/economic-growth/data/maddison-sources';
import { ECON, TINY_FONT, countryColor, dot, drawScreenText, frame, line, money, pct, withAlpha } from '../shared/chart';
import { MathText } from '@/components/shared/MathText';

/**
 * Pick a country and two dates; the demo measures the average annual growth
 * of income per person between them, and what that rate means over a single
 * lifetime of seventy years.
 */

const HEIGHT = 300;
const CODES = ['GBR', 'NLD', 'ITA', 'ESP', 'SWE', 'CHN', 'JPN', 'IND', 'USA'];

export function GrowthBetweenDates() {
  const [code, setCode] = useState('GBR');
  const pts = useMemo(() => seriesPoints(code), [code]);
  const first = Math.max(1000, pts.find((p) => p.year >= 1000)?.year ?? pts[0].year);
  const [a, setA] = useState(1300);
  const [b, setB] = useState(1700);
  const start = Math.max(first, Math.min(a, 2021));
  const end = Math.max(start + 1, Math.min(b, 2022));
  const v0 = valueAt(pts, start);
  const v1 = valueAt(pts, end);
  const g = v0 != null && v1 != null ? annualGrowth(v0, v1, end - start) : 0;
  const lifetime = Math.pow(1 + g, 70);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const shown = pts.filter((p) => p.year >= first);
      const f = frame(ctx, width, height, {
        xMin: first,
        xMax: 2022,
        yMin: 300,
        yMax: 100000,
        yLog: true,
        yFormat: money,
        xFormat: (v) => String(Math.round(v)),
        yLabel: 'GDP per person (log scale)',
        pad: [26, 14, 30, 50],
      });
      ctx.fillStyle = withAlpha('#34d399', 0.1);
      ctx.fillRect(f.X(start), f.top, f.X(end) - f.X(start), f.bottom - f.top);
      line(ctx, f, shown.map((p) => [p.year, p.value]), countryColor(code), { width: 1.8 });
      if (v0 != null && v1 != null) {
        line(ctx, f, [[start, v0], [end, v1]], '#34d399', { width: 2.5, dash: [5, 3] });
        dot(ctx, f.X(start), f.Y(v0), 5, '#34d399', ECON.background);
        dot(ctx, f.X(end), f.Y(v1), 5, '#34d399', ECON.background);
        drawScreenText(ctx, `${pct(g, 2)} a year`, (f.X(start) + f.X(end)) / 2, Math.min(f.Y(v0), f.Y(v1)) - 18, {
          color: '#6ee7b7',
          align: 'center',
          font: TINY_FONT,
        });
      }
    },
    [code, start, end]
  );

  let verdict: React.ReactNode;
  if (g < 0) {
    verdict = <>Income per person fell over this stretch. Long declines were common before 1800, after wars, famines or the loss of trade.</>;
  } else if (g < 0.002) {
    verdict = (
      <>
        At {pct(g, 2)} a year, income takes {g > 0 ? Math.round(Math.log(2) / Math.log(1 + g)) : '∞'} years to double. Over a seventy-year life it
        rises by {pct(lifetime - 1, 0)}: nobody would notice. This is what growth looked like nearly everywhere before 1800.
      </>
    );
  } else if (g < 0.01) {
    verdict = (
      <>
        {pct(g, 2)} a year is slow by modern standards but fast by medieval ones: income doubles in about {Math.round(Math.log(2) / Math.log(1 + g))}{' '}
        years and rises {lifetime.toFixed(1)}-fold over a lifetime.
      </>
    );
  } else {
    verdict = (
      <>
        {pct(g, 2)} a year doubles income every {Math.round(Math.log(2) / Math.log(1 + g))} years, so someone living seventy years sees it multiply{' '}
        {lifetime.toFixed(1)} times. Each generation is far richer than its parents: something no society experienced before the nineteenth century.
      </>
    );
  }

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`${MPD_BENCHMARKS[code].name}: GDP per person grew ${pct(g, 2)} a year from ${start} to ${end}.`} />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={v0 != null ? money(v0) : '—'} label={`in ${start}`} />
          <DemoStat value={v1 != null ? money(v1) : '—'} label={`in ${end}`} />
          <DemoStat value={pct(g, 2)} label="average growth a year" tone="emerald" />
          <DemoStat value={`${lifetime.toFixed(2)}×`} label="over a 70-year life" />
        </div>
        <DemoCallout>{verdict}</DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="From" value={start} min={first} max={2021} onValueChange={(v) => setA(Math.min(v, end - 1))} />
          <LabeledSlider label="To" value={end} min={first + 1} max={2022} onValueChange={(v) => setB(Math.max(v, start + 1))} />
        </div>
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          Country
          <select className="rounded border bg-background px-2 py-1 text-foreground" value={code} onChange={(e) => setCode(e.target.value)}>
            {CODES.map((c) => (
              <option key={c} value={c}>
                {MPD_BENCHMARKS[c].name}
              </option>
            ))}
          </select>
        </label>
        <DemoNote>
          Growth is the constant annual rate that takes the first value to the second, <MathText>{'(v₁ / v₀)^(1/years) − 1'}</MathText>, with values between estimates
          interpolated on the log scale. Maddison Project Database 2023 (Bolt and van Zanden 2024), CC BY 4.0. {mpdSourcesFor(CODES)}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
