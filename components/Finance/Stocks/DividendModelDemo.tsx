'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { dividendValues, gordonValue } from '@/lib/finance/stocks';
import { Plot, sample } from '../shared/Plot';
import { ControlGrid, RateSlider, StatRow } from '../shared/controls';
import { money, moneyTick, pct, pctTick } from '../shared/format';
import { FIN } from '../shared/palette';

const YEARS = 60;

/** The growing-dividend formula: value against growth, and where in time the value sits. */
export function DividendModelDemo() {
  const [d, setD] = useState(2);
  const [r, setR] = useState(0.07);
  const [g, setG] = useState(0.04);
  const value = gordonValue(d, r, g);
  const finite = Number.isFinite(value);
  const flows = dividendValues(d, r, g, YEARS);
  const cap = finite ? Math.max(value * 2.2, gordonValue(d, r, 0) * 3) : gordonValue(d, r, 0) * 8;
  const within = (n: number) => flows.slice(0, n).reduce((a, b) => a + b, 0) / value;
  const cell = (dr: number, dg: number) => gordonValue(d, r + dr, g + dg);
  const show = (v: number) => (Number.isFinite(v) && v < 1e6 ? money(v, v < 1000 ? 2 : 0) : 'no limit');

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-2">
        <Plot
          label={`Value of a share paying ${money(d, 2)} next year, against dividend growth, at a required return of ${pct(r, 2)}. At ${pct(g, 2)} growth it is ${show(value)}.`}
          x={[0, Math.max(r + 0.01, 0.06)]}
          y={[0, cap]}
          xLabel="Dividend growth a year, for ever"
          yLabel="Value of a share"
          fx={pctTick}
          fy={moneyTick}
          readX={(v) => pct(v, 2)}
          readY={(v) => money(v, 2)}
          onPick={(v) => setG(Math.round(Math.min(v, 0.1) * 400) / 400)}
          legend={false}
          lines={[{ pts: sample((x) => gordonValue(d, r, x), 0, r - 0.0003, 400), color: FIN.stock, label: 'value', width: 2.8 }]}
          vRules={[{ at: r, color: FIN.loss, label: 'growth = return' }]}
          points={finite ? [{ x: g, y: value, color: FIN.stock, label: show(value) }] : []}
        />
        <Plot
          label={finite ? `Value today of each of the next ${YEARS} dividends. The first twenty hold ${pct(within(20), 0)} of the share’s value.` : 'Each dividend is worth as much today as the one before or more, so they add up without limit.'}
          x={[0.4, YEARS + 0.6]}
          y={[0, Math.max(...flows) * 1.15]}
          xLabel="Year the dividend is paid"
          yLabel="Each dividend, worth today"
          fy={(v) => money(v, 2)}
          readout={false}
          bars={flows.map((v, i) => ({ x0: i + 0.6, x1: i + 1.4, y1: v, color: i < 20 ? FIN.cash : 'rgba(52, 211, 153, 0.4)' }))}
        />
      </div>
      <DemoControls>
        <StatRow>
          <DemoStat value={show(value)} label="value of a share" />
          <DemoStat value={finite ? (value / d).toFixed(1) : 'no limit'} label="times next year’s dividend" />
          <DemoStat value={finite ? pct(within(20), 0) : '0%'} label="of it from the first 20 dividends" tone="emerald" />
          <DemoStat value={finite ? pct(d / value, 2) : '–'} label="dividend yield, equal to r − g" tone="emerald" />
        </StatRow>
        <DemoCallout>
          {!finite ? (
            <>If dividends grow as fast as you discount them, each is worth at least as much today as the last and the sum has no limit. No company outgrows the economy for ever, so treat this as a sign that the assumption is wrong, not that the share is priceless.</>
          ) : r - g < 0.015 ? (
            <>
              The gap r − g is only {pct(r - g, 2)}, so the value is {(value / d).toFixed(0)} dividends, and only {pct(within(20), 0)} of it comes from the first twenty. One more quarter-point of growth would add {cell(0, 0.0025) < Infinity ? pct(cell(0, 0.0025) / value - 1, 0) : 'an unlimited amount'}.
            </>
          ) : (
            <>
              Half a point more growth would raise the value by {pct(cell(0, 0.005) / value - 1, 0)}, and half a point less would cut it by {pct(1 - cell(0, -0.005) / value, 0)}. Nobody can forecast growth for ever to within half a point.
            </>
          )}
        </DemoCallout>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[300px] text-right font-mono text-xs tabular-nums">
            <caption className="pb-1 text-left font-sans text-xs text-muted-foreground">The same share if each guess is one point out</caption>
            <thead className="font-sans text-muted-foreground">
              <tr>
                <th className="py-1 text-left font-normal">Required return</th>
                {[-0.01, 0, 0.01].map((dg) => (
                  <th key={dg} className="font-normal">
                    growth {pct(g + dg, 1)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[-0.01, 0, 0.01].map((dr) => (
                <tr key={dr} className="border-t">
                  <td className="py-1.5 text-left font-sans">{pct(r + dr, 1)}</td>
                  {[-0.01, 0, 0.01].map((dg) => (
                    <td key={dg} className={dr === 0 && dg === 0 ? 'font-bold text-module' : ''}>
                      {show(cell(dr, dg))}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ControlGrid>
          <LabeledSlider label="Dividend next year, per share" value={d} displayValue={money(d, 2)} min={0.25} max={10} step={0.25} onValueChange={setD} tone="emerald" />
          <RateSlider label="Required return a year (r)" value={r} onValue={setR} min={0.03} max={0.15} tone="violet" />
          <RateSlider label="Dividend growth a year (g)" value={g} onValue={setG} max={0.1} />
        </ControlGrid>
        <DemoNote>Bright green bars are the first twenty dividends.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
