'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { effectiveRate, growthFactor } from '@/lib/finance/time-value';
import { Plot, sample } from '../shared/Plot';
import { RateSlider, StatRow } from '../shared/controls';
import { fmt, pct } from '../shared/format';
import { FIN } from '../shared/palette';

const NAMED = [
  { m: 1, label: 'Yearly' },
  { m: 2, label: 'Twice' },
  { m: 4, label: 'Quarterly' },
  { m: 12, label: 'Monthly' },
  { m: 52, label: 'Weekly' },
  { m: 365, label: 'Daily' },
  { m: 8760, label: 'Hourly' },
];

/** One year split into m equal periods: the balance climbs in steps towards the exponential curve. */
export function FrequencyDemo() {
  const [rate, setRate] = useState(1);
  const [m, setM] = useState(4);
  const end = growthFactor(rate, 1, m);
  const limit = Math.exp(rate);
  const shown = Math.min(m, 365);
  const steps: [number, number][] = [[0, 1]];
  for (let k = 1; k <= shown; k++) {
    const t = k / shown;
    steps.push([t, growthFactor(rate, (k - 1) / shown, m)], [t, growthFactor(rate, t, m)]);
  }
  const table = [1, 2, 4, 12, 52, 365, 8760, 525600];

  return (
    <DemoFrame>
      <Plot
        label={`One dollar for a year at ${pct(rate, 0)}, compounded ${m} times, ends at ${end.toFixed(4)}; continuous compounding gives ${limit.toFixed(4)}.`}
        x={[0, 1]}
        y={[1, 1 + (limit - 1) * 1.12]}
        xLabel="Fraction of the year"
        yLabel="Value of $1"
        fy={(v) => `$${fmt(v, 2)}`}
        readY={(v) => `$${fmt(v, 3)}`}
        readX={(v) => `${Math.round(v * 12)} months`}
        hRules={[{ at: limit, color: FIN.model, label: `e^${fmt(rate, 2)} = ${fmt(limit, 4)}`.replace('e^1.00', 'e') }]}
        lines={[
          { pts: sample((t) => Math.exp(rate * t), 0, 1, 100), color: FIN.model, label: 'compounded continuously', dash: true },
          { pts: steps, color: FIN.cash, label: `compounded ${m.toLocaleString('en-US')} time${m === 1 ? '' : 's'} a year`, width: 2.6 },
        ]}
        points={[{ x: 1, y: end, color: FIN.cash }]}
      />
      <DemoControls>
        <StatRow>
          <DemoStat value={`$${fmt(end, 5)}`} label="after one year" tone="emerald" />
          <DemoStat value={pct(effectiveRate(rate, m), 3)} label="effective yearly rate" tone="emerald" />
          <DemoStat value={`$${fmt(limit, 5)}`} label="limit, compounding without pause" tone="amber" />
          <DemoStat value={`${fmt(((end - 1) / (limit - 1)) * 100, 2)}%`} label="of the limit’s interest" />
        </StatRow>
        <DemoCallout>
          {rate === 1 ? (
            m === 1 ? (
              <>One payment of 100% at the year’s end doubles the dollar. Split it into two payments of 50% and the first earns interest too: 1.5 × 1.5 = 2.25.</>
            ) : (
              <>
                At 100% a year, {m.toLocaleString('en-US')} periods give (1 + 1/{m.toLocaleString('en-US')}) multiplied by itself {m.toLocaleString('en-US')} times, or {fmt(end, 5)}. However finely you cut the year, it never passes e = 2.71828….
              </>
            )
          ) : (
            <>
              A quoted {pct(rate, 0)} compounded {m === 1 ? 'once' : `${m.toLocaleString('en-US')} times`} a year is really {pct(effectiveRate(rate, m), 2)}. Going all the way to continuous compounding would add only{' '}
              {fmt((limit - end) * 100, 3)} more cents on the dollar.
            </>
          )}
        </DemoCallout>
        <OptionGroup aria-label="Compounding frequency" value={m} onValueChange={setM} options={NAMED.map((n) => ({ value: n.m, label: n.label }))} />
        <div className="grid gap-x-5 gap-y-3 sm:grid-cols-2">
          <LabeledSlider label="Periods in the year" value={Math.min(m, 365)} displayValue={m.toLocaleString('en-US')} min={1} max={365} onValueChange={setM} />
          <RateSlider label="Quoted rate a year" value={rate} onValue={setRate} min={0.01} max={1} step={0.01} digits={0} tone="violet" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs tabular-nums">
            <thead>
              <tr className="text-left text-muted-foreground">
                <th className="py-1 pr-3 font-normal">Periods</th>
                {table.map((k) => (
                  <th key={k} className="px-2 py-1 text-right font-normal">{k.toLocaleString('en-US')}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="font-mono">
                <td className="py-1 pr-3 font-sans text-muted-foreground">$1 becomes</td>
                {table.map((k) => (
                  <td key={k} className={`px-2 py-1 text-right ${k === m ? 'font-bold text-module' : ''}`}>{growthFactor(rate, 1, k).toFixed(5)}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
        {m > 365 && <DemoNote>The drawing stops at 365 steps; the numbers use all {m.toLocaleString('en-US')}.</DemoNote>}
      </DemoControls>
    </DemoFrame>
  );
}
