'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { predictedHalvingShare, sampleOddSteps } from '@/lib/collatz/heuristic';
import { Axes, FONT, PixelSvg, linear } from '../shared/chart';
import { INK } from '../shared/palette';

/**
 * Why an odd step shrinks things on average. For random odd n of the chosen size, count how many
 * halvings follow 3n + 1: half the time one, a quarter of the time two, and so on, with mean 2. So
 * from one odd number to the next the size is multiplied by 3/2ᵃ, which is 3/4 in geometric mean.
 */

const SAMPLES = [200, 2_000, 20_000] as const;
const BARS = 10;

export function ThreeQuartersDemo({ samples = SAMPLES }: { samples?: readonly number[] }) {
  const [digits, setDigits] = useState(30);
  const [count, setCount] = useState<number>(samples[1] ?? samples[0]);
  const [seed, setSeed] = useState(1);
  const s = useMemo(() => sampleOddSteps(digits, count, seed), [digits, count, seed]);
  const factor = Math.exp(s.meanLogFactor);

  const share = (a: number) => (a >= BARS ? s.counts.slice(a).reduce((x, y) => x + y, 0) : (s.counts[a] ?? 0)) / s.samples;
  const model = (a: number) => (a >= BARS ? 2 ** -(BARS - 1) : predictedHalvingShare(a));
  const worst = Array.from({ length: 6 }, (_, i) => Math.abs(share(i + 1) - model(i + 1))).reduce((a, b) => Math.max(a, b), 0);

  let callout = `Among ${count.toLocaleString('en-US')} random odd numbers with ${digits} digit${digits === 1 ? '' : 's'}, 3n + 1 was divisible by 2 exactly once for ${(100 * share(1)).toFixed(1)}%, exactly twice for ${(
    100 * share(2)
  ).toFixed(1)}%, three times for ${(100 * share(3)).toFixed(1)}%: close to the halves, quarters and eighths of the pink outlines. The mean number of halvings is ${s.meanHalvings.toFixed(
    3,
  )}, so from one odd number to the next the size is multiplied by 3/2ᵃ, which comes to ${factor.toFixed(3)} in geometric mean, against the heuristic’s 3/4.`;
  if (digits <= 2) callout += ' With so few digits there are only a handful of odd numbers to pick from, so the shares are lumpy; increase the digits.';
  else if (count <= 200) callout += ` With only ${count} samples the bars wobble by up to ${(100 * worst).toFixed(1)} points; take more samples to see them settle.`;
  else callout += ' A random walk with that average step goes down, so orbits should shrink. Nothing here is a proof: an orbit is not random, and one could in principle dodge the average forever.';

  return (
    <DemoFrame>
      <div className="p-3" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg height={(w) => Math.min(260, Math.max(200, w * 0.46))} label="Share of odd numbers whose 3n + 1 has each number of factors of 2, against the halving model.">
          {(w, h) => {
            const b = { left: 44, right: w - 10, top: 12, bottom: h - 34 };
            const x = linear(0.5, BARS + 0.5, b.left, b.right);
            const y = linear(0, 0.6, b.bottom, b.top);
            const bw = (b.right - b.left) / BARS;
            return (
              <>
                <Axes box={b} x={x} y={y} xTicks={[]} yTicks={[0, 0.25, 0.5]} xLabel="halvings after 3n + 1" yLabel="share of odd n" formatY={(v) => `${v * 100}%`} />
                {Array.from({ length: BARS }, (_, i) => {
                  const a = i + 1;
                  const data = share(a);
                  const predicted = model(a);
                  return (
                    <g key={a}>
                      <rect x={x(a) - bw * 0.36} y={y(data)} width={bw * 0.72} height={Math.max(0, b.bottom - y(data))} fill={INK.orbit} fillOpacity={0.85} />
                      <rect x={x(a) - bw * 0.36} y={y(predicted)} width={bw * 0.72} height={Math.max(0, b.bottom - y(predicted))} fill="none" stroke={INK.model} strokeWidth={1.6} />
                      <text x={x(a)} y={b.bottom + 13} fontSize={FONT.tick} fill={INK.dim} textAnchor="middle">
                        {a === BARS ? `${a}+` : a}
                      </text>
                    </g>
                  );
                })}
              </>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <LabeledSlider label="Digits in each odd number" value={digits} min={1} max={200} onValueChange={(v) => setDigits(Math.round(v))} />
        <OptionGroup aria-label="Sample size" options={samples.map((c) => ({ value: c, label: `${c.toLocaleString('en-US')} numbers` }))} value={count} onValueChange={setCount} />
        <ActionButton onClick={() => setSeed((k) => k + 1)}>New random sample</ActionButton>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <DemoStat value={s.meanHalvings.toFixed(3)} label="Mean halvings (model: 2)" />
          <DemoStat value={factor.toFixed(3)} label="Mean factor to the next odd (model: 0.75)" tone="fuchsia" />
          <DemoStat value={`#${seed}`} label="Sample number" />
        </div>
        <DemoCallout tone="fuchsia">{callout}</DemoCallout>
        <DemoNote>
          Blue bars: measured on exact BigInt values from a seeded random sample. Pink outlines: the model, a share of 2⁻ᵃ for a halvings. The last bar collects 10 or more.
          The factor is the geometric mean of (3n + 1)/2ᵃ ÷ n.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
