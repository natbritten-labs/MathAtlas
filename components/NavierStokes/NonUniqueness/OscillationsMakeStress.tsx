'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { oscillationStages, periodicAverage } from '@/lib/navier-stokes/nonuniqueness';
import { LineChart, fmt } from '../shared/LineChart';
import { INK } from '../shared/palette';

/**
 * The building block of convex integration: a fast wave averages to zero while its square averages
 * to any profile you like. Repeating it at higher frequencies shrinks the error, but not the slopes.
 */

const N = 8192;
const TAU = 2 * Math.PI;
const STAGES = 4;

export function OscillationsMakeStress() {
  const [lambda, setLambda] = useState(12);
  const [ratio, setRatio] = useState(3);
  const [tilt, setTilt] = useState(8);
  const [blur, setBlur] = useState(52);
  const target = useMemo(() => Float64Array.from({ length: N }, (_, j) => 1 + (tilt / 10) * Math.sin((j * TAU) / N)), [tilt]);
  const stages = useMemo(() => oscillationStages((x) => 1 + (tilt / 10) * Math.sin(x), lambda, ratio, STAGES, N), [tilt, lambda, ratio]);
  const { blurred, meanWave, miss } = useMemo(() => {
    const width = (blur / 100) * (N / TAU);
    const square = Float64Array.from(stages[0].wave, (v) => v * v);
    const b = periodicAverage(square, width);
    const r = periodicAverage(target, width);
    let worst = 0;
    for (let j = 0; j < N; j++) worst = Math.max(worst, Math.abs(b[j] - r[j]));
    let mean = 0;
    for (const v of stages[0].wave) mean += v / N;
    return { blurred: b, meanWave: mean, miss: worst };
  }, [stages, target, blur]);
  const pick = (v: ArrayLike<number>) => Array.from({ length: N / 8 + 1 }, (_, i) => [(i * 8 * TAU) / N, v[(i * 8) % N]] as [number, number]);
  const last = stages[STAGES - 1];

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 gap-3 p-3 md:grid-cols-2" style={{ background: INK.background, color: INK.text }}>
        <LineChart
          label="The fast wave, the stress it should produce, and its square seen through a blur."
          series={[
            { points: pick(stages[0].wave), color: INK.flow, width: 1.2, label: 'fast wave w' },
            { points: pick(blurred), color: INK.enstrophy, width: 4, label: 'w² seen blurred' },
            { points: pick(target), color: INK.exact, dashed: true, width: 2, label: 'target stress R' },
          ]}
          xDomain={[0, TAU]}
          yDomain={[-2.2, 3.2]}
          height={280}
          xLabel="position x"
        />
        <LineChart
          label="Error left and steepest slope after each stage, on a logarithmic scale."
          series={[
            { points: stages.map((s, q) => [q + 1, s.errorNorm] as [number, number]), color: INK.energy, dots: true, label: 'error left' },
            { points: stages.map((s, q) => [q + 1, s.slope] as [number, number]), color: INK.dissipation, dots: true, label: 'steepest slope of w' },
          ]}
          logY
          xDomain={[0.8, STAGES + 0.2]}
          yDomain={[1e-5, 1e4]}
          formatX={(v) => (Number.isInteger(v) ? String(v) : '')}
          height={280}
          xLabel="stage"
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Frequency of the first wave" value={lambda} min={1} max={30} displayValue={String(lambda)} onValueChange={(v) => setLambda(Math.round(v))} />
        <LabeledSlider label="Each stage multiplies the frequency by" value={ratio} min={2} max={4} displayValue={`×${ratio}`} onValueChange={(v) => setRatio(Math.round(v))} />
        <LabeledSlider label="Width of the blur" value={blur} min={2} max={150} displayValue={(blur / 100).toFixed(2)} onValueChange={(v) => setBlur(Math.round(v))} />
        <LabeledSlider label="How uneven the target is" value={tilt} min={0} max={10} displayValue={(tilt / 10).toFixed(1)} onValueChange={(v) => setTilt(Math.round(v))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={Math.abs(meanWave) < 0.001 ? '0' : fmt(meanWave, 2)} label="Average of w" />
          <DemoStat value={fmt(miss, 2)} label="Blurred w² misses R by" tone="amber" />
          <DemoStat value={fmt(last.errorNorm, 2)} label={`Error after ${STAGES} stages`} tone="emerald" />
        </div>
        <DemoCallout>
          {`${miss < 0.1 ? 'Seen through the blur, the square of the wave is the target stress, although the wave itself averages to nothing.' : 'The wave is too slow for this blur, so its square still shows ripples. Raise the frequency or widen the blur.'} Four stages shrink the error from ${fmt(stages[0].errorNorm, 2)} to ${fmt(last.errorNorm, 2)} while the steepest slope climbs to ${fmt(last.slope, 2)}. Keep going for ever and the result solves the equation, but it has no derivatives left.`}
        </DemoCallout>
        <DemoNote>
          Each wave is w = √(2R) cos(λx), so w² = R + R cos(2λx). The second part is the error, measured in a norm (H⁻¹) that gives little weight to fast ripples. The next
          stage treats that error, raised by a constant, as its target.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
