'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { aheadDistribution, arcsineCdf, stepsAhead, walkPath } from '@/lib/probability/random-walk';
import { mulberry32 } from '@/lib/probability/random';
import { BarChart, ChartPanel, Legend, LineChart } from '../shared/charts';
import { INK } from '../shared/palette';
import { int, pct } from '../shared/format';

/**
 * The arcsine law. Two players toss a fair coin for a point each time. Over a long game, what
 * share of the time is the first player ahead? The most likely answers are nearly all or nearly
 * none; an even split is the least likely. Exact probabilities (Chung–Feller) beside simulated
 * games and the arcsine density.
 */

const GAMES = 4000;
const BINS = 10;

export function ArcsineDemo() {
  const [n, setN] = useState(50);
  const [seed, setSeed] = useState(1);
  const steps = 2 * n;

  const { shares, example } = useMemo(() => {
    const rng = mulberry32(seed * 1940 + n);
    const out: number[] = [];
    let ex: number[] = [];
    for (let g = 0; g < GAMES; g++) {
      const path = walkPath(rng, steps);
      if (g === 0) ex = path;
      out.push(stepsAhead(path) / steps);
    }
    return { shares: out, example: ex };
  }, [seed, n, steps]);

  const exact = useMemo(() => aheadDistribution(n), [n]);
  const binOf = (share: number) => Math.min(BINS - 1, Math.floor(share * BINS));
  const exactBins = new Array(BINS).fill(0);
  exact.forEach((pr, k) => {
    exactBins[binOf((2 * k) / steps)] += pr;
  });
  const simBins = new Array(BINS).fill(0);
  for (const s of shares) simBins[binOf(s)] += 1 / GAMES;
  const curve = Array.from({ length: BINS }, (_, b) => arcsineCdf((b + 1) / BINS) - arcsineCdf(b / BINS));

  const lopsided = exactBins[0] + exactBins[BINS - 1];
  const middle = exactBins[4] + exactBins[5];
  const simLopsided = simBins[0] + simBins[BINS - 1];
  const exampleShare = stepsAhead(example) / steps;

  const callout = `Over ${int(steps)} tosses, the first player is ahead for at least 90% of the time, or less than 10%, with probability ${pct(lopsided, 1)} (simulated: ${pct(simLopsided, 1)}). An even split, between 40% and 60% of the time, has probability only ${pct(middle, 1)}. The game pictured had the first player ahead ${pct(exampleShare, 0)} of the time. Fair games do not even out in the sense people expect: the lead changes hands rarely.`;

  return (
    <DemoFrame>
      <ChartPanel>
        <LineChart
          series={[{ points: example.map((v, i) => [i, v] as [number, number]), colour: INK.sim, width: 1.6 }]}
          xDomain={[0, steps]}
          yDomain={[Math.min(-4, ...example) - 1, Math.max(4, ...example) + 1]}
          refs={[{ y: 0, colour: INK.dim, dash: '2 3' }]}
          xLabel="toss"
          yLabel="first player's lead"
          height={170}
          label="One game: the first player's lead after each toss."
        />
        <BarChart
          labels={Array.from({ length: BINS }, (_, b) => `${b * 10}–${b * 10 + 10}`)}
          observed={simBins}
          exact={exactBins}
          curve={curve}
          xLabel="% of the time the first player is ahead"
          yLabel="probability"
          label="Distribution of the share of time ahead: simulated, exact, and the arcsine law."
        />
        <Legend
          items={[
            { colour: INK.sim, label: `${int(GAMES)} games` },
            { colour: INK.exact, label: 'exact', outline: true },
            { colour: INK.approx, label: 'arcsine law' },
          ]}
        />
      </ChartPanel>
      <DemoControls>
        <LabeledSlider label="Tosses per game" value={n} min={5} max={500} step={5} displayValue={int(steps)} onValueChange={(v) => setN(Math.round(v))} />
        <ActionButton onClick={() => setSeed((s) => s + 1)}>New games</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={pct(lopsided, 1)} label="exact, ahead under 10% or 90%+" tone="cyan" />
          <DemoStat value={pct(middle, 1)} label="exact, ahead 40% to 60%" tone="cyan" />
          <DemoStat value={pct(exampleShare, 0)} label="the game pictured" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          A toss counts as time ahead when the lead before or after it is positive, the convention under which the exact answer is P(2k of 2n) = u(k) u(n − k), with
          u(k) the chance of being level after 2k tosses. The arcsine density is 1/(π√(x(1 − x))).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
