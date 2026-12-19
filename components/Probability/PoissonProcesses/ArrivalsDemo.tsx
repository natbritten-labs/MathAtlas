'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { poissonPmf } from '@/lib/statistics/distributions';
import { arrivals, countTable, gaps, memoryCheck, windowCounts } from '@/lib/probability/poisson-process';
import { mulberry32 } from '@/lib/probability/random';
import { BarChart, ChartPanel, Legend, LineChart } from '../shared/charts';
import { INK } from '../shared/palette';
import { fix, int, pct } from '../shared/format';

/**
 * Events arriving at random at a steady average rate: a Poisson process. Over many hours the
 * counts per minute follow the Poisson distribution, the gaps between arrivals are exponential,
 * and having waited s minutes tells you nothing about how much longer you will wait.
 */

const HOURS = 200;
const T = HOURS * 60;
const STRIP = 30;

export function ArrivalsDemo() {
  const [rate, setRate] = useState(2);
  const [view, setView] = useState<'counts' | 'gaps'>('counts');
  const [waited, setWaited] = useState(1);
  const [seed, setSeed] = useState(1);

  const times = useMemo(() => arrivals(mulberry32(seed * 3571 + Math.round(rate * 10)), rate, T), [seed, rate]);
  const table = countTable(windowCounts(times, 1, T), Math.max(6, Math.ceil(rate + 4 * Math.sqrt(rate) + 1)));
  const gapList = useMemo(() => gaps(times), [times]);
  const t = 1 / rate;
  const memory = memoryCheck(gapList, waited, t);
  const exactSurvival = Math.exp(-rate * t);

  const kMax = table.observed.length - 1;
  const labels = table.observed.map((_, k) => (k === kMax ? `${k}+` : String(k)));

  const gapMax = 5 / rate;
  const bins = 40;
  const w = gapMax / bins;
  const hist = new Array(bins).fill(0);
  for (const g of gapList) {
    const b = Math.floor(g / w);
    if (b < bins) hist[b]++;
  }
  const histPts: [number, number][] = [];
  hist.forEach((c, b) => {
    const h = c / gapList.length / w;
    histPts.push([b * w, h], [(b + 1) * w, h]);
  });
  const density = Array.from({ length: 121 }, (_, i) => {
    const x = (gapMax * i) / 120;
    return [x, rate * Math.exp(-rate * x)] as [number, number];
  });

  const callout =
    view === 'counts'
      ? `Over ${HOURS} simulated hours, events arrive at an average rate of ${rate} a minute. The counts in each of the ${int(table.n)} minutes have mean ${fix(table.mean, 3)} and variance ${fix(table.variance, 3)}: for a Poisson count they are equal. The bars follow the Poisson probabilities e^−λ λᵏ/k! closely. ${memorySentence()}`
      : `The ${int(gapList.length)} gaps between arrivals average ${fix(gapList.reduce((a, b) => a + b, 0) / gapList.length, 3)} minutes, against 1/λ = ${fix(t, 3)}, and their histogram follows the exponential density λe^−λx. ${memorySentence()}`;

  function memorySentence() {
    return `Memorylessness: of the gaps longer than ${waited} min, ${pct(memory.conditional)} lasted at least ${fix(t, 2)} min more, and of all gaps ${pct(memory.unconditional)} lasted ${fix(t, 2)} min. Exactly, both are e^−1 = ${pct(exactSurvival)}. Having waited tells you nothing.`;
  }

  return (
    <DemoFrame>
      <ChartPanel>
        <PixelSvg height={58} label={`The first ${STRIP} minutes of arrivals, as ticks on a time line.`}>
          {(width) => {
            const x = (s: number) => 8 + ((width - 16) * s) / STRIP;
            return (
              <>
                <line x1={x(0)} x2={x(STRIP)} y1={30} y2={30} stroke={INK.axis} />
                {Array.from({ length: STRIP / 5 + 1 }, (_, i) => i * 5).map((m) => (
                  <text key={m} x={x(m)} y={52} fontSize={11} fill={INK.dim} textAnchor={m === 0 ? 'start' : m === STRIP ? 'end' : 'middle'}>
                    {m} min
                  </text>
                ))}
                {times
                  .filter((s) => s < STRIP)
                  .map((s, i) => (
                    <line key={i} x1={x(s)} x2={x(s)} y1={14} y2={36} stroke={INK.sim} strokeWidth={2} />
                  ))}
              </>
            );
          }}
        </PixelSvg>
        {view === 'counts' ? (
          <BarChart
            labels={labels}
            observed={table.observed.map((o) => o / table.n)}
            exact={table.expected.map((e) => e / table.n)}
            xLabel="arrivals in one minute"
            yLabel="share of minutes"
            label="Share of minutes with each number of arrivals, against the Poisson distribution."
          />
        ) : (
          <LineChart
            series={[
              { points: histPts, colour: INK.sim, width: 1.6 },
              { points: density, colour: INK.exact, width: 2 },
            ]}
            xDomain={[0, gapMax]}
            yDomain={[0, rate * 1.15]}
            xLabel="gap between arrivals (minutes)"
            yLabel="density"
            label="Histogram of gaps between arrivals, against the exponential density."
          />
        )}
        <Legend
          items={[
            { colour: INK.sim, label: 'simulated' },
            { colour: INK.exact, label: view === 'counts' ? 'Poisson' : 'exponential', outline: view === 'counts' },
          ]}
        />
      </ChartPanel>
      <DemoControls>
        <OptionGroup
          aria-label="View"
          options={[
            { value: 'counts', label: 'Counts per minute' },
            { value: 'gaps', label: 'Gaps between arrivals' },
          ]}
          value={view}
          onValueChange={setView}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Rate λ (arrivals per minute)" value={rate} min={0.2} max={8} step={0.1} displayValue={rate.toFixed(1)} onValueChange={setRate} />
          <LabeledSlider label="Already waited (minutes)" value={waited} min={0} max={3} step={0.1} displayValue={waited.toFixed(1)} onValueChange={setWaited} />
        </div>
        <ActionButton onClick={() => setSeed((s) => s + 1)}>New arrivals</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fix(table.mean, 3)} label="mean count" />
          <DemoStat value={fix(table.variance, 3)} label="variance of count" />
          <DemoStat value={pct(poissonPmf(0, rate))} label="exact P(empty minute)" tone="cyan" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          The arrivals are generated by adding exponential gaps, and the counts are then read off minute by minute, so the Poisson counts are a consequence rather
          than an input. The last bar collects every larger count.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
