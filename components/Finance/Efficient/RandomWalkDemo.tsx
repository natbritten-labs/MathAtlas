'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { coinReturns, shuffledReturns } from '@/lib/finance/markets';
import { STOCK_FUND, maxDrawdown, simpleReturns, stdev, wealthPath } from '@/lib/finance/returns';
import { mulberry32, shuffle } from '@/lib/rl/random';
import { Plot, thin } from '../shared/Plot';
import { money, pct } from '../shared/format';
import { FIN } from '../shared/palette';

const RETURNS = simpleReturns(STOCK_FUND.prices);
const KINDS = ['real', 'shuffled', 'coin'] as const;
type Kind = (typeof KINDS)[number];
const NAMES: Record<Kind, string> = { real: 'real prices', shuffled: 'the same days, shuffled', coin: 'coin tosses' };
const COLORS: Record<Kind, string> = { real: FIN.stock, shuffled: FIN.option, coin: FIN.bond };
const LETTERS = ['A', 'B', 'C'];

/** Real prices beside two fakes with the same average and spread; the labels can be hidden or shown. */
export function RandomWalkDemo() {
  const [seed, setSeed] = useState(4);
  const [named, setNamed] = useState(false);
  const [years, setYears] = useState(10);
  const days = years * 250;
  const { start, order, paths } = useMemo(() => {
    const rng = mulberry32(seed * 31 + years);
    const s = Math.floor(rng() * (RETURNS.length - days));
    const window = RETURNS.slice(s, s + days);
    const series: Record<Kind, number[]> = { real: window, shuffled: shuffledReturns(window, seed + 1000), coin: coinReturns(window, seed + 2000) };
    return {
      start: s,
      order: shuffle(rng, [...KINDS]),
      paths: Object.fromEntries(KINDS.map((k) => [k, { returns: series[k], path: wealthPath(series[k], 100) }])) as Record<Kind, { returns: number[]; path: number[] }>,
    };
  }, [seed, years, days]);
  const all = KINDS.flatMap((k) => paths[k].path);
  const y: [number, number] = [Math.min(...all) * 0.95, Math.max(...all) * 1.05];
  const from = STOCK_FUND.dates[start];
  const to = STOCK_FUND.dates[start + days];

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-3">
        {order.map((k, i) => (
          <Plot
            key={k}
            label={named ? `Chart ${LETTERS[i]}: ${NAMES[k]}, ending at ${money(paths[k].path[days])} from $100.` : `Chart ${LETTERS[i]}: a price path over ${days} days. Its source is hidden.`}
            x={[0, days]}
            y={y}
            logY
            height={210}
            left={42}
            yLabel={named ? `${LETTERS[i]}: ${NAMES[k]}` : LETTERS[i]}
            xTicks={[0, days / 2, days]}
            fx={(v) => (v === 0 ? '' : `${Math.round(v)} days`)}
            fy={(v) => `$${Math.round(v)}`}
            readout={false}
            legend={false}
            lines={[{ pts: thin(paths[k].path.map((v, t) => [t, v] as [number, number]), 400), color: named ? COLORS[k] : FIN.actual, width: 1.5 }]}
          />
        ))}
      </div>
      <DemoControls>
        <DemoCallout>
          {named ? (
            <>
              {LETTERS[order.indexOf('real')]} is the stock fund from {from} to {to}. {LETTERS[order.indexOf('shuffled')]} uses exactly the same daily returns in a random order, so the two end at the same price. {LETTERS[order.indexOf('coin')]} goes up
              or down by the same typical amount at the toss of a coin. All three show runs, peaks and “trends”.
            </>
          ) : (
            <>One of these is the price of a real fund of US stocks. One is the same days in a random order, and one is made of coin tosses. Look for the difference, then show the names.</>
          )}
        </DemoCallout>
        {named && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[300px] text-right font-mono text-xs tabular-nums">
              <thead className="font-sans text-muted-foreground">
                <tr>
                  <th className="py-1 text-left font-normal">Chart</th>
                  <th className="font-normal">Daily swing</th>
                  <th className="font-normal">Worst day</th>
                  <th className="font-normal">Deepest fall</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {order.map((k, i) => (
                  <tr key={k} className="border-t">
                    <td className="py-1.5 text-left font-sans text-xs sm:text-sm">
                      <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ background: COLORS[k] }} />
                      {LETTERS[i]}: {NAMES[k]}
                    </td>
                    <td>{pct(stdev(paths[k].returns), 2)}</td>
                    <td>{pct(Math.min(...paths[k].returns), 1)}</td>
                    <td>{pct(-maxDrawdown(paths[k].path).depth, 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={named} onPressedChange={setNamed}>
            Show which is which
          </ToggleButton>
          <ActionButton onClick={() => { setSeed((s) => s + 1); setNamed(false); }}>Another three</ActionButton>
        </div>
        <LabeledSlider label="Length" value={years} displayValue={`${years} years`} min={1} max={15} onValueChange={setYears} />
        <DemoNote>Daily prices of the Thrift Savings Plan’s C Fund, which follows large US companies, 2003 to April 2023. A year is taken as 250 trading days.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
