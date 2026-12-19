'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { ASSET_LAST, ASSET_YEARS, STOCKS_FIRST, realRate } from '@/lib/finance/inflation';
import { shuffledReturns } from '@/lib/finance/markets';
import { geometricMean, withdrawalPath } from '@/lib/finance/returns';
import { Plot } from '../shared/Plot';
import { ControlGrid } from '../shared/controls';
import { money, moneyTick, pct, plural } from '../shared/format';
import { FIN } from '../shared/palette';

const START = 100000;
type Order = 'reversed' | 'worst' | 'best' | 'shuffled';
const ORDER_NAMES: Record<Order, string> = { reversed: 'last year first', worst: 'worst years first', best: 'best years first', shuffled: 'shuffled' };

/** Real yearly stock returns in different orders, with a fixed sum taken out or paid in each year. */
export function SequenceDemo() {
  const [from, setFrom] = useState(2000);
  const [flow, setFlow] = useState<'out' | 'none' | 'in'>('out');
  const [share, setShare] = useState(0.05);
  const [order, setOrder] = useState<Order>('reversed');
  const [seed, setSeed] = useState(1);
  const returns = useMemo(() => ASSET_YEARS.filter((y) => y.year >= from && y.stocks !== null).map((y) => realRate(y.stocks!, y.inflation)), [from]);
  const other = useMemo(() => {
    if (order === 'reversed') return [...returns].reverse();
    if (order === 'worst') return [...returns].sort((a, b) => a - b);
    if (order === 'best') return [...returns].sort((a, b) => b - a);
    return shuffledReturns(returns, seed);
  }, [returns, order, seed]);
  const yearly = flow === 'none' ? 0 : (flow === 'out' ? 1 : -1) * share * START;
  const real = withdrawalPath(START, yearly, returns);
  const alt = withdrawalPath(START, yearly, other);
  const ends = [real[real.length - 1], alt[alt.length - 1]];
  const broke = (p: number[]) => p.indexOf(0);
  const b0 = broke(real);
  const b1 = broke(alt);
  const toPts = (p: number[]) => p.map((v, t) => [t, v] as [number, number]);
  const n = returns.length;
  const fate = (end: number, b: number) => (b > 0 ? `runs out in year ${b}` : `ends with ${money(end)}`);

  return (
    <DemoFrame>
      <Plot
        label={`${money(START)} in stocks over ${n} years. In the order it happened the money ${fate(ends[0], b0)}; ${ORDER_NAMES[order]}, it ${fate(ends[1], b1)}.`}
        x={[0, n]}
        y={[0, Math.max(...real, ...alt) * 1.08]}
        height={310}
        left={56}
        xLabel="Years"
        yLabel={`Value in money of the start of ${from}`}
        fy={moneyTick}
        readX={(v) => `year ${v.toFixed(0)}`}
        readY={(v) => money(v)}
        lines={[
          { pts: toPts(alt), color: FIN.option, label: ORDER_NAMES[order], width: 2.4 },
          { pts: toPts(real), color: FIN.stock, label: 'as it happened', width: 2.8 },
        ]}
        points={[...(b0 > 0 ? [{ x: b0, y: 0, color: FIN.loss }] : []), ...(b1 > 0 ? [{ x: b1, y: 0, color: FIN.loss }] : [])]}
      />
      <DemoControls>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[300px] text-right font-mono text-xs tabular-nums">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 text-left font-sans font-normal">Order of the years</th>
                <th className="font-sans font-normal">Growth a year</th>
                <th className="font-sans font-normal">{flow === 'none' ? 'Ends with' : 'What happens'}</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {[
                { name: 'as it happened', color: FIN.stock, r: returns, end: ends[0], b: b0 },
                { name: ORDER_NAMES[order], color: FIN.option, r: other, end: ends[1], b: b1 },
              ].map((row, i) => (
                <tr key={i} className="border-t">
                  <td className="py-1.5 text-left font-sans text-xs sm:text-sm">
                    <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ background: row.color }} />
                    {row.name}
                  </td>
                  <td>{pct(geometricMean(row.r), 2)}</td>
                  <td className={row.b > 0 ? 'text-rose-600 dark:text-rose-400' : ''}>{row.b > 0 ? `empty, year ${row.b}` : money(row.end)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DemoCallout>
          {flow === 'none' ? (
            <>Leave the money alone and the order makes no difference. Multiplication doesn’t care which factor comes first, so both lines end at {money(ends[0])}.</>
          ) : flow === 'out' ? (
            (b0 > 0) !== (b1 > 0) ? (
              <>
                The same {n} returns, the same average, the same {money(share * START)} taken out each year. One order {fate(ends[0], b0)} and the other {fate(ends[1], b1)}. Losses that come early hit a large sum, and selling to live on after a fall leaves
                less to recover.
              </>
            ) : (
              <>
                Both orders have the same average, but one {fate(ends[0], b0)} and the other {fate(ends[1], b1)}. Change how much is taken out, and find where one order survives and the other doesn’t.
              </>
            )
          ) : (
            <>
              Paying in turns it around. Bad years early on are now cheap years to buy in, while bad years at the end hit everything saved. As it happened the money {fate(ends[0], b0)}; {ORDER_NAMES[order]}, it {fate(ends[1], b1)}.
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          <OptionGroup
            aria-label="Each year"
            value={flow}
            onValueChange={setFlow}
            options={[
              { value: 'out', label: 'Take money out' },
              { value: 'none', label: 'Leave it alone' },
              { value: 'in', label: 'Pay money in' },
            ]}
          />
          <OptionGroup
            aria-label="Compare with"
            value={order}
            onValueChange={setOrder}
            options={[
              { value: 'reversed', label: 'Reversed', tone: 'orange' },
              { value: 'worst', label: 'Worst first', tone: 'orange' },
              { value: 'best', label: 'Best first', tone: 'orange' },
              { value: 'shuffled', label: 'Shuffled', tone: 'orange' },
            ]}
          />
          {order === 'shuffled' && <ActionButton onClick={() => setSeed((s) => s + 1)}>Shuffle again</ActionButton>}
        </div>
        <ControlGrid columns={2}>
          <LabeledSlider label="Taken out or paid in each year" value={share} displayValue={money(share * START)} min={0.01} max={0.12} step={0.0025} onValueChange={(v) => setShare(+v.toFixed(4))} disabled={flow === 'none'} />
          <LabeledSlider label="Returns from the start of" value={from} displayValue={`${from} (${plural(n, 'year')})`} min={STOCKS_FIRST} max={2015} onValueChange={setFrom} />
        </ControlGrid>
        <DemoNote>
          Yearly returns to {ASSET_LAST} of the C Fund, an index fund of large US companies for government employees, after inflation. The yearly sum keeps its buying power and moves at the start of each year. An all-stock holding makes the effect
          easy to see. It isn’t a suggestion.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
