'use client';

import { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { average, geometricMean, wealthPath } from '@/lib/finance/returns';
import { Plot } from '../shared/Plot';
import { ControlGrid, StatRow } from '../shared/controls';
import { money, moneyTick, pct } from '../shared/format';
import { FIN } from '../shared/palette';

const START = 100;
const signed = (v: number) => `${v > 0 ? '+' : ''}${pct(v, 0)}`;

/** A good year, a bad year, repeated: the average return against the growth you actually get. */
export function MeansDemo() {
  const [up, setUp] = useState(0.5);
  const [down, setDown] = useState(-0.4);
  const [pairs, setPairs] = useState(10);
  const returns = Array.from({ length: pairs * 2 }, (_, i) => (i % 2 === 0 ? up : down));
  const mean = average([up, down]);
  const growth = geometricMean([up, down]);
  const spread = (up - down) / 2;
  const path = wealthPath(returns, START);
  const end = path[path.length - 1];
  const promised = START * Math.pow(1 + mean, pairs * 2);
  const years = pairs * 2;
  const approx = mean - (spread * spread) / 2;
  const top = Math.max(...path, promised, START) * 1.08;

  return (
    <DemoFrame>
      <Plot
        label={`${money(START)} through alternate years of ${signed(up)} and ${signed(down)}: ${money(end, 2)} after ${years} years, against ${money(promised, 2)} at the average return every year.`}
        x={[0, years]}
        y={[0, top]}
        height={290}
        xLabel="Years"
        yLabel="Value of $100"
        fy={moneyTick}
        readX={(v) => `year ${v.toFixed(1)}`}
        readY={(v) => money(v, 2)}
        lines={[
          { pts: Array.from({ length: years + 1 }, (_, t) => [t, START * Math.pow(1 + mean, t)] as [number, number]), color: FIN.model, label: 'the average return every year', dash: true },
          { pts: path.map((v, t) => [t, v] as [number, number]), color: FIN.stock, label: 'what you have', width: 2.6 },
          { pts: Array.from({ length: years + 1 }, (_, t) => [t, START * Math.pow(1 + growth, t)] as [number, number]), color: FIN.cash, label: 'the steady rate that matches it' },
        ]}
      />
      <DemoControls>
        <StatRow>
          <DemoStat value={pct(mean, 1)} label="average return (arithmetic mean)" tone="amber" />
          <DemoStat value={pct(growth, 2)} label="growth a year (geometric mean)" tone={growth >= 0 ? 'emerald' : 'rose'} />
          <DemoStat value={pct(approx, 2)} label="estimate: average − ½ variance" />
          <DemoStat value={money(end, 2)} label={`what $100 became in ${years} years`} />
        </StatRow>
        <DemoCallout>
          {up === down ? (
            <>With the same return every year the two averages agree. Pull the two sliders apart and the growth rate falls behind.</>
          ) : mean > 0 && growth < 0 ? (
            <>
              The average return is {pct(mean, 1)} and you are losing money. {signed(up)} then {signed(down)} multiplies your wealth by {(1 + up).toFixed(2)} × {(1 + down).toFixed(2)} = {((1 + up) * (1 + down)).toFixed(2)} every two years, whichever comes first.
            </>
          ) : (
            <>
              Averages say {pct(mean, 1)} a year, but the money grows at {pct(growth, 2)}.{' '}
              {Math.min(down, up) < 0
                ? `After a loss of ${pct(-Math.min(down, up), 0)} you need a gain of ${pct(1 / (1 + Math.min(down, up)) - 1, 0)} to get back to where you were.`
                : 'The gap comes from the swings alone: there is no losing year here.'}
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => { setUp(0.5); setDown(-0.4); }}>+50%, −40%</ActionButton>
          <ActionButton onClick={() => { setUp(0.05); setDown(0.05); }}>5% every year</ActionButton>
          <ActionButton onClick={() => { setUp(0.25); setDown(-0.1); }}>+25%, −10%</ActionButton>
          <ActionButton onClick={() => { setUp(1); setDown(-0.5); }}>Double, then halve</ActionButton>
        </div>
        <ControlGrid>
          <LabeledSlider label="Return in odd years" value={up} displayValue={signed(up)} min={-0.9} max={1.5} step={0.05} onValueChange={(v) => setUp(+v.toFixed(2))} tone="emerald" />
          <LabeledSlider label="Return in even years" value={down} displayValue={signed(down)} min={-0.9} max={1.5} step={0.05} onValueChange={(v) => setDown(+v.toFixed(2))} tone="rose" />
          <LabeledSlider label="Years" value={pairs} displayValue={years} min={1} max={20} onValueChange={setPairs} />
        </ControlGrid>
        <DemoNote>The estimate works well for swings of up to about 20%, and can drift well off beyond that.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
