'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { binomialCdf, binomialPmf, normalCdf, normalPdf } from '@/lib/statistics/distributions';
import { normalApproximationError } from '@/lib/probability/distributions';
import { BarChart, ChartPanel, Legend } from '../shared/charts';
import { INK } from '../shared/palette';
import { fix, pct } from '../shared/format';

/**
 * De Moivre's approximation: a binomial count is close to a normal curve with the same mean and
 * variance. Pick a cut-off k and compare the exact P(X ≤ k) with the normal area, with and
 * without the continuity correction (integrating to k + ½ instead of k).
 */

export function NormalApproxDemo() {
  const [n, setN] = useState(30);
  const [p, setP] = useState(0.3);
  const [kRaw, setK] = useState(7);
  const [corrected, setCorrected] = useState(true);
  const mu = n * p;
  const sd = Math.sqrt(n * p * (1 - p));
  const k = Math.min(n, Math.max(0, Math.round(kRaw)));

  const lo = Math.max(0, Math.floor(mu - 4.5 * sd - 1));
  const hi = Math.min(n, Math.ceil(mu + 4.5 * sd + 1));
  const ks = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  const pmf = ks.map((j) => binomialPmf(j, n, p));
  const curve = ks.map((j) => normalPdf(j, mu, sd));

  const exact = binomialCdf(k, n, p);
  const approx = normalCdf(k + (corrected ? 0.5 : 0), mu, sd);
  const worst = normalApproximationError(n, p, corrected);
  const worstOther = normalApproximationError(n, p, !corrected);
  const skewed = n * Math.min(p, 1 - p) < 5;

  let callout = `X counts successes in ${n} trials with p = ${p.toFixed(2)}, so it has mean ${fix(mu, 2)} and standard deviation ${fix(sd, 3)}. Exactly, P(X ≤ ${k}) = ${pct(exact, 2)}. The normal curve with the same mean and spread gives ${pct(approx, 2)}${corrected ? `, integrating up to ${k} + ½` : ''}.`;
  callout += ` Over every k the worst error is ${pct(worst, 2)} ${corrected ? 'with' : 'without'} the continuity correction and ${pct(worstOther, 2)} ${corrected ? 'without' : 'with'} it.`;
  if (skewed) callout += ' Here n·min(p, 1 − p) is below 5, so the binomial is still lopsided and the bell curve fits it poorly.';

  return (
    <DemoFrame>
      <ChartPanel>
        <BarChart
          labels={ks.map(String)}
          observed={pmf}
          curve={curve}
          highlight={(i) => ks[i] <= k}
          xLabel="k"
          yLabel="P(X = k)"
          label={`Binomial(${n}, ${p}) with the normal curve of the same mean and variance.`}
        />
        <Legend
          items={[
            { colour: INK.event, label: `X ≤ ${k}` },
            { colour: INK.sim, label: `X > ${k}` },
            { colour: INK.approx, label: 'normal curve' },
          ]}
        />
      </ChartPanel>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Trials n" value={n} min={2} max={400} step={1} onValueChange={(v) => setN(Math.round(v))} />
          <LabeledSlider label="Success probability p" value={p} min={0.01} max={0.99} step={0.01} displayValue={p.toFixed(2)} onValueChange={setP} />
          <LabeledSlider label="Cut-off k" value={k} min={0} max={n} step={1} onValueChange={(v) => setK(Math.round(v))} />
        </div>
        <ToggleButton pressed={corrected} onPressedChange={setCorrected}>
          Continuity correction
        </ToggleButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={pct(exact, 2)} label={`exact P(X ≤ ${k})`} tone="cyan" />
          <DemoStat value={pct(approx, 2)} label="normal approximation" tone="fuchsia" />
          <DemoStat value={pct(worst, 2)} label="worst error over all k" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          The bars of a binomial are one unit wide, centred on the integers, so the bar for k reaches to k + ½. That is the whole reason for the correction.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
