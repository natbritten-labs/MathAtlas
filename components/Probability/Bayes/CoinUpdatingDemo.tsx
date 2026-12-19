'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { biasGrid, gridInterval, gridMean, posteriorWeights, priorWeights, type PriorShape } from '@/lib/probability/bayes';
import { mulberry32 } from '@/lib/probability/random';
import { ChartPanel, Legend, LineChart } from '../shared/charts';
import { INK } from '../shared/palette';
import { fix, int } from '../shared/format';

/**
 * Updating a belief one flip at a time. The hypotheses are every possible head-probability of a
 * coin from 0 to 1; the prior says how plausible each is before any flips. Each flip multiplies
 * by the likelihood and renormalises. Flip a mystery coin whose bias is hidden, or enter heads and
 * tails yourself, and watch the posterior narrow.
 */

const GRID = biasGrid(201);
const PRIORS: { value: PriorShape; label: string }[] = [
  { value: 'flat', label: 'No idea (flat)' },
  { value: 'fair', label: 'Probably fair' },
  { value: 'sceptical-of-fair', label: 'Probably not fair' },
];

export function CoinUpdatingDemo() {
  const [prior, setPrior] = useState<PriorShape>('flat');
  const [heads, setHeads] = useState(0);
  const [tails, setTails] = useState(0);
  const [coinSeed, setCoinSeed] = useState(1);
  const [reveal, setReveal] = useState(false);
  const rng = useRef(mulberry32(77));
  const truth = useMemo(() => 0.15 + 0.7 * mulberry32(coinSeed * 4099)(), [coinSeed]);

  const p0 = useMemo(() => priorWeights(GRID, prior), [prior]);
  const post = useMemo(() => posteriorWeights(GRID, p0, heads, tails), [p0, heads, tails]);
  const mean = gridMean(GRID, post);
  const [lo, hi] = gridInterval(GRID, post);
  const scale = GRID.length - 1; // weights → density
  const top = Math.max(...post, ...p0) * scale * 1.1;

  const flip = (n: number) => {
    let h = 0;
    for (let i = 0; i < n; i++) if (rng.current() < truth) h++;
    setHeads((x) => x + h);
    setTails((x) => x + n - h);
  };
  const clear = () => {
    setHeads(0);
    setTails(0);
  };

  const n = heads + tails;
  let callout: string;
  if (n === 0) callout = `Before any flips the belief is the prior: ${prior === 'flat' ? 'every bias equally plausible' : prior === 'fair' ? 'strongly expecting a fair coin' : 'expecting the coin to lean one way or the other'}. Flip the coin.`;
  else {
    callout = `After ${heads} heads and ${tails} tails the best guess is ${fix(mean, 3)}, and 95% of the belief lies between ${fix(lo, 2)} and ${fix(hi, 2)}. `;
    callout += n < 20 ? 'With few flips the prior still matters a lot.' : 'The interval narrows roughly like 1/√n, and with enough flips every reasonable prior ends up in the same place.';
    if (reveal) callout += ` The hidden bias was ${fix(truth, 3)}: ${truth >= lo && truth <= hi ? 'inside' : 'outside'} the interval.`;
  }

  return (
    <DemoFrame>
      <ChartPanel>
        <LineChart
          series={[
            { points: GRID.map((p, i) => [p, p0[i] * scale] as [number, number]), colour: INK.dim, dash: '5 4' },
            { points: GRID.map((p, i) => [p, post[i] * scale] as [number, number]), colour: INK.exact, width: 2.2 },
          ]}
          xDomain={[0, 1]}
          yDomain={[0, Math.max(1, top)]}
          xLabel="the coin’s chance of heads"
          yLabel="belief (density)"
          label="Prior and posterior belief about the coin's chance of heads."
        >
          {({ x, y }) => (
            <>
              <rect x={x(lo)} y={y(top)} width={Math.max(1, x(hi) - x(lo))} height={y(0) - y(top)} fill={INK.exact} fillOpacity={0.08} />
              {reveal && <line x1={x(truth)} x2={x(truth)} y1={y(0)} y2={y(top)} stroke={INK.pick} strokeWidth={2} />}
            </>
          )}
        </LineChart>
        <Legend
          items={[
            { colour: INK.dim, label: 'prior' },
            { colour: INK.exact, label: 'posterior, shaded 95% interval' },
            ...(reveal ? [{ colour: INK.pick, label: 'the hidden bias' }] : []),
          ]}
        />
      </ChartPanel>
      <DemoControls>
        <OptionGroup aria-label="Prior" options={PRIORS} value={prior} onValueChange={setPrior} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => flip(1)}>
            Flip the mystery coin
          </ActionButton>
          <ActionButton onClick={() => flip(10)}>Flip 10</ActionButton>
          <ActionButton onClick={() => flip(100)}>Flip 100</ActionButton>
          <ActionButton onClick={() => setHeads((h) => h + 1)}>Add a head</ActionButton>
          <ActionButton onClick={() => setTails((t) => t + 1)}>Add a tail</ActionButton>
          <ToggleButton pressed={reveal} onPressedChange={setReveal}>
            Reveal the bias
          </ToggleButton>
          <ActionButton
            onClick={() => {
              clear();
              setReveal(false);
              setCoinSeed((s) => s + 1);
            }}
          >
            New mystery coin
          </ActionButton>
          <ActionButton onClick={clear}>Clear flips</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${int(heads)} : ${int(tails)}`} label="heads : tails" />
          <DemoStat value={fix(mean, 3)} label="posterior mean" tone="cyan" />
          <DemoStat value={`${fix(lo, 2)}–${fix(hi, 2)}`} label="95% interval" tone="cyan" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          201 hypotheses, from 0 to 1 in steps of 0.005. With the flat prior the posterior is the Beta(heads + 1, tails + 1) density; the computation is done in
          logarithms so thousands of flips stay finite.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
