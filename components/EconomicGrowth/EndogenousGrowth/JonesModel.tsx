'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { useCanvas } from '@/components/Calculus/shared/plot';
import { balancedGrowth, simulateIdeas, type IdeasParams } from '@/lib/economic-growth/ideas';
import { ECON, PART, TINY_FONT, drawScreenText, frame, line, pct } from '../shared/chart';
import { MathText } from '@/components/shared/MathText';

/**
 * Jones's semi-endogenous growth model, A′ = θ (sL)^λ A^φ, simulated for
 * three hundred years beside Romer's φ = 1. Productivity θ is normalised so
 * that growth starts at 2% with 5% of people in research.
 */

const HEIGHT = 320;
const T = 300;
const BASE_SHARE = 0.05;
const START_GROWTH = 0.02;

function params(phi: number, lambda: number, n: number, share: number): IdeasParams {
  return { theta: START_GROWTH / Math.pow(BASE_SHARE, lambda), lambda, phi, n, researchShare: share, L0: 1 };
}

export function JonesModel() {
  const [phi, setPhi] = useState(0.5);
  const [lambda, setLambda] = useState(1);
  const [n, setN] = useState(0.005);
  const [share, setShare] = useState(0.05);
  const p = params(phi, lambda, n, share);
  const run = useMemo(() => simulateIdeas(params(phi, lambda, n, share), T), [phi, lambda, n, share]);
  const romer = useMemo(() => simulateIdeas(params(1, lambda, n, share), T), [lambda, n, share]);
  const bg = balancedGrowth(p);
  const last = run.rows[run.rows.length - 1];

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const f = frame(ctx, width, height, {
        xMin: 0,
        xMax: T,
        yMin: 0,
        yMax: 0.1,
        yFormat: (v) => pct(v, 0),
        xLabel: 'years',
        yLabel: 'growth of ideas (and income per person), a year',
        pad: [30, 14, 34, 44],
      });
      if (Number.isFinite(bg) && bg <= 0.1) {
        line(ctx, f, [[0, bg], [T, bg]], ECON.price, { width: 1.2, dash: [5, 4] });
        // below the dashed line when there is room: the model's path approaches it from above
        const below = f.Y(bg) + 18 < f.bottom;
        drawScreenText(ctx, `balanced growth λn/(1−φ) = ${pct(bg, 2)}`, f.right - 4, below ? f.Y(bg) + 4 : f.Y(bg) - 14, { color: ECON.price, align: 'right', font: TINY_FONT });
      }
      line(ctx, f, romer.rows.filter((_, i) => i % 4 === 0).map((r) => [r.t, r.growth]), 'rgba(244, 114, 182, 0.8)', { width: 1.8, dash: [6, 3] });
      line(ctx, f, run.rows.filter((_, i) => i % 4 === 0).map((r) => [r.t, r.growth]), PART.tfp, { width: 2.6 });
      drawScreenText(ctx, 'your model', f.left + 8, f.top + 2, { color: PART.tfp, font: TINY_FONT });
      drawScreenText(ctx, `Romer (φ = 1)${romer.explodedAt != null ? `: explodes in year ${Math.round(romer.explodedAt)}` : ''}`, f.left + 8, f.top + 16, { color: '#f9a8d4', font: TINY_FONT });
    },
    [run, romer, bg],
  );

  let callout: React.ReactNode;
  if (run.explodedAt != null) {
    callout = (
      <>
        With φ = {phi.toFixed(2)}, each idea makes the next one so much easier that growth itself accelerates without limit, passing 100% a year in
        year {Math.round(run.explodedAt)}. Ideas feeding on ideas faster than they get harder to find is the engine of the singularity stories in
        the Limits and the Future lesson.
      </>
    );
  } else if (phi >= 1) {
    callout = (
      <>
        With φ = {phi.toFixed(2)} ideas never get harder to find, so there is no balanced growth rate to settle on: growth rises with the number of
        researchers{phi > 1 ? ' and with the stock of ideas itself' : ''}, from {pct(run.rows[0].growth, 2)} to {pct(last.growth, 2)} a year by year {T}
        {n > 0 || phi > 1 ? ', and it would keep accelerating beyond the chart' : ', and stays there while research effort is constant'}.
      </>
    );
  } else if (n === 0) {
    callout = (
      <>
        With no population growth, the number of researchers stops rising, and because ideas get harder to find (φ = {phi.toFixed(2)} &lt; 1) growth
        decays towards zero: {pct(last.growth, 2)} a year by year {T}. In semi-endogenous growth, sustained growth needs a growing number of
        researchers.
      </>
    );
  } else {
    callout = (
      <>
        Growth heads towards λn/(1 − φ) = {pct(bg, 2)} a year, whatever share of people do research ({pct(last.growth, 2)} by year {T}). Raise the research share and growth jumps, then
        drifts back: more research buys a permanently higher level of income, not a permanently faster rate. Romer’s pink line, by contrast,
        {n > 0 ? ' keeps accelerating as the population, and with it the number of researchers, grows.' : ' stays wherever research effort puts it.'}
      </>
    );
  }

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`Growth path over ${T} years for φ = ${phi.toFixed(2)}.`} />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={pct(run.rows[0].growth, 2)} label="growth in year 0" />
          <DemoStat value={run.explodedAt != null ? `explodes, yr ${Math.round(run.explodedAt)}` : pct(last.growth, 2)} label={`growth in year ${T}`} tone="emerald" alarming={run.explodedAt != null} />
          <DemoStat value={Number.isFinite(bg) ? pct(bg, 2) : '∞'} label="balanced growth λn/(1−φ)" tone="amber" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Spillover φ (1 = Romer)" value={phi} displayValue={phi.toFixed(2)} min={-1} max={1.2} step={0.05} onValueChange={setPhi} />
          <LabeledSlider label="Duplication λ" value={lambda} displayValue={lambda.toFixed(2)} min={0.2} max={1} step={0.05} onValueChange={setLambda} />
          <LabeledSlider label="Population growth n" value={n} displayValue={pct(n, 1)} min={0} max={0.03} step={0.001} onValueChange={setN} />
          <LabeledSlider label="Share of people in research" value={share} displayValue={pct(share, 0)} min={0.01} max={0.2} step={0.01} onValueChange={setShare} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => { setPhi(1); }}>Romer: φ = 1</ActionButton>
          <ActionButton onClick={() => { setPhi(0.5); setLambda(1); setN(0.005); setShare(0.05); }}>Reset</ActionButton>
        </div>
        <DemoNote>
          Ideas grow as <MathText>{'A′ = θ (sL)^λ A^φ'}</MathText> with population L growing at n; income per person grows at the same rate as A. θ is set so growth starts at
          2% with 5% of people in research. Simulation stops if growth passes 100% a year.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
