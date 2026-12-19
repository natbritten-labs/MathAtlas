'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { ASSET_FIRST, ASSET_LAST, assetGrowth, pathRate, STOCKS_FIRST, type AssetClass } from '@/lib/finance/inflation';
import { Plot } from '../shared/Plot';
import { money, pct, plural } from '../shared/format';
import { FIN } from '../shared/palette';

const ASSETS: { key: AssetClass; name: string; color: string }[] = [
  { key: 'stocks', name: 'stocks', color: FIN.stock },
  { key: 'bonds', name: '10-year Treasuries', color: FIN.bond },
  { key: 'bills', name: '3-month bills', color: FIN.cash },
  { key: 'cash', name: 'banknotes', color: FIN.actual },
];

/** What $1 in four assets became, before and after inflation, from any starting year. */
export function RealReturnsDemo() {
  const [from, setFrom] = useState(STOCKS_FIRST);
  const [view, setView] = useState<'real' | 'nominal'>('real');
  const real = view === 'real';
  const rows = ASSETS.map((a) => ({ ...a, path: assetGrowth(a.key, from, real), realPath: assetGrowth(a.key, from, true), nominalPath: assetGrowth(a.key, from, false) })).filter((r) => r.path.length > 1);
  const ys = rows.flatMap((r) => r.path.map(([, v]) => v));
  const years = ASSET_LAST - from + 1;
  const losers = rows.filter((r) => pathRate(r.realPath) < 0 && r.key !== 'cash');
  const bills = rows.find((r) => r.key === 'bills')!;
  const cash = rows.find((r) => r.key === 'cash')!;
  const end = (p: [number, number][]) => p[p.length - 1][1];

  return (
    <DemoFrame>
      <Plot
        label={`Growth of $1 from the start of ${from}, ${real ? 'after' : 'before'} inflation: ${rows.map((r) => `${r.name} ${money(end(r.path), 2)}`).join(', ')}.`}
        x={[from, ASSET_LAST + 1]}
        y={[Math.min(0.8, Math.min(...ys) * 0.9), Math.max(1.3, Math.max(...ys) * 1.15)]}
        logY
        xLabel="Start of year"
        yLabel={real ? 'Value of $1 in buying power' : 'Value of $1 in dollars'}
        fx={(v) => String(Math.round(v))}
        fy={(v) => `$${+v.toPrecision(2)}`}
        readY={(v) => money(v, 2)}
        lines={rows.map((r) => ({ pts: r.path, color: r.color, label: r.name, width: 2.4 }))}
        hRules={[{ at: 1, color: FIN.dim }]}
      />
      <DemoControls>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[300px] text-right font-mono text-xs tabular-nums">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 text-left font-sans font-normal">$1 from {from}</th>
                <th className="font-sans font-normal">Became</th>
                <th className="font-sans font-normal">Real value</th>
                <th className="font-sans font-normal">Real a year</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {rows.map((r) => (
                <tr key={r.key} className="border-t">
                  <td className="py-1.5 text-left font-sans text-xs sm:text-sm">
                    <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ background: r.color }} />
                    {r.name}
                  </td>
                  <td>{money(end(r.nominalPath), 2)}</td>
                  <td>{money(end(r.realPath), 2)}</td>
                  <td>{pct(pathRate(r.realPath), 1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DemoCallout>
          {losers.length > 0 ? (
            <>
              Since {from}, {losers.map((l) => l.name).join(' and ')} earned interest every year and still lost buying power: {money(end(losers[0].nominalPath), 2)} at the end bought what {money(end(losers[0].realPath), 2)} bought at
              the start.
            </>
          ) : (
            <>
              Over {plural(years, 'year')} banknotes lost {pct(1 - end(cash.realPath), 0)} of their buying power. Bills turned $1 into {money(end(bills.nominalPath), 2)}, but most of that only kept up with prices: in buying power they made{' '}
              {money(end(bills.realPath), 2)}.
            </>
          )}
        </DemoCallout>
        <OptionGroup
          aria-label="Show values"
          value={view}
          onValueChange={setView}
          options={[
            { value: 'real', label: 'After inflation' },
            { value: 'nominal', label: 'In dollars' },
          ]}
        />
        <LabeledSlider label="Start of year" value={from} min={ASSET_FIRST} max={2020} onValueChange={setFrom} />
        <DemoNote>
          Stocks appear from {STOCKS_FIRST}, when the record of the fund used here begins: the C Fund of the US government’s Thrift Savings Plan, an index fund of large companies. Bonds are a 10-year Treasury bought each year at the December
          average yield; bills earn the average 3-month rate. No taxes or dealing costs. These are records of one country’s past and say nothing certain about the future.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
