'use client';

import { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { ECON } from '@/components/shared/economicsPalette';
import { BROAD_DOLLAR_M, CNY_PER_USD_M, JPY_PER_USD_M, USD_PER_GBP_M } from '@/lib/macroeconomics/data/exchange-rates';
import { endYear, formatDate, startYear, valueAt, type Series } from '@/lib/macroeconomics/series';
import { fmt, signed } from '../shared/chart';
import { TimeChart, seriesPts } from '../shared/TimeChart';

/**
 * Half a century of floating exchange rates (and some pegs), with the
 * events that moved them. Pick a currency and a span to measure how far the
 * dollar rose or fell.
 */

type Pair = 'gbp' | 'jpy' | 'cny' | 'broad';
const PAIRS: Record<Pair, { s: Series; label: string; unit: string; digits: number; dollarUpWhenUp: boolean; events: { x: number; label: string }[] }> = {
  gbp: {
    s: USD_PER_GBP_M,
    label: 'US dollars per British pound',
    unit: '$ per £',
    digits: 3,
    dollarUpWhenUp: false,
    events: [
      { x: 1971 + 7 / 12, label: 'Nixon closes the gold window' },
      { x: 1985 + 1 / 12, label: 'pound near $1.10' },
      { x: 1992 + 8 / 12, label: 'Black Wednesday' },
      { x: 2016 + 5 / 12, label: 'Brexit vote' },
      { x: 2022 + 8 / 12, label: 'mini-budget' },
    ],
  },
  jpy: {
    s: JPY_PER_USD_M,
    label: 'Japanese yen per US dollar',
    unit: '¥ per $',
    digits: 1,
    dollarUpWhenUp: true,
    events: [
      { x: 1971 + 7 / 12, label: 'end of ¥360' },
      { x: 1985 + 8 / 12, label: 'Plaza Accord' },
      { x: 2011 + 9 / 12, label: 'yen record high' },
      { x: 2013 + 3 / 12, label: 'Abenomics QE' },
      { x: 2024 + 6 / 12, label: 'yen passes 160 per dollar (2024)' },
    ],
  },
  cny: {
    s: CNY_PER_USD_M,
    label: 'Chinese yuan per US dollar',
    unit: '¥ per $',
    digits: 3,
    dollarUpWhenUp: true,
    events: [
      { x: 1994, label: 'rates unified' },
      { x: 2005 + 6 / 12, label: 'peg loosened' },
      { x: 2008 + 6 / 12, label: 're-pegged' },
      { x: 2015 + 7 / 12, label: 'surprise devaluation' },
    ],
  },
  broad: {
    s: BROAD_DOLLAR_M,
    label: 'Broad trade-weighted dollar index (Jan 2006 = 100)',
    unit: 'index',
    digits: 1,
    dollarUpWhenUp: true,
    events: [
      { x: 2008 + 9 / 12, label: 'Lehman: flight to dollars' },
      { x: 2020 + 2 / 12, label: 'pandemic dash for cash' },
      { x: 2022 + 9 / 12, label: 'Fed hikes' },
    ],
  },
};

export function ExchangeRates() {
  const [pair, setPair] = useState<Pair>('jpy');
  const p = PAIRS[pair];
  const first = Math.ceil(startYear(p.s));
  const last = endYear(p.s) - 1 / 12;
  const [from, setFrom] = useState(1985);
  const [to, setTo] = useState(1995);
  const a = Math.max(first, Math.min(from, to - 1));
  const b = Math.min(last, Math.max(to, a + 1));
  const v0 = valueAt(p.s, a);
  const v1 = valueAt(p.s, b);
  const change = v0 && v1 ? (v1 / v0 - 1) * 100 : NaN;
  const dollar = p.dollarUpWhenUp ? change : v0 && v1 ? (v0 / v1 - 1) * 100 : NaN;
  const lines = useMemo(() => [{ pts: seriesPts(p.s), color: ECON.money, label: p.label, width: 2 }], [p]);

  return (
    <DemoFrame>
      <TimeChart
        legend={false}
        lines={lines}
        xRange={[startYear(p.s), endYear(p.s)]}
        yLabel={p.unit}
        recessions={12}
        bands={[{ start: a, end: b, color: 'rgba(253,230,138,0.14)' }]}
        vLines={p.events.map((e) => ({ x: e.x, color: 'rgba(167,139,250,0.6)', label: e.label }))}
        hoverLabel={(x) => formatDate(Math.floor(x * 12) / 12, 12)}
        digits={p.digits}
        onPick={(x) => {
          if (Math.abs(x - a) < Math.abs(x - b)) setFrom(Math.round(x));
          else setTo(Math.round(x));
        }}
        height={310}
        ariaLabel={`${p.label} since ${first}.`}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={v0 === null ? '–' : fmt(v0, p.digits)} label={formatDate(a, 12)} />
          <DemoStat value={v1 === null ? '–' : fmt(v1, p.digits)} label={formatDate(b, 12)} />
          <DemoStat value={`${signed(dollar, 1)}%`} label="change in the dollar’s value" tone={dollar >= 0 ? 'emerald' : 'rose'} />
          <DemoStat value={`${fmt(b - a, 1)} yrs`} label="span" />
        </div>
        <DemoCallout>
          {!Number.isFinite(dollar)
            ? 'No data for that span.'
            : `From ${formatDate(a, 12)} to ${formatDate(b, 12)} the dollar ${dollar >= 0 ? 'gained' : 'lost'} ${fmt(Math.abs(dollar), 1)}% ${pair === 'broad' ? 'against a basket of trading partners’ currencies' : `against the ${pair === 'gbp' ? 'pound' : pair === 'jpy' ? 'yen' : 'yuan'}`}. `}
          {pair === 'jpy'
            ? 'After the Plaza Accord of September 1985 the G5 agreed to push the dollar down, and the yen roughly doubled in value within three years. Japan’s near-zero rates since the 1990s, against higher US rates, made the yen the classic funding currency for carry trades.'
            : pair === 'gbp'
              ? 'On Black Wednesday, 16 September 1992, Britain spent billions of pounds of reserves and raised rates to 12% (and announced 15%) before giving up its place in the European exchange rate mechanism. George Soros’s fund made about $1 billion betting against the pound.'
              : pair === 'cny'
                ? 'China held the yuan near 8.3 per dollar from the mid-1990s to July 2005, then let it rise slowly, re-pegged in the 2008 crisis, and shocked markets with a 2% devaluation in August 2015. It manages the rate with capital controls, giving up free capital flows to keep both a steady currency and its own monetary policy.'
                : 'The dollar rises in global panics, even ones that start in the US: investors run to dollar assets. It jumped in late 2008, in March 2020 and again in 2022.'}
        </DemoCallout>
        <OptionGroup
          aria-label="Currency"
          value={pair}
          onValueChange={(v) => {
            setPair(v);
            const f = Math.ceil(startYear(PAIRS[v].s));
            setFrom(Math.max(f, from));
            setTo(Math.max(f + 1, to));
          }}
          options={[
            { value: 'jpy', label: 'Yen' },
            { value: 'gbp', label: 'Pound' },
            { value: 'cny', label: 'Yuan' },
            { value: 'broad', label: 'Broad dollar' },
          ]}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="From" value={a} displayValue={formatDate(a, 12)} min={first} max={Math.floor(last) - 1} step={1 / 12} onValueChange={setFrom} tone="amber" />
          <LabeledSlider label="To" value={b} displayValue={formatDate(b, 12)} min={first + 1} max={last} step={1 / 12} onValueChange={setTo} tone="amber" />
        </div>
        <DemoNote>
          Monthly averages. Source: Federal Reserve Board, H.10 (EXJPUS, EXUSUK, EXCHUS, DTWEXBGS), via FRED. Click the chart to move
          the nearer edge of the window.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
