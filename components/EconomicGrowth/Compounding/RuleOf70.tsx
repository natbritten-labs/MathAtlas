'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { useCanvas } from '@/components/Calculus/shared/plot';
import { doublingTime, ruleOf } from '@/lib/economic-growth/compound';
import { ECON, TINY_FONT, dot, drawScreenText, frame, legend, line, pct } from '../shared/chart';
import { legendSpace } from '../Compounding/legendSpace';

/**
 * Doubling time against the growth rate: the exact answer ln 2 / ln(1 + g)
 * beside the rules of 70 and 72. Slide the rate and read off how many years
 * it takes to double, and how good the shortcut is.
 */

const HEIGHT = 320;
const EXACT = '#34d399';
const R70 = '#fde68a';
const R72 = '#a78bfa';

export function RuleOf70() {
  const [rate, setRate] = useState(2);
  const g = rate / 100;
  const exact = doublingTime(g);
  const r70 = ruleOf(70, g);
  const r72 = ruleOf(72, g);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const f = frame(ctx, width, height, {
        xMin: 0.5,
        xMax: 15,
        yMin: 3,
        yMax: 150,
        yLog: true,
        xFormat: (v) => `${v}%`,
        yFormat: (v) => `${v}`,
        yTicks: [5, 10, 20, 50, 100],
        xLabel: 'growth rate a year',
        yLabel: 'years to double (log scale)',
        pad: [legendSpace(ctx, ['exact: ln 2 / ln(1 + g)', 'rule of 70', 'rule of 72'], 40 + 4, width - 10), 14, 34, 40],
      });
      const xs = Array.from({ length: 300 }, (_, i) => 0.5 + (i / 299) * 14.5);
      line(ctx, f, xs.map((x) => [x, ruleOf(72, x / 100)]), R72, { width: 1.5, dash: [4, 3] });
      line(ctx, f, xs.map((x) => [x, ruleOf(70, x / 100)]), R70, { width: 1.5, dash: [6, 3] });
      line(ctx, f, xs.map((x) => [x, doublingTime(x / 100)]), EXACT, { width: 2.5 });
      dot(ctx, f.X(rate), f.Y(exact), 6, EXACT, ECON.background);
      drawScreenText(ctx, `${exact.toFixed(1)} years`, f.X(rate) + 9, f.Y(exact) - 6, { color: ECON.text, font: TINY_FONT, baseline: 'bottom' });
      legend(ctx, [
        { label: 'exact: ln 2 / ln(1 + g)', color: EXACT },
        { label: 'rule of 70', color: R70 },
        { label: 'rule of 72', color: R72 },
      ], f.left + 4, 6, width - 10);
    },
    [rate]
  );

  const err70 = (r70 - exact) / exact;
  const lifetime = Math.pow(1 + g, 70);

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`At ${rate}% a year income doubles in ${exact.toFixed(1)} years.`} />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${exact.toFixed(1)} yr`} label="exact doubling time" tone="emerald" />
          <DemoStat value={`${r70.toFixed(1)} yr`} label="70 ÷ rate" tone="amber" />
          <DemoStat value={`${r72.toFixed(1)} yr`} label="72 ÷ rate" tone="violet" />
          <DemoStat value={`${lifetime < 100 ? lifetime.toFixed(1) : Math.round(lifetime)}×`} label="growth over 70 years" />
        </div>
        <DemoCallout>
          {rate < 1 ? (
            <>
              At {rate}% a year a doubling takes {Math.round(exact)} years, longer than any lifetime. The rule of 70 is almost exact here (off by{' '}
              {pct(Math.abs(err70), 1)}), because for small g, ln(1 + g) is very nearly g.
            </>
          ) : rate <= 5 ? (
            <>
              At {rate}% a year income doubles every {exact.toFixed(1)} years: {(70 / exact).toFixed(1)} doublings in a seventy-year life, a{' '}
              {lifetime.toFixed(1)}-fold rise. The rule of 70 is off by only {pct(Math.abs(err70), 1)}; the rule of 72 does slightly better near 8%.
            </>
          ) : (
            <>
              At {rate}%, the pace of China in its fastest decades, income doubles every {exact.toFixed(1)} years and multiplies{' '}
              {lifetime < 100 ? lifetime.toFixed(0) : Math.round(lifetime)} times in seventy. At rates this high the rule of 70 starts to undershoot
              (by {pct(Math.abs(err70), 1)}) and 72 is the better shortcut.
            </>
          )}
        </DemoCallout>
        <LabeledSlider label="Growth rate" value={rate} displayValue={`${rate.toFixed(1)}%`} min={0.5} max={15} step={0.1} onValueChange={setRate} />
        <DemoNote>
          Doubling at rate g with yearly compounding takes t = ln 2 / ln(1 + g) years. Since ln 2 ≈ 0.693 and ln(1 + g) ≈ g for small g, t ≈ 69.3 / (100g):
          the rule of 70. The rule of 72 is popular because 72 divides evenly by 2, 3, 4, 6, 8, 9 and 12.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
