'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { getSource, runningMeanPath, sampleMeansOf, type SourceId } from '@/lib/probability/limits';
import { mulberry32 } from '@/lib/probability/random';
import { ChartPanel, Legend, LineChart } from '../shared/charts';
import { INK, seriesColour } from '../shared/palette';
import { int, pct } from '../shared/format';

/**
 * The law of large numbers needs a mean. The Cauchy distribution, the ratio of two independent
 * normals, has none: the average of n Cauchy draws has exactly the same Cauchy distribution as a
 * single draw, so averaging never helps. Compare with the normal, which has the same bell-like
 * centre but thin tails.
 */

const CHOICES: SourceId[] = ['normal', 'pareto15', 'cauchy'];
const PATHS = 6;
const N = 100_000;
const SAMPLES = 1000;

export function WhenItFailsDemo() {
  const [id, setId] = useState<SourceId>('cauchy');
  const [pos, setPos] = useState(50);
  const [seed, setSeed] = useState(1);
  const src = getSource(id);
  const centre = Number.isFinite(src.mean) ? src.mean : 0;
  const n = Math.max(1, Math.round(Math.pow(10, (pos / 100) * 3)));

  const paths = useMemo(() => {
    const rng = mulberry32(seed * 2711 + id.length * 13);
    return Array.from({ length: PATHS }, () => runningMeanPath(rng, src, N, 200));
  }, [seed, src, id]);
  const means = useMemo(() => sampleMeansOf(mulberry32(seed * 977 + n), src, n, SAMPLES), [seed, src, n]);
  const farOff = means.filter((m) => Math.abs(m - centre) > 1).length / SAMPLES;
  const exactFar = id === 'cauchy' ? 0.5 : NaN;

  let callout: string;
  if (id === 'cauchy')
    callout = `Each running mean lurches whenever a huge draw arrives, and the lurches never stop. Of ${int(SAMPLES)} averages of ${int(n)} Cauchy draws, ${pct(farOff)} are more than 1 from the centre. For a single draw the exact share is 50%, and it stays exactly 50% for every n: the average of n Cauchy draws is again Cauchy. There is no mean for it to converge to.`;
  else if (id === 'normal')
    callout = `Of ${int(SAMPLES)} averages of ${int(n)} normal draws, ${pct(farOff)} are more than 1 from the mean 0. The spread of the average is 1/√n, so this share falls quickly towards 0. The running means flatten onto the mean.`;
  else
    callout = `Pareto with α = 1.5 has a mean (3) but no variance. The law of large numbers still holds, so the running means do converge, but slowly and in jumps. Of ${int(SAMPLES)} averages of ${int(n)} draws, ${pct(farOff)} are more than 1 from 3.`;

  const lo = centre - 4;
  const hi = centre + 4;

  return (
    <DemoFrame>
      <ChartPanel>
        <LineChart
          series={paths.map((p, i) => ({ points: p.map((q) => [q.n, q.mean] as [number, number]), colour: seriesColour(i), width: 1.4 }))}
          xDomain={[1, N]}
          yDomain={[lo, hi]}
          logX
          refs={[{ y: centre, colour: INK.exact, label: Number.isFinite(src.mean) ? `mean ${centre}` : 'centre 0 (not a mean)' }]}
          xLabel="draws n (log scale)"
          yLabel="running mean"
          label={`Six running means of ${src.name} draws up to 100,000.`}
        />
        <Legend items={[{ colour: INK.exact, label: Number.isFinite(src.mean) ? 'true mean' : 'centre of symmetry' }, { colour: INK.sim, label: 'six separate sequences' }]} />
      </ChartPanel>
      <DemoControls>
        <OptionGroup aria-label="Source" options={CHOICES.map((c) => ({ value: c, label: getSource(c).name }))} value={id} onValueChange={setId} />
        <LabeledSlider label="Draws per average n" value={pos} min={0} max={100} step={1} displayValue={int(n)} onValueChange={setPos} />
        <ActionButton onClick={() => setSeed((s) => s + 1)}>New sequences</ActionButton>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={pct(farOff)} label={`averages of ${int(n)} more than 1 off`} />
          <DemoStat value={Number.isFinite(exactFar) ? pct(exactFar) : src.note} label={id === 'cauchy' ? 'exact, for every n' : 'tail'} tone="cyan" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          A Cauchy draw is the tangent of a uniformly random angle, or equivalently the ratio of two independent standard normals. Its density 1/(π(1 + x²)) falls so
          slowly that the integral defining the mean does not converge.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
