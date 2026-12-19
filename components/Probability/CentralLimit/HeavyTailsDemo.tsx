'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { normalPdf } from '@/lib/statistics/distributions';
import { getSource, scaledSums, tailShare, type SourceId } from '@/lib/probability/limits';
import { mulberry32 } from '@/lib/probability/random';
import { ChartPanel, Legend, LineChart } from '../shared/charts';
import { INK } from '../shared/palette';
import { int, pct } from '../shared/format';

/**
 * Where the central limit theorem stops. Sums of n draws are rescaled so that their middle half
 * matches the middle half of a standard normal, then compared with the bell curve, in the body
 * and in the tails. Finite variance gives a bell; infinite variance does not.
 */

const CHOICES: SourceId[] = ['exponential', 'pareto3', 'pareto15', 'cauchy'];
const COUNT = 3000;
const Z = 3;
const BINS = 48;
const IQR_NORMAL = 1.3489795;

/** Centre on the median and divide by the interquartile range, scaled to the normal's. */
function robustScale(values: readonly number[]): number[] {
  const s = [...values].sort((a, b) => a - b);
  const q = (f: number) => s[Math.min(s.length - 1, Math.floor(f * s.length))];
  const scale = (q(0.75) - q(0.25)) / IQR_NORMAL || 1;
  const med = q(0.5);
  return values.map((v) => (v - med) / scale);
}

export function HeavyTailsDemo() {
  const [id, setId] = useState<SourceId>('pareto15');
  const [pos, setPos] = useState(60);
  const [seed, setSeed] = useState(1);
  const src = getSource(id);
  const n = Math.max(1, Math.round(Math.pow(10, (pos / 100) * Math.log10(500))));

  const scaled = useMemo(() => robustScale(scaledSums(mulberry32(seed * 8191 + n * 3 + id.length), src, n, COUNT)), [seed, src, n, id]);
  const tails = tailShare(scaled, Z);
  const width = 8 / BINS;
  const hist = new Array(BINS).fill(0);
  for (const v of scaled) {
    const b = Math.floor((v + 4) / width);
    if (b >= 0 && b < BINS) hist[b]++;
  }
  const histPts: [number, number][] = [];
  hist.forEach((c, b) => {
    const h = c / COUNT / width;
    histPts.push([-4 + b * width, h], [-4 + (b + 1) * width, h]);
  });
  const xs = Array.from({ length: 161 }, (_, i) => -4 + i * 0.05);
  const bell = xs.map((x) => [x, normalPdf(x, 0, 1)] as [number, number]);
  const ratio = tails.observed / tails.normal;

  let callout = `Totals of ${int(n)} draws, ${int(COUNT)} times over, rescaled so their middle half lines up with the bell curve's. Beyond ${Z} units the bell curve has ${pct(tails.normal, 2)} of its probability; the totals have ${pct(tails.observed, 2)}`;
  callout += ratio > 2 ? `, about ${Math.round(ratio)} times as much.` : '.';
  if (id === 'exponential') callout += ' The exponential is skewed but has a finite variance, so its totals do become normal, the skew fading like 1/√n.';
  else if (id === 'pareto3') callout += ' Pareto with α = 3 has a finite variance, just. The theorem applies, but convergence in the tails is slow, because the third moment is infinite.';
  else if (id === 'pareto15')
    callout += ' Pareto with α = 1.5 has infinite variance. Its totals never become normal: they converge to a skewed stable law with a heavy right tail, the generalised central limit theorem.';
  else callout += ' A Cauchy total, rescaled, is exactly Cauchy again, for every n. No amount of adding makes it a bell.';

  return (
    <DemoFrame>
      <ChartPanel>
        <LineChart
          series={[
            { points: bell, colour: INK.approx, width: 2 },
            { points: histPts, colour: INK.sim, width: 1.6 },
          ]}
          xDomain={[-4, 4]}
          yDomain={[0, Math.max(0.5, ...histPts.map((p) => p[1])) * 1.05]}
          xLabel="rescaled total"
          yLabel="density"
          formatY={(v) => v.toFixed(1)}
          label={`Histogram of rescaled totals of ${n} ${src.name} draws against the standard normal curve.`}
        >
          {({ x, box }) => (
            <>
              {[-Z, Z].map((z) => (
                <line key={z} x1={x(z)} x2={x(z)} y1={box.top} y2={box.bottom} stroke={INK.fail} strokeDasharray="4 3" />
              ))}
            </>
          )}
        </LineChart>
        <Legend
          items={[
            { colour: INK.sim, label: 'rescaled totals' },
            { colour: INK.approx, label: 'standard normal' },
            { colour: INK.fail, label: `±${Z}` },
          ]}
        />
      </ChartPanel>
      <DemoControls>
        <OptionGroup aria-label="Source" options={CHOICES.map((c) => ({ value: c, label: getSource(c).name }))} value={id} onValueChange={setId} />
        <LabeledSlider label="Draws per total n" value={pos} min={0} max={100} step={1} displayValue={int(n)} onValueChange={setPos} />
        <ActionButton onClick={() => setSeed((s) => s + 1)}>New totals</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={pct(tails.observed, 2)} label={`totals beyond ±${Z}`} />
          <DemoStat value={pct(tails.normal, 2)} label="normal curve" tone="fuchsia" />
          <DemoStat value={Number.isNaN(src.variance) ? 'none' : Number.isFinite(src.variance) ? String(src.variance) : '∞'} label="variance of one draw" tone="cyan" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Rescaling uses the median and the interquartile range of the totals rather than their mean and standard deviation, because for the last two sources those do
          not exist or are infinite. A normal sample rescaled this way is still standard normal.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
