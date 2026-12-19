'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { getSource, runningMeanWithExit, type SourceId } from '@/lib/probability/limits';
import { mulberry32 } from '@/lib/probability/random';
import { ChartPanel, Legend, LineChart } from '../shared/charts';
import { INK } from '../shared/palette';
import { fix, int } from '../shared/format';

/**
 * The strong law follows one sequence forever. Its running mean converges to the true mean with
 * probability 1, which means: for every band, there is a last time the mean leaves it. The demo
 * finds that last exit within the first million draws.
 */

const N = 1_000_000;
const CHOICES: SourceId[] = ['coin', 'die', 'exponential', 'pareto3', 'pareto15'];

export function StrongLawDemo() {
  const [id, setId] = useState<SourceId>('die');
  const [epsPct, setEpsPct] = useState(2);
  const [seed, setSeed] = useState(1);
  const src = getSource(id);
  const sd = Number.isFinite(src.variance) ? Math.sqrt(src.variance) : src.mean;
  const eps = (epsPct / 100) * src.mean;

  const { path, lastExit } = useMemo(
    () => runningMeanWithExit(mulberry32(seed * 6151 + id.length * 17), src, N, src.mean, eps),
    [seed, src, eps, id],
  );
  const last = path[path.length - 1].mean;
  const span = Math.max(3 * eps, 1.2 * sd);

  let callout = `One sequence of ${int(N)} draws from the ${src.name.toLowerCase()} source. Its running mean ends at ${fix(last, 4)}, against a true mean of ${fix(src.mean, 4)}.`;
  callout +=
    lastExit === 0
      ? ` It never left the band of ±${fix(eps, 3)}.`
      : lastExit >= N * 0.9
        ? ` It was still outside the band of ±${fix(eps, 3)} at draw ${int(lastExit)}, near the end: the strong law promises a last exit, but not that it comes soon.`
        : ` The last time it was outside the band of ±${fix(eps, 3)} was draw ${int(lastExit)}. After that it stayed inside for the rest of the million.`;
  if (id === 'pareto15') callout += ' This Pareto source has a mean but infinite variance: the strong law still holds, but rare huge draws keep jolting the average, so it settles slowly.';

  return (
    <DemoFrame>
      <ChartPanel>
        <LineChart
          series={[{ points: path.map((q) => [q.n, q.mean] as [number, number]), colour: INK.sim, width: 1.8 }]}
          xDomain={[1, N]}
          yDomain={[src.mean - span, src.mean + span]}
          logX
          band={{ y0: src.mean - eps, y1: src.mean + eps, colour: INK.exact }}
          refs={[{ y: src.mean, colour: INK.exact, label: `mean ${fix(src.mean, 2)}` }]}
          xLabel="draws n (log scale)"
          yLabel="running mean"
          label={`One running mean of ${src.name} draws over a million steps, with the band around the true mean.`}
        >
          {({ x, box }) =>
            lastExit > 0 && (
              <>
                <line x1={x(lastExit)} x2={x(lastExit)} y1={box.top} y2={box.bottom} stroke={INK.fail} strokeDasharray="4 3" strokeWidth={1.5} />
                <text x={Math.min(box.right - 4, x(lastExit) + 4)} y={box.top + 12} fontSize={11} fill={INK.fail} textAnchor={x(lastExit) > box.right - 90 ? 'end' : 'start'}>
                  last exit
                </text>
              </>
            )
          }
        </LineChart>
        <Legend
          items={[
            { colour: INK.sim, label: 'running mean' },
            { colour: INK.exact, label: 'true mean ± ε' },
            { colour: INK.fail, label: 'last time outside' },
          ]}
        />
      </ChartPanel>
      <DemoControls>
        <OptionGroup aria-label="Source" options={CHOICES.map((c) => ({ value: c, label: getSource(c).name }))} value={id} onValueChange={setId} />
        <LabeledSlider label="Band ε, as a % of the mean" value={epsPct} min={0.5} max={10} step={0.5} displayValue={`${epsPct}%`} onValueChange={setEpsPct} />
        <ActionButton onClick={() => setSeed((s) => s + 1)}>New sequence</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fix(last, 4)} label="mean after a million" />
          <DemoStat value={fix(src.mean, 4)} label="true mean" tone="cyan" />
          <DemoStat value={lastExit ? int(lastExit) : 'never'} label="last draw outside" tone="rose" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>The band is a percentage of the true mean. Only draws up to a million are checked, so a last exit is the last one seen so far; the theorem says that with probability 1 there is a true last one.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
