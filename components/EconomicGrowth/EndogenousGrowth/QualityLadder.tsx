'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { useCanvas } from '@/components/Calculus/shared/plot';
import { simulateLadder } from '@/lib/economic-growth/schumpeter';
import { ECON, PART, TINY_FONT, drawScreenText, frame, line, pct } from '../shared/chart';
import { MathText } from '@/components/shared/MathText';

/**
 * Aghion and Howitt's quality ladder: thirty sectors, each led by one firm
 * until an innovator arrives with a better product and replaces it. Each
 * faint staircase is a sector; the bold line is the economy's average.
 */

const HEIGHT = 320;
const SECTORS = 30;
const YEARS = 100;

export function QualityLadder() {
  const [rate, setRate] = useState(0.1);
  const [step, setStep] = useState(1.2);
  const [seed, setSeed] = useState(1);
  const run = useMemo(() => simulateLadder({ sectors: SECTORS, rate, step, years: YEARS, seed }), [rate, step, seed]);
  const expected = (1 - Math.exp(-rate)) * Math.log(step);
  const realised = run.mean[YEARS] / YEARS;
  const turnover = run.replacements.slice(1).reduce((s, v) => s + v, 0) / (YEARS * SECTORS);
  const yMax = Math.max(0.5, ...run.logQ[YEARS]) * 1.05;

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const f = frame(ctx, width, height, {
        xMin: 0,
        xMax: YEARS,
        yMin: 0,
        yMax,
        xLabel: 'years',
        yLabel: 'log productivity of each sector',
        yFormat: (v) => v.toFixed(1),
        pad: [30, 14, 34, 40],
      });
      for (let s = 0; s < SECTORS; s++) {
        const pts: [number, number][] = [];
        for (let t = 0; t <= YEARS; t++) {
          if (t > 0) pts.push([t, run.logQ[t - 1][s]]);
          pts.push([t, run.logQ[t][s]]);
        }
        line(ctx, f, pts, `hsla(${(s * 137.5) % 360}, 70%, 65%, 0.35)`, { width: 1 });
      }
      line(ctx, f, run.mean.map((v, t) => [t, v]), PART.tfp, { width: 3 });
      line(ctx, f, [[0, 0], [YEARS, expected * YEARS]], ECON.price, { width: 1.2, dash: [5, 4] });
      drawScreenText(ctx, 'average', f.left + 8, f.top + 2, { color: PART.tfp, font: TINY_FONT });
      drawScreenText(ctx, 'expected (1 − e^(−μ)) ln γ', f.left + 8, f.top + 16, { color: ECON.price, font: TINY_FONT });
    },
    [run, expected, yMax],
  );

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`Quality ladders in ${SECTORS} sectors; average growth ${pct(realised, 2)} a year.`} />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={pct(realised, 2)} label="realised growth a year" tone="emerald" />
          <DemoStat value={pct(expected, 2)} label="expected growth" tone="amber" />
          <DemoStat value={pct(turnover, 1)} label="leaders replaced a year" tone="rose" />
          <DemoStat value={turnover > 0 ? `${Math.round(1 / turnover)} yrs` : '∞'} label="average reign of a leader" />
        </div>
        <DemoCallout>
          {rate === 0 ? (
            <>No innovation, no growth: every incumbent keeps its market forever and productivity never moves.</>
          ) : (
            <>
              Each year about {pct(turnover, 0)} of market leaders are displaced by an innovator with a product {pct(step - 1, 0)} better. No sector
              grows smoothly, yet the average climbs at close to {pct(expected, 2)} a year. Growth and the destruction of incumbents are the same
              process: the faster the economy grows, the shorter the reign of each leader
              {rate > 0.3 ? ', and the weaker the incentive to innovate if innovators expect to be replaced so quickly' : ''}.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Innovation rate μ per sector per year" value={rate} displayValue={rate.toFixed(2)} min={0} max={0.5} step={0.01} onValueChange={setRate} />
          <LabeledSlider label="Size of each step γ" value={step} displayValue={`${step.toFixed(2)}×`} min={1.01} max={1.6} step={0.01} onValueChange={setStep} />
        </div>
        <ActionButton onClick={() => setSeed((s) => s + 1)}>Run again</ActionButton>
        <DemoNote>
          Each sector innovates in a year with probability <MathText>{'1 − e^(−μ)'}</MathText>; an innovation multiplies its productivity by γ and replaces the leader. Average
          log productivity grows at (<MathText>{'1 − e^(−μ)'}</MathText>) ln γ ≈ μ ln γ. After Aghion and Howitt (Econometrica, 1992).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
