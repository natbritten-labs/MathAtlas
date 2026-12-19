'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { GAMES, expectedValue, playGame } from '@/lib/probability/expectation';
import { moments } from '@/lib/probability/variance';
import { mulberry32 } from '@/lib/probability/random';
import { ChartPanel, Legend, LineChart } from '../shared/charts';
import { INK } from '../shared/palette';
import { fix, int } from '../shared/format';

/**
 * The expected value is the long-run average. Play a game many times and the average winnings
 * per play close in on Σ x·P(x), slowly for games whose payouts are spread out.
 */

const MAX = 2_000_000;

export function LongRunDemo() {
  const [which, setWhich] = useState(0);
  const g = GAMES[which];
  const ev = expectedValue(g.values, g.probs);
  const sd = moments(g.values, g.probs).sd;
  const rng = useRef(mulberry32(11));
  const [run, setRun] = useState({ plays: 0, total: 0, history: [] as [number, number][] });

  const play = (n: number) => {
    let { plays, total } = run;
    const history = run.history.slice();
    let left = Math.min(n, MAX - plays);
    while (left > 0) {
      const piece = Math.max(1, Math.min(left, Math.ceil(plays * 0.05)));
      for (let i = 0; i < piece; i++) total += playGame(rng.current, g);
      plays += piece;
      left -= piece;
      history.push([plays, total / plays]);
    }
    setRun({ plays, total, history });
  };

  const choose = (i: number) => {
    setWhich(i);
    setRun({ plays: 0, total: 0, history: [] });
  };

  const avg = run.plays ? run.total / run.plays : NaN;
  const ys = run.history.map(([, y]) => y);
  const lo = Math.min(ev - sd, ...ys.slice(Math.min(3, ys.length)));
  const hi = Math.max(ev + sd, ...ys.slice(Math.min(3, ys.length)));

  let callout = `${g.description} The expected value is Σ x · P(x) = ${fix(ev, 4)} per play.`;
  if (!run.plays) callout += ' Play to see the average settle on it.';
  else
    callout += ` After ${int(run.plays)} plays the average is ${fix(avg, 4)}, off by ${fix(Math.abs(avg - ev), 4)}; the typical error at this point is about σ/√n = ${fix(sd / Math.sqrt(run.plays), 4)}.`;
  if (g.id === 'lottery' && run.plays) callout += ' Rare big prizes make the average jump: the spread σ is large, so it takes many plays to settle.';
  if (g.id === 'roulette') callout += ' The house edge of 1/37 is small per bet and certain in the long run.';

  return (
    <DemoFrame>
      <ChartPanel>
        <LineChart
          series={[{ points: run.history, colour: INK.sim, width: 2 }]}
          xDomain={[1, Math.max(100, run.plays)]}
          yDomain={[lo, hi]}
          logX
          refs={[{ y: ev, colour: INK.exact, label: `E[X] = ${fix(ev, 3)}` }]}
          xLabel="plays (log scale)"
          yLabel="average per play"
          label={`Running average of ${g.name} against the expected value.`}
        />
        <Legend
          items={[
            { colour: INK.sim, label: 'running average' },
            { colour: INK.exact, label: 'expected value' },
          ]}
        />
      </ChartPanel>
      <DemoControls>
        <OptionGroup aria-label="Game" options={GAMES.map((x, i) => ({ value: i, label: x.name }))} value={which} onValueChange={choose} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => play(10)}>Play 10</ActionButton>
          <ActionButton onClick={() => play(1000)}>Play 1,000</ActionButton>
          <ActionButton onClick={() => play(100_000)}>Play 100,000</ActionButton>
          <ActionButton onClick={() => setRun({ plays: 0, total: 0, history: [] })}>Start again</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fix(ev, 4)} label="expected value" tone="cyan" />
          <DemoStat value={run.plays ? fix(avg, 4) : '—'} label={`average of ${int(run.plays)} plays`} />
          <DemoStat value={fix(sd, 2)} label="spread σ of one play" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Payouts: {g.values.map((v, i) => `${v} with probability ${+g.probs[i].toFixed(4)}`).join('; ')}. The scratch card and insurance policy are made-up examples.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
