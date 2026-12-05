'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { useCanvas } from '@/components/Calculus/shared/plot';
import { MPD_BENCHMARKS } from '@/lib/economic-growth/data/maddison';
import { benchmark, seriesPoints } from '@/lib/economic-growth/series';
import { compound, counterfactual } from '@/lib/economic-growth/compound';
import { TINY_FONT, countryColor, drawScreenText, frame, legend, line, money, pct } from '../shared/chart';
import { legendSpace } from '../Compounding/legendSpace';
import { mpdSourcesFor } from '@/lib/economic-growth/data/maddison-sources';

/**
 * Robert Barro's thought experiment: had the United States grown a point
 * slower (or faster) every year since 1870, where would it be now? The
 * counterfactual's 2022 income is matched with the country that actually
 * has that income today.
 */

const HEIGHT = 330;
const ALT = '#fde68a';

function closestCountry(value: number): { name: string; value: number } {
  let best = { name: '—', value: 0 };
  let bd = Infinity;
  for (const [code, c] of Object.entries(MPD_BENCHMARKS)) {
    const v = benchmark(code, 2022);
    if (v == null || code === 'USA' || (c.pop[11] ?? 0) < 1000) continue;
    const d = Math.abs(Math.log(v / value));
    if (d < bd) {
      bd = d;
      best = { name: c.name, value: v };
    }
  }
  return best;
}

export function OnePercentagePoint() {
  const [delta, setDelta] = useState(-1);
  const us = useMemo(() => seriesPoints('USA').filter((p) => p.year >= 1870), []);
  const v0 = us[0].value;
  const v1 = us[us.length - 1].value;
  const T = 2022 - 1870;
  const { rate, value } = counterfactual(v0, v1, T, delta / 100);
  const twin = closestCountry(value);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const f = frame(ctx, width, height, {
        xMin: 1870,
        xMax: 2022,
        yMin: 500,
        yMax: 1500000,
        yLog: true,
        yFormat: money,
        xFormat: (v) => String(Math.round(v)),
        yTicks: [1000, 10000, 100000, 1000000],
        yLabel: 'GDP per person, 2011 $ (log scale)',
        pad: [legendSpace(ctx, ['United States, actual', `${pct(rate + delta / 100, 2)} a year instead of ${pct(rate, 2)}`], 52 + 4, width - 10), 14, 30, 52],
      });
      line(ctx, f, us.map((p) => [p.year, p.value]), countryColor('USA'), { width: 2 });
      line(ctx, f, [[1870, v0], [2022, v1]], countryColor('USA'), { width: 1, dash: [3, 3], alpha: 0.6 });
      const alt = Array.from({ length: T + 1 }, (_, t) => [1870 + t, compound(v0, rate + delta / 100, t)] as [number, number]);
      line(ctx, f, alt, ALT, { width: 2.4 });
      drawScreenText(ctx, money(value), f.right - 4, f.Y(value) + (delta < 0 ? 4 : -4), { color: ALT, align: 'right', baseline: delta < 0 ? 'top' : 'bottom', font: TINY_FONT });
      legend(ctx, [
        { label: 'United States, actual', color: countryColor('USA') },
        { label: `${pct(rate + delta / 100, 2)} a year instead of ${pct(rate, 2)}`, color: ALT },
      ], f.left + 4, 6, width - 10);
    },
    [delta]
  );

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`US income per person since 1870 and a path growing ${delta} points a year differently, ending at ${money(value)}.`} />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={money(v1)} label="US, 2022 (actual)" />
          <DemoStat value={pct(rate, 2)} label="actual growth since 1870" />
          <DemoStat value={money(value)} label="counterfactual, 2022" tone="amber" />
          <DemoStat value={`${(value / v1).toFixed(2)}×`} label="of actual income" tone="emerald" />
        </div>
        <DemoCallout>
          {Math.abs(delta) < 0.05 ? (
            <>Move the slider to change US growth by a fraction of a point every year since 1870.</>
          ) : delta < 0 ? (
            <>
              Growing {Math.abs(delta).toFixed(1)} points slower each year, from {pct(rate, 1)} to {pct(rate + delta / 100, 1)}, the United States would
              have ended at {money(value)} per person in 2022, about the income of {twin.name} today ({money(twin.value)}). A difference too small to
              notice in any one year compounds into the difference between a rich country and a poor one.
            </>
          ) : (
            <>
              Growing {delta.toFixed(1)} points faster every year, the United States would now have {money(value)} per person,{' '}
              {(value / v1).toFixed(1)} times its actual income and far beyond any country on earth. That is why growth economists care so much about
              tenths of a percentage point.
            </>
          )}
        </DemoCallout>
        <LabeledSlider label="Change in growth every year since 1870" value={delta} displayValue={`${delta > 0 ? '+' : ''}${delta.toFixed(1)} points`} min={-2} max={2} step={0.1} onValueChange={setDelta} />
        <DemoNote>
          US GDP per person, Maddison Project Database 2023, CC BY 4.0. The counterfactual compounds the constant rate that links 1870 to 2022, plus
          the change. The matching country is the one with the nearest 2022 income among countries of over a million people. {mpdSourcesFor(['USA'])}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
