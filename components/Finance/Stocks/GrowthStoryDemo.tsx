'use client';

import { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { twoStageValue } from '@/lib/finance/stocks';
import { Plot } from '../shared/Plot';
import { ControlGrid, RateSlider, StatRow } from '../shared/controls';
import { money, moneyTick, pct, plural } from '../shared/format';
import { FIN } from '../shared/palette';

const MAX_YEARS = 25;
const D = 1;

/** A company that grows fast for a while: how the price depends on how long the boom lasts. */
export function GrowthStoryDemo() {
  const [fast, setFast] = useState(0.2);
  const [years, setYears] = useState(10);
  const [slow, setSlow] = useState(0.03);
  const [r, setR] = useState(0.08);
  const gap = Math.max(slow, 0);
  const now = twoStageValue(D, r, fast, years, gap);
  const all = Array.from({ length: MAX_YEARS + 1 }, (_, n) => ({ n, ...twoStageValue(D, r, fast, n, gap) }));
  const sooner = Math.min(3, years);
  const early = all[years - sooner];
  const top = all[Math.min(MAX_YEARS, years + 6)].total;
  const steady = all[0].total;
  const cut = early.total / now.total - 1;

  return (
    <DemoFrame>
      <Plot
        label={`Value of a share whose ${money(D)} dividend grows ${pct(fast, 0)} a year for ${years} years: ${money(now.total, 2)}, of which ${pct(now.late / now.total, 0)} comes from after the fast growth.`}
        x={[-0.5, MAX_YEARS + 0.5]}
        y={[0, Math.max(top, now.total * 1.15)]}
        height={300}
        xLabel="Years the fast growth lasts"
        yLabel="Value of a share paying $1 next year"
        fy={moneyTick}
        readout={false}
        onPick={(v) => setYears(Math.max(0, Math.min(MAX_YEARS, Math.round(v))))}
        bars={all.flatMap((a) => [
          { x0: a.n - 0.4, x1: a.n + 0.4, y0: 0, y1: a.early, color: a.n === years ? FIN.cash : 'rgba(52, 211, 153, 0.35)' },
          { x0: a.n - 0.4, x1: a.n + 0.4, y0: a.early, y1: a.total, color: a.n === years ? FIN.stock : 'rgba(192, 132, 252, 0.35)' },
        ])}
        lines={[
          { pts: [], color: FIN.cash, label: 'dividends while growth is fast' },
          { pts: [], color: FIN.stock, label: 'everything after' },
        ]}
      />
      <DemoControls>
        <StatRow>
          <DemoStat value={money(now.total, 2)} label={`value if the boom lasts ${plural(years, 'year')}`} />
          <DemoStat value={pct(now.late / now.total, 0)} label="of it comes after the boom" />
          <DemoStat value={money(steady, 2)} label="value with no boom at all" tone="amber" />
          <DemoStat value={years === 0 ? '–' : Math.abs(cut) < 0.0005 ? 'no change' : `${cut < 0 ? '−' : '+'}${pct(Math.abs(cut), 1)}`} label={years > 0 ? `if it ends ${plural(sooner, 'year')} sooner` : 'no boom to cut short'} tone="rose" />
        </StatRow>
        <DemoCallout>
          {years === 0 ? (
            <>With no boom the plain formula applies: {money(D)} / ({pct(r, 2)} − {pct(gap, 2)}) = {money(steady, 2)}.</>
          ) : fast <= slow ? (
            <>The first stage grows no faster than the second, so there is no boom here. Raise the fast growth.</>
          ) : early.total < now.total * 0.85 ? (
            <>
              Suppose buyers expect {plural(years, 'year')} of fast growth and then learn it will be {years - sooner}. Nothing has gone wrong with the company today, yet a fair price drops {pct(1 - early.total / now.total, 0)}. Prices of fast
              growers swing on news about the distant future.
            </>
          ) : (
            <>
              {pct(now.late / now.total, 0)} of the value sits in the purple part, the years after the boom. Make growth faster or the boom longer and watch how quickly the bars climb.
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => { setFast(0.2); setYears(10); setSlow(0.03); setR(0.08); }}>Fast grower</ActionButton>
          <ActionButton onClick={() => { setFast(0.35); setYears(8); setSlow(0.03); setR(0.1); }}>Star of the moment</ActionButton>
          <ActionButton onClick={() => { setFast(0.04); setYears(10); setSlow(0.02); setR(0.07); }}>Steady utility</ActionButton>
        </div>
        <ControlGrid columns={2}>
          <RateSlider label="Fast growth a year" value={fast} onValue={setFast} max={0.4} step={0.01} digits={0} />
          <LabeledSlider label="Years it lasts" value={years} min={0} max={MAX_YEARS} onValueChange={setYears} />
          <RateSlider label="Growth for ever after" value={slow} onValue={setSlow} max={0.05} tone="amber" />
          <RateSlider label="Required return a year" value={r} onValue={setR} min={0.06} max={0.15} tone="violet" />
        </ControlGrid>
        <DemoNote>Next year’s dividend is $1. Invented companies, to show how the sum behaves.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
