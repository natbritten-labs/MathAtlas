'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { useCanvas } from '@/components/Calculus/shared/plot';
import { researchChartRange, researchProductivity } from '@/lib/economic-growth/ideas';
import { PART, TINY_FONT, drawScreenText, frame, line, pct } from '../shared/chart';

/**
 * Bloom, Jones, Van Reenen and Webb's accounting (AER 2020): research
 * productivity is idea output (a growth rate) divided by research effort.
 * Enter how much effort rose and how growth changed, and read off how fast
 * ideas are getting harder to find, and the φ that implies.
 */

const HEIGHT = 280;

export function IdeasHarder() {
  const [multiple, setMultiple] = useState(18);
  const [years, setYears] = useState(43);
  const [g0, setG0] = useState(0.35);
  const [g1, setG1] = useState(0.35);
  const r = researchProductivity(multiple, years, g0, g1);
  const range = researchChartRange(multiple, g0, g1);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const f = frame(ctx, width, height, {
        xMin: 0,
        xMax: years,
        yMin: range[0],
        yMax: range[1],
        yLog: true,
        xLabel: 'years',
        yFormat: (v) => (v >= 1 ? `${v}×` : `${v}×`),
        pad: [30, 14, 34, 44],
      });
      const xs = Array.from({ length: 51 }, (_, i) => (years * i) / 50);
      line(ctx, f, xs.map((t) => [t, Math.pow(multiple, t / years)]), PART.population, { width: 2.2 });
      line(ctx, f, xs.map((t) => [t, Math.pow(g1 / g0, t / years)]), PART.output, { width: 1.6, dash: [5, 4] });
      line(ctx, f, xs.map((t) => [t, Math.pow(1 / r.factor, t / years)]), '#f43f5e', { width: 2.4 });
      drawScreenText(ctx, 'research effort', f.left + 8, f.top + 2, { color: PART.population, font: TINY_FONT });
      drawScreenText(ctx, 'idea output (growth rate)', f.left + 8, f.top + 16, { color: PART.output, font: TINY_FONT });
      drawScreenText(ctx, 'research productivity', f.left + 8, f.top + 30, { color: '#fb7185', font: TINY_FONT });
    },
    [multiple, years, g0, g1, r.factor, range],
  );

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`Research productivity falls by a factor of ${r.factor.toFixed(1)} over ${years} years.`} />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`÷${r.factor.toFixed(1)}`} label="research productivity" alarming={r.factor > 1} />
          <DemoStat value={pct(-r.annual, 1)} label="change a year" tone="rose" />
          <DemoStat value={Number.isFinite(r.impliedPhi) ? r.impliedPhi.toFixed(2) : '—'} label="implied φ (with λ = 1)" tone="amber" />
        </div>
        <DemoCallout>
          {r.factor <= 1 ? (
            <>With these numbers research productivity did not fall: idea output kept pace with effort. That is what Romer’s φ = 1 would predict.</>
          ) : (
            <>
              Effort rose {multiple.toFixed(0)}-fold while growth went from {pct(g0, 1)} to {pct(g1, 1)} a year, so each researcher produces{' '}
              {r.factor.toFixed(1)} times less growth than at the start: ideas got {pct(r.annual, 1)} a year harder to find. Keeping growth steady
              with rising effort means φ = {r.impliedPhi.toFixed(2)} in Jones’s model, {r.impliedPhi < 0.9 ? 'well below' : 'close to'} Romer’s 1.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Rise in research effort" value={multiple} displayValue={`${multiple.toFixed(0)}×`} min={1} max={50} step={1} onValueChange={setMultiple} />
          <LabeledSlider label="Over how many years" value={years} min={5} max={100} onValueChange={setYears} />
          <LabeledSlider label="Growth of idea output at the start" value={g0} displayValue={pct(g0, 1)} min={0.005} max={0.5} step={0.005} onValueChange={setG0} />
          <LabeledSlider label="Growth of idea output at the end" value={g1} displayValue={pct(g1, 1)} min={0.005} max={0.5} step={0.005} onValueChange={setG1} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            onClick={() => {
              setMultiple(18);
              setYears(43);
              setG0(0.35);
              setG1(0.35);
            }}
          >
            Moore’s law
          </ActionButton>
        </div>
        <DemoNote>
          Research productivity = idea output ÷ research effort, where idea output is a growth rate (for chips, the 35% a year that doubles density
          every two years). The Moore’s law preset uses Bloom, Jones, Van Reenen and Webb’s (2020) headline that the number of researchers needed to
          keep that doubling going is more than 18 times larger than in the early 1970s; 43 years takes the comparison to the mid-2010s. Implied φ
          solves (1 − φ) g = λ × growth of effort, the condition for constant growth g.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
