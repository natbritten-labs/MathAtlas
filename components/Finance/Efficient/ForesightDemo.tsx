'use client';

import { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { breakEvenRate, foresightHistory } from '@/lib/finance/markets';
import { stdev } from '@/lib/finance/returns';
import { Plot } from '../shared/Plot';
import { RateSlider, StatRow } from '../shared/controls';
import { pct } from '../shared/format';
import { FIN } from '../shared/palette';

const OWN_RATE = Math.round(breakEvenRate() * 400) / 400;
const swings = (xs: number[]) => stdev(xs.slice(1).map((x, i) => Math.log(x / xs[i])));

/** Shiller's comparison: real share prices against the value of the dividends that really followed. */
export function ForesightDemo() {
  const [rate, setRate] = useState(OWN_RATE);
  const [view, setView] = useState<'levels' | 'ratio'>('levels');
  const h = useMemo(() => foresightHistory(rate), [rate]);
  const base = h[0].price;
  const price = h.map((y) => y.price / base);
  const star = h.map((y) => y.foresight / base);
  const ratio = h.map((y) => y.price / y.foresight);
  const first = h[0].year;
  const last = h[h.length - 1].year;
  const sp = swings(h.map((y) => y.price));
  const sf = swings(h.map((y) => y.foresight));
  const hi = h[ratio.indexOf(Math.max(...ratio))];
  const lo = h[ratio.indexOf(Math.min(...ratio))];
  const levels = view === 'levels';
  const ys = levels ? [...price, ...star] : ratio;

  return (
    <DemoFrame>
      <Plot
        label={`Real US share prices and the present value of the dividends that followed, ${first} to ${last}. Prices changed by ${pct(sp, 0)} in a typical year, the dividend value by ${pct(sf, 1)}.`}
        x={[first, last]}
        y={[Math.min(...ys) * 0.85, Math.max(...ys) * 1.15]}
        logY
        height={320}
        xLabel="End of year"
        yLabel={levels ? `After inflation, with the price in ${first} as 1` : 'Price divided by the value with foresight'}
        fx={(v) => String(Math.round(v))}
        fy={(v) => `${+v.toPrecision(2)}×`}
        readY={(v) => `${v.toFixed(2)}×`}
        lines={
          levels
            ? [
                { pts: h.map((y, i) => [y.year, star[i]] as [number, number]), color: FIN.model, label: 'worth with perfect foresight', width: 2.4 },
                { pts: h.map((y, i) => [y.year, price[i]] as [number, number]), color: FIN.stock, label: 'actual price', width: 2.4 },
              ]
            : [{ pts: h.map((y, i) => [y.year, ratio[i]] as [number, number]), color: FIN.stock, label: 'price over foresight value', width: 2.4 }]
        }
        hRules={levels ? [] : [{ at: 1, color: FIN.model, label: 'price exactly right' }]}
      />
      <DemoControls>
        <StatRow>
          <DemoStat value={pct(sp, 1)} label="typical yearly change in price" />
          <DemoStat value={pct(sf, 1)} label="typical change in the foresight value" tone="amber" />
          <DemoStat value={`${hi.year}: ${Math.max(...ratio).toFixed(1)}×`} label="price highest against it" tone="rose" />
          <DemoStat value={`${lo.year}: ${Math.min(...ratio).toFixed(1)}×`} label="price lowest against it" tone="emerald" />
        </StatRow>
        <DemoCallout>
          Prices swung about {Math.round(sp / sf)} times as much from year to year as the value of the dividends that followed.{' '}
          {Math.abs(rate - OWN_RATE) < 0.003
            ? 'This rate is the return the record itself delivered, so the two lines start and end close together.'
            : rate < OWN_RATE
              ? 'At a rate this low the dividends look worth far more than anyone paid, yet the line stays just as smooth.'
              : 'At a rate this high the stocks look overpriced for most of the record, yet the line stays smooth.'}{' '}
          No constant rate makes the pale line wobble like the purple one.
        </DemoCallout>
        <OptionGroup
          aria-label="Show"
          value={view}
          onValueChange={setView}
          options={[
            { value: 'levels', label: 'Price and value' },
            { value: 'ratio', label: 'Price over value' },
          ]}
        />
        <RateSlider label="Constant real rate used to discount" value={rate} onValue={setRate} min={0.04} max={0.12} step={0.0025} tone="amber" />
        <DemoNote>
          Our own rerun of the idea on yearly figures from the Federal Reserve’s Financial Accounts of the United States, adjusted with the consumer price index. Shiller used stock index data from 1871 on and tested it differently. The Fed series
          covers all nonfinancial corporations, including closely held ones, so its returns run above those of listed shares. Dividends after {last} are unknown, so the last price stands in for them, which forces the lines to meet there.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
