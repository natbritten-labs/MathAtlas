'use client';

import React from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { binomialPmf, poissonPmf } from '@/lib/statistics/distributions';
import { binomialPoissonDistance, leCamBound } from '@/lib/probability/distributions';
import { BarChart, ChartPanel, Legend } from '../shared/charts';
import { INK } from '../shared/palette';
import { fix, int, pct } from '../shared/format';

/**
 * The law of rare events. Spread an average of λ events over n independent chances, each with
 * probability λ/n. As n grows the binomial count becomes the Poisson distribution. The distance
 * between them is computed exactly and set against Le Cam's bound λ²/n.
 */

/** n on a log slider from 2 to 10,000. */
const nAt = (pos: number) => Math.max(2, Math.round(Math.pow(10, 0.30103 + (pos / 100) * (4 - 0.30103))));

export function BinomialPoissonDemo() {
  const [lambda, setLambda] = React.useState(3);
  const [pos, setPos] = React.useState(20);
  const n = Math.max(nAt(pos), Math.ceil(lambda));
  const p = lambda / n;
  const kMax = Math.max(8, Math.ceil(lambda + 4 * Math.sqrt(lambda) + 2));
  const ks = Array.from({ length: kMax + 1 }, (_, k) => k);
  const binom = ks.map((k) => binomialPmf(k, n, p));
  const pois = ks.map((k) => poissonPmf(k, lambda));
  const tv = binomialPoissonDistance(n, lambda);
  const bound = leCamBound(n, lambda);

  let callout = `With n = ${int(n)} chances of ${p < 0.001 ? p.toExponential(2) : fix(p, 4)} each, the binomial count and the Poisson distribution with λ = ${lambda.toFixed(1)} differ by at most ${pct(tv, 2)} on any event (the total variation distance).`;
  callout +=
    bound < 1
      ? ` Le Cam's inequality guarantees at most λ²/n = ${pct(bound, 2)}.`
      : ` Le Cam's bound λ²/n = ${fix(bound, 2)} says nothing yet, because it is above 1.`;
  callout +=
    tv < 0.01
      ? ' The two are now hard to tell apart: this is why the Poisson describes typos per page, calls per minute and mutations per genome, where there are many chances and each is rare.'
      : ' Increase n to make each chance rarer while keeping the average fixed.';

  return (
    <DemoFrame embedId="binomial-and-poisson-distributions">
      <ChartPanel>
        <BarChart
          labels={ks.map(String)}
          observed={binom}
          exact={pois}
          barColour={INK.alt}
          xLabel="number of events k"
          yLabel="probability"
          label={`Binomial(${n}, ${fix(p, 4)}) against Poisson(${lambda}).`}
        />
        <Legend
          items={[
            { colour: INK.alt, label: `binomial, n = ${int(n)}` },
            { colour: INK.exact, label: 'Poisson, same mean', outline: true },
          ]}
        />
      </ChartPanel>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Average number of events λ" value={lambda} min={0.5} max={12} step={0.5} displayValue={lambda.toFixed(1)} onValueChange={setLambda} />
          <LabeledSlider label="Number of chances n" value={pos} min={0} max={100} step={1} displayValue={int(n)} onValueChange={setPos} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={p < 0.001 ? p.toExponential(1) : fix(p, 4)} label="chance each, λ/n" />
          <DemoStat value={pct(tv, 2)} label="exact distance" tone="violet" />
          <DemoStat value={bound < 1 ? pct(bound, 2) : '> 100%'} label="Le Cam bound λ²/n" tone="cyan" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          The distance is half the sum of |binomial − Poisson| over every k, so it is the largest amount by which the two can disagree about the chance of any event.
          Le Cam proved the bound in 1960.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
