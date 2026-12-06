'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { useCanvas } from '@/components/Calculus/shared/plot';
import { annualGrowth, rollingGrowth, seriesPoints, valueAt } from '@/lib/economic-growth/series';
import { ECON, PART, TINY_FONT, drawScreenText, frame, line, pct } from '../shared/chart';

/**
 * How fast did Britain's industrial revolution happen? Average growth of
 * GDP per person over a sliding window, from medieval England to today,
 * with the classic periods of the revolution marked.
 */

const HEIGHT = 340;
const countryLine = PART.population;
const PERIODS: [number, number][] = [
  [1700, 1760],
  [1760, 1800],
  [1800, 1830],
  [1830, 1870],
  [1870, 1913],
  [1950, 2007],
];

export function BritishAcceleration() {
  const [span, setSpan] = useState(50);
  const pts = useMemo(() => seriesPoints('GBR').filter((p) => p.year >= 1250), []);
  const rolling = useMemo(() => rollingGrowth(pts, span, 5), [pts, span]);
  const periods = PERIODS.map(([a, b]) => {
    const v0 = valueAt(pts, a);
    const v1 = valueAt(pts, b);
    return { a, b, g: v0 != null && v1 != null ? annualGrowth(v0, v1, b - a) : 0 };
  });
  const pre = (() => {
    const v0 = valueAt(pts, 1300);
    const v1 = valueAt(pts, 1700);
    return v0 && v1 ? annualGrowth(v0, v1, 400) : 0;
  })();
  const preValues = rolling.filter((p) => p.year < 1700).map((p) => p.value);
  const highPre = preValues.length ? Math.max(...preValues) : 0;
  const lowPre = preValues.length ? Math.min(...preValues) : 0;
  const spread = highPre - lowPre;

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const f = frame(ctx, width, height, {
        xMin: 1300,
        xMax: 2022,
        yMin: Math.min(-0.015, ...rolling.map((p) => p.value * 1.1)),
        yMax: Math.max(0.035, ...rolling.map((p) => p.value * 1.1)),
        yFormat: (v) => pct(v, 1),
        xFormat: (v) => String(Math.round(v)),
        yLabel: `average growth over the previous ${span} years`,
        pad: [30, 14, 30, 48],
      });
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.4)';
      ctx.beginPath();
      ctx.moveTo(f.left, f.Y(0));
      ctx.lineTo(f.right, f.Y(0));
      ctx.stroke();
      for (const p of periods) {
        ctx.fillStyle = 'rgba(253, 230, 138, 0.12)';
        ctx.fillRect(f.X(p.a), f.top, f.X(p.b) - f.X(p.a), f.bottom - f.top);
        line(ctx, f, [[p.a, p.g], [p.b, p.g]], ECON.price, { width: 3 });
      }
      line(ctx, f, rolling.map((p) => [p.year, p.value]), countryLine, { width: 2.2 });
      drawScreenText(ctx, 'rolling average', f.left + 8, f.top + 2, { color: countryLine, font: TINY_FONT });
      drawScreenText(ctx, 'classic periods', f.left + 8, f.top + 16, { color: ECON.price, font: TINY_FONT });
    },
    [span, rolling],
  );

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`British growth over rolling ${span}-year windows, 1300 to 2022.`} />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={pct(pre, 2)} label="1300–1700" />
          {periods.slice(1, 4).map((p) => (
            <DemoStat key={p.a} value={pct(p.g, 2)} label={`${p.a}–${p.b}`} tone="amber" />
          ))}
        </div>
        <DemoCallout>
          {span < 35 ? (
            <>
              With a {span}-year window the line jumps around: before 1700 the window’s average growth ranges from {pct(lowPre, 1)} to{' '}
              {pct(highPre, 1)} a year, a spread of {pct(spread, 1)}, around an average of almost nothing. Widen the window to see the trend.
            </>
          ) : (
            <>
              Over the gold periods growth rises only fitfully: {pct(periods[0].g, 2)} a year in 1700–60, {pct(periods[2].g, 2)} in 1800–30, a dip,
              then {pct(periods[3].g, 2)} in 1830–70 and {pct(periods[5].g, 2)} in 1950–2007. No single decade stands out as a
              take-off. This is the “slow
              growth” picture of Nicholas Crafts and Knick Harley: the revolution was in the persistence of growth, not its speed.
            </>
          )}
        </DemoCallout>
        <LabeledSlider label="Window length" value={span} displayValue={`${span} years`} min={10} max={100} step={5} onValueChange={setSpan} />
        <DemoNote>
          Maddison Project Database 2023, from Broadberry, Campbell, Klein, Overton and van Leeuwen (2015) up to 1870: England before 1700, Great
          Britain to 1870 and the United Kingdom after. Before 1950 the series is sampled every ten years, with annual values from 1252 to 1500. CC BY 4.0.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
