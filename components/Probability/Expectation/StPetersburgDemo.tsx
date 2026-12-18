'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { bernoulliCertaintyEquivalent, stPetersburg, stPetersburgCapped } from '@/lib/probability/expectation';
import { mulberry32 } from '@/lib/probability/random';
import { superscript } from '@/components/CollatzConjecture/shared/chart';
import { ChartPanel, Legend, LineChart } from '../shared/charts';
import { INK } from '../shared/palette';
import { fix, int } from '../shared/format';

/**
 * The St Petersburg game: toss a coin until it lands heads; heads on toss k pays 2ᵏ. Each toss
 * adds 2ᵏ · 2⁻ᵏ = 1 to the expectation, so it is infinite. Yet the average of real plays grows
 * only like log₂ of the number of plays, and a bank that can pay at most B makes the fair price
 * about log₂ B.
 */

const MAX = 1_000_000;

export function StPetersburgDemo() {
  const rng = useRef(mulberry32(1738));
  const [run, setRun] = useState({ plays: 0, total: 0, biggest: 0, history: [] as [number, number][] });
  const [bankExp, setBankExp] = useState(30);
  const [wealthExp, setWealthExp] = useState(3);
  const bank = 2 ** bankExp;
  const wealth = 10 ** wealthExp;

  const play = (n: number) => {
    let { plays, total, biggest } = run;
    const history = run.history.slice();
    let left = Math.min(n, MAX - plays);
    while (left > 0) {
      const piece = Math.max(1, Math.min(left, Math.ceil(plays * 0.05)));
      for (let i = 0; i < piece; i++) {
        const x = stPetersburg(rng.current);
        total += x;
        biggest = Math.max(biggest, x);
      }
      plays += piece;
      left -= piece;
      history.push([plays, total / plays]);
    }
    setRun({ plays, total, biggest, history });
  };

  const avg = run.plays ? run.total / run.plays : NaN;
  const guide: [number, number][] = [];
  for (let k = 0; k <= 20; k++) {
    const m = Math.max(1, Math.round(Math.pow(Math.max(100, run.plays), k / 20)));
    guide.push([m, Math.max(2, Math.log2(m))]);
  }
  const yMax = Math.max(12, ...run.history.map(([, y]) => y)) * 1.1;

  let callout = `The expectation is 2 · ½ + 4 · ¼ + 8 · ⅛ + … = 1 + 1 + 1 + …, which never stops growing. `;
  if (run.plays)
    callout += `Yet after ${int(run.plays)} plays the average payout is ${fix(avg, 2)}, near log₂ n = ${fix(Math.log2(run.plays), 1)}. It jumps whenever a long run of tails pays out (the biggest so far was ${int(run.biggest)}), then sinks back. `;
  callout += `A bank that can pay at most 2^${bankExp} makes the fair price only ${fix(stPetersburgCapped(bank), 1)}, and Daniel Bernoulli’s logarithmic utility values the game at ${fix(bernoulliCertaintyEquivalent(wealth), 2)} for someone with wealth ${int(wealth)}.`;

  return (
    <DemoFrame>
      <ChartPanel>
        <LineChart
          series={[
            { points: guide, colour: INK.approx, dash: '5 4' },
            { points: run.history, colour: INK.sim, width: 2 },
          ]}
          xDomain={[1, Math.max(100, run.plays)]}
          yDomain={[0, yMax]}
          logX
          refs={[{ y: stPetersburgCapped(bank), colour: INK.exact, label: `fair price with a 2${superscript(bankExp)} bank` }]}
          xLabel="plays (log scale)"
          yLabel="average payout"
          label="Running average payout of the St Petersburg game against log₂ of the number of plays."
        />
        <Legend
          items={[
            { colour: INK.sim, label: 'average payout' },
            { colour: INK.approx, label: 'log₂ n' },
            { colour: INK.exact, label: 'fair price, capped bank' },
          ]}
        />
      </ChartPanel>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => play(1)}>Play once</ActionButton>
          <ActionButton onClick={() => play(1000)}>Play 1,000</ActionButton>
          <ActionButton onClick={() => play(100_000)}>Play 100,000</ActionButton>
          <ActionButton onClick={() => setRun({ plays: 0, total: 0, biggest: 0, history: [] })}>Start again</ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Most the bank can pay" value={bankExp} min={4} max={60} displayValue={`2^${bankExp}`} onValueChange={(v) => setBankExp(Math.round(v))} />
          <LabeledSlider label="Your wealth (for log utility)" value={wealthExp} min={0} max={9} displayValue={int(wealth)} onValueChange={(v) => setWealthExp(Math.round(v))} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={run.plays ? fix(avg, 2) : '—'} label={`average of ${int(run.plays)} plays`} />
          <DemoStat value={fix(stPetersburgCapped(bank), 1)} label="fair price, capped bank" tone="cyan" />
          <DemoStat value={fix(bernoulliCertaintyEquivalent(wealth), 2)} label="worth with log utility" tone="fuchsia" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Payouts are capped at 2⁶⁰ in the simulation, which changes nothing that could be seen in a million plays.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
