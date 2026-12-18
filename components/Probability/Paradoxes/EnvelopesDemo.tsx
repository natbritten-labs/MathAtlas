'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { doublingConditionalOther, envelopeGame, type EnvelopePrior, type EnvelopeStrategy } from '@/lib/probability/paradoxes';
import { mulberry32 } from '@/lib/probability/random';
import { BarChart, ChartPanel, Legend } from '../shared/charts';
import { INK } from '../shared/palette';
import { fix, int, pct } from '../shared/format';

/**
 * The two-envelope problem. One envelope holds twice the other. You open one and see an amount.
 * The argument "the other holds half or double, so on average 1.25 times as much" says always
 * switch, which cannot be right. Play many games under two priors and four strategies.
 */

const GAMES = 100_000;
const STRATEGIES: { value: EnvelopeStrategy; label: string }[] = [
  { value: 'never', label: 'Never switch' },
  { value: 'always', label: 'Always switch' },
  { value: 'threshold', label: 'Switch below a threshold' },
  { value: 'random-threshold', label: 'Random threshold' },
];

export function EnvelopesDemo() {
  const [prior, setPrior] = useState<EnvelopePrior>('uniform');
  const [threshold, setThreshold] = useState(100);
  const [seed, setSeed] = useState(1);

  const results = useMemo(
    () =>
      STRATEGIES.map((s) => {
        const rng = mulberry32(seed * 4049 + s.value.length * 7 + prior.length);
        let wins = 0;
        let total = 0;
        for (let g = 0; g < GAMES; g++) {
          const r = envelopeGame(rng, prior, s.value, threshold);
          if (r.won) wins++;
          total += r.final;
        }
        return { wins: wins / GAMES, mean: total / GAMES };
      }),
    [seed, prior, threshold],
  );
  const ratio = doublingConditionalOther(3) / 8;

  let callout = `Over ${int(GAMES)} games each, never switching ends with the larger envelope ${pct(results[0].wins, 1)} of the time and always switching ${pct(results[1].wins, 1)}: by symmetry both are 50%, so the "always switch" argument must be wrong. It treats the amount you see as fixed and the other as equally likely half or double, which no single distribution of amounts can make true for every amount.`;
  callout +=
    prior === 'uniform'
      ? ` Here the smaller amount is uniform between 1 and 100, so seeing more than 100 tells you that you hold the larger. Switching only below ${int(threshold)} wins ${pct(results[2].wins, 1)} of the time.`
      : ` With this prior, smaller amount 2ᵏ with probability (1/3)(2/3)ᵏ, the other envelope really is worth more on average whatever you see: given 8, it holds ${fix(ratio, 2)} times as much. Yet switching still wins only half the time; the expected amounts are infinite, and comparing infinities is where the argument breaks.`;
  callout += ` A threshold chosen at random, exponential with mean ${int(threshold)}, wins ${pct(results[3].wins, 1)}: slightly better than half, whatever the amounts.`;

  return (
    <DemoFrame>
      <ChartPanel>
        <BarChart
          labels={['never', 'always', 'threshold', 'random']}
          observed={results.map((r) => r.wins)}
          exact={[0.5, 0.5, NaN, NaN]}
          yMax={1}
          yLabel="share ending with the larger"
          xLabel="strategy"
          formatY={(v) => `${Math.round(v * 100)}%`}
          height={200}
          label="Share of games each strategy ends with the larger envelope."
        />
        <Legend
          items={[
            { colour: INK.sim, label: `${int(GAMES)} games each` },
            { colour: INK.exact, label: 'exact 50%', outline: true },
          ]}
        />
      </ChartPanel>
      <DemoControls>
        <OptionGroup
          aria-label="How the amounts are chosen"
          options={[
            { value: 'uniform', label: 'Smaller amount 1 to 100' },
            { value: 'doubling', label: 'Powers of two' },
          ]}
          value={prior}
          onValueChange={setPrior}
        />
        <LabeledSlider label="Threshold" value={threshold} min={2} max={200} step={1} onValueChange={(v) => setThreshold(Math.round(v))} />
        <ActionButton onClick={() => setSeed((s) => s + 1)}>Play again</ActionButton>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {STRATEGIES.map((s, i) => (
            <DemoStat key={s.value} value={pct(results[i].wins, 1)} label={s.label.toLowerCase()} tone={i < 2 ? undefined : 'emerald'} />
          ))}
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Under the powers-of-two prior, seeing 2ᵏ with k ≥ 1 means the other holds 2ᵏ⁺¹ with probability 2/5 and 2ᵏ⁻¹ with probability 3/5, an expected 11/10 of
          what you see. Average amounts won are not shown because under that prior they do not settle.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
