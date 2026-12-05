'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { useCanvas } from '@/components/Calculus/shared/plot';
import { DECADES, decadeGrowth } from '@/lib/economic-growth/miracles';
import { PART, TINY_FONT, drawScreenText, frame, line, pct } from '../shared/chart';
import { MathText } from '@/components/shared/MathText';

/**
 * Romer's model says growth is proportional to the number of researchers.
 * Research effort in the US has risen many times over since 1960, so the
 * model predicts ever-faster growth. Set the growth of research effort and
 * compare the prediction with US growth of GDP per person, decade by decade.
 */

const HEIGHT = 320;

export function ScaleEffect() {
  const [r, setR] = useState(0.04);
  const actual = DECADES.map(([a, b]) => ({ a, b, g: decadeGrowth('USA', [a, b]) ?? 0 }));
  const base = actual[0].g;
  // Romer: g(t) = base × researchers(t)/researchers(1965)
  const predicted = (year: number) => base * Math.exp(r * (year - 1965));
  const last = predicted(2015);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const f = frame(ctx, width, height, {
        xMin: 1960,
        xMax: 2020,
        yMin: 0,
        yMax: Math.min(0.25, Math.max(0.05, last * 1.1)),
        yFormat: (v) => pct(v, 0),
        xFormat: (v) => String(Math.round(v)),
        yLabel: 'growth of GDP per person, a year',
        pad: [30, 14, 30, 44],
      });
      for (const d of actual) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
        ctx.fillRect(f.X(d.a) + 3, f.Y(Math.max(0, d.g)), f.X(d.b) - f.X(d.a) - 6, f.Y(0) - f.Y(Math.max(0, d.g)));
        drawScreenText(ctx, pct(d.g, 1), (f.X(d.a) + f.X(d.b)) / 2, f.Y(Math.max(0, d.g)) - 14, { color: '#7dd3fc', align: 'center', font: TINY_FONT });
      }
      const xs = Array.from({ length: 121 }, (_, i) => 1960 + i / 2);
      line(ctx, f, xs.map((x) => [x, predicted(x)]), PART.tfp, { width: 2.4 });
      drawScreenText(ctx, 'Romer’s prediction', f.left + 8, f.top + 4, { color: PART.tfp, font: TINY_FONT });
      drawScreenText(ctx, 'actual US growth, by decade', f.left + 8, f.top + 18, { color: '#7dd3fc', font: TINY_FONT });
    },
    [r],
  );

  const multiple = Math.exp(r * 50);
  const avg = actual.slice(1).reduce((s, d) => s + d.g, 0) / (actual.length - 1);

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`Romer's model predicts growth of ${pct(last, 1)} by 2015; actual US growth averaged ${pct(avg, 1)}.`} />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${multiple.toFixed(1)}×`} label="research effort, 1965 to 2015" />
          <DemoStat value={pct(last, 1)} label="Romer’s growth for 2015" tone="emerald" />
          <DemoStat value={pct(actual[actual.length - 1].g, 1)} label="actual, 2010–19" tone="cyan" />
        </div>
        <DemoCallout>
          {r < 0.005 ? (
            <>With research effort flat, Romer’s model predicts flat growth, close to what happened. But research effort did not stay flat.</>
          ) : (
            <>
              Research effort growing {pct(r, 1)} a year multiplies the number of researchers {multiple.toFixed(1)} times in fifty years, and
              Romer’s model multiplies the growth rate by the same factor, to {pct(last, 1)} a year by 2015. Actual US growth went the other way, from{' '}
              {pct(actual[0].g, 1)} in the 1960s to {pct(actual[actual.length - 1].g, 1)} in the 2010s. Charles Jones made this point in 1995: the
              scale effect is contradicted by the data, so ideas must be getting harder to find.
            </>
          )}
        </DemoCallout>
        <LabeledSlider label="Growth of research effort, a year" value={r} displayValue={pct(r, 1)} min={0} max={0.06} step={0.001} onValueChange={setR} />
        <DemoNote>
          Bars: growth of real GDP per person in the United States, Penn World Table 11.0 (rgdpna / pop). The green line scales the 1960s rate by the
          number of researchers, as <MathText>{'A′/A = θ L_A'}</MathText> predicts. The default of 4% a year is illustrative: Bloom, Jones, Van Reenen and Webb (2020) document
          research effort in the US rising many times over since the 1930s while growth did not rise.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
