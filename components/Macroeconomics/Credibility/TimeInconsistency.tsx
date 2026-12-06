'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawPoint, drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/shared/economicsPalette';
import { barroGordonOutcomes, bestResponse, type BarroGordon } from '@/lib/macroeconomics/credibility';
import { SMALL_FONT, chartView, clearChart, drawAxes, drawPath, fmt } from '../shared/chart';

/**
 * Kydland and Prescott's time-inconsistency problem in Barro and Gordon's
 * form. A central bank that wants output above potential is tempted to
 * surprise people with inflation. The public knows it, expects the
 * inflation, and the surprise never comes: the economy ends up with the
 * same output and more inflation. Only commitment escapes.
 */


const tick = (v: number) => fmt(v, Number.isInteger(Math.round(v * 1000) / 1000) ? 0 : 1);

export function TimeInconsistency() {
  const [m, setM] = useState<BarroGordon>({ lambda: 1, ambition: 2, theta: 1 });
  const set = (k: keyof BarroGordon) => (v: number) => setM((x) => ({ ...x, [k]: v }));
  const o = barroGordonOutcomes(m);
  const bias = o.discretion.pi;
  const yMax = Math.min(40, Math.max(4, Math.ceil(bias * 1.8)));

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = chartView(width, height, { xMin: 0, xMax: yMax, yMin: 0, yMax });
      clearChart(ctx, width, height);
      drawAxes(ctx, view, { xLabel: 'Inflation the public expects (%)', yLabel: 'Inflation the central bank chooses (%)', xFormat: tick, yFormat: tick });
      drawPath(ctx, view, [[0, 0], [yMax, yMax]], { color: ECON.muted, width: 1.2, dash: [4, 4] });
      drawScreenText(ctx, 'expectations come true', view.sx(yMax * 0.82), view.sy(yMax * 0.82) + 14, { color: ECON.muted, align: 'center', font: SMALL_FONT });
      drawPath(ctx, view, [[0, bestResponse(m, 0)], [yMax, bestResponse(m, yMax)]], { color: ECON.rate, width: 2.5 });
      drawScreenText(ctx, 'central bank’s best response', view.sx(yMax * 0.6), view.sy(bestResponse(m, yMax * 0.6)) + 16, { color: ECON.rate, baseline: 'bottom', font: SMALL_FONT });
      drawPoint(ctx, view, 0, 0, { color: ECON.money, r: 6 });
      drawScreenText(ctx, 'commitment', view.sx(0) + 10, view.sy(0) - 4, { color: ECON.money, baseline: 'bottom', font: SMALL_FONT });
      drawPoint(ctx, view, 0, Math.min(yMax, o.surprise.pi), { color: ECON.counterfactual, r: 5 });
      drawScreenText(ctx, 'surprise', view.sx(0) + 10, view.sy(Math.min(yMax, o.surprise.pi)) - 10, { color: ECON.counterfactual, baseline: 'bottom', font: SMALL_FONT });
      if (bias <= yMax) {
        drawPoint(ctx, view, bias, bias, { color: ECON.inflation, r: 7 });
        drawScreenText(ctx, 'discretion', view.sx(bias) + 10, view.sy(bias) + 4, { color: ECON.inflation, font: SMALL_FONT });
      }
    },
    [m, bias, yMax]
  );

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: 320 }} role="img" aria-label={`Under discretion inflation settles at ${fmt(bias, 1)}% with no gain in output.`} />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${fmt(o.commitment.pi, 1)}% · loss ${fmt(o.commitment.loss, 1)}`} label="commit to zero" tone="emerald" />
          <DemoStat value={`${fmt(o.surprise.pi, 1)}% · loss ${fmt(o.surprise.loss, 1)}`} label="one-off surprise (if believed)" tone="amber" />
          <DemoStat value={`${fmt(o.discretion.pi, 1)}% · loss ${fmt(o.discretion.loss, 1)}`} label="discretion (people see it coming)" tone="rose" alarming={o.discretion.loss > o.commitment.loss} />
        </div>
        <DemoCallout>
          {bias < 0.05
            ? 'With no ambition to push output above potential, or no weight on output, there is no temptation and no inflation bias: discretion and commitment coincide.'
            : `If people expected zero inflation, the bank would gain by surprising them with ${fmt(o.surprise.pi, 1)}% and pushing output ${fmt(o.surprise.y, 1)}% above potential (loss ${fmt(o.surprise.loss, 1)}, better than ${fmt(o.commitment.loss, 1)}). But people know this, so they expect inflation where the violet line crosses the diagonal: ${fmt(bias, 1)}%. There the bank has no reason to deviate, output is back at potential, and the loss is ${fmt(o.discretion.loss, 1)}, worse than commitment. All cost, no gain.`}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Weight on output (λ)" value={m.lambda} displayValue={fmt(m.lambda, 2)} min={0} max={2} step={0.05} onValueChange={set('lambda')} tone="violet" />
          <LabeledSlider label="Ambition: target above potential" value={m.ambition} displayValue={`${fmt(m.ambition, 1)}%`} min={0} max={5} step={0.1} onValueChange={set('ambition')} tone="teal" />
          <LabeledSlider label="Output per point of surprise (θ)" value={m.theta} displayValue={fmt(m.theta, 2)} min={0.2} max={4} step={0.1} onValueChange={set('theta')} />
        </div>
        <DemoNote>
          Loss = π² + λ(y − k)², output y = θ(π − πᵉ). Discretion: π = λθk. After Finn Kydland and Edward Prescott (1977) and
          Robert Barro and David Gordon (1983).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
