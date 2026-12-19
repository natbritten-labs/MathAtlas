'use client';

import { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { nominalRate, realRate } from '@/lib/finance/inflation';
import { Plot, sample } from '../shared/Plot';
import { ControlGrid, RateSlider, StatRow } from '../shared/controls';
import { pct, pctTick } from '../shared/format';
import { FIN } from '../shared/palette';

/** The exact Fisher relation against the subtraction people use, as inflation changes. */
export function FisherDemo() {
  const [nominal, setNominal] = useState(0.05);
  const [inflation, setInflation] = useState(0.03);
  const real = realRate(nominal, inflation);
  const quick = nominal - inflation;
  const hi = Math.max(0.15, Math.min(1, Math.ceil(inflation * 1.25 * 20) / 20));
  const top = Math.max(nominal * 1.15, 0.05);
  const bottom = Math.min(nominal - hi, realRate(nominal, hi)) * 1.05;

  return (
    <DemoFrame>
      <Plot
        label={`At ${pct(nominal, 2)} interest and ${pct(inflation, 2)} inflation the real rate is ${pct(real, 2)}; subtraction gives ${pct(quick, 2)}.`}
        x={[0, hi]}
        y={[Math.min(bottom, -0.01), top]}
        xLabel="Inflation a year"
        yLabel="Real rate a year"
        fx={pctTick}
        fy={pctTick}
        readX={(v) => pct(v, 1)}
        readY={(v) => pct(v, 2)}
        onPick={(v) => setInflation(Math.round(v * 400) / 400)}
        lines={[
          { pts: sample((i) => realRate(nominal, i), 0, hi), color: FIN.cash, label: 'exact', width: 2.8 },
          { pts: [[0, nominal], [hi, nominal - hi]], color: FIN.model, label: 'interest minus inflation', dash: true },
        ]}
        vRules={[{ at: inflation, color: FIN.inflation }]}
        points={[{ x: inflation, y: real, color: FIN.cash, label: pct(real, 2) }]}
      />
      <DemoControls>
        <StatRow>
          <DemoStat value={pct(real, 2)} label="real rate, exactly" tone={real >= 0 ? 'emerald' : 'rose'} />
          <DemoStat value={pct(quick, 2)} label="by subtraction" tone="amber" />
          <DemoStat value={`${((real - quick) * 100).toFixed(2).replace('-', '−')} points`} label="difference" />
          <DemoStat value={pct(nominalRate(0.02, inflation), 2)} label="interest needed to earn 2% real" />
        </StatRow>
        <DemoCallout>
          {nominal === 0 && inflation === 0 ? (
            <>No interest and no inflation: the same dollars buy the same things.</>
          ) : Math.abs(real) < 0.00005 ? (
            <>Interest and inflation cancel. You have more dollars and they buy exactly what you started with.</>
          ) : real < 0 ? (
            <>
              {nominal > 0 ? `$100 becomes $${(100 * (1 + nominal)).toFixed(2)}` : '$100 stays $100'}, but what cost $100 now costs ${(100 * (1 + inflation)).toFixed(2)}. You can buy {pct(-real, 1)} less than before, though the account
              {nominal > 0 ? ' shows a gain' : ' shows no loss'}.
            </>
          ) : (
            <>
              $100 becomes ${(100 * (1 + nominal)).toFixed(2)}, and what cost $100 now costs ${(100 * (1 + inflation)).toFixed(2)}, so you can buy {pct(real, 2)} more.{' '}
              {Math.abs(real - quick) < 0.0015 ? 'At low rates, subtracting is close enough.' : 'At rates this high, subtracting is noticeably off.'}
            </>
          )}
        </DemoCallout>
        <ControlGrid columns={2}>
          <RateSlider label="Interest rate a year" value={nominal} onValue={setNominal} max={1} step={0.0025} tone="violet" />
          <RateSlider label="Inflation a year" value={inflation} onValue={setInflation} max={1} step={0.0025} tone="rose" />
        </ControlGrid>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => { setNominal(0.05); setInflation(0.03); }}>5% interest, 3% inflation</ActionButton>
          <ActionButton onClick={() => { setNominal(0.005); setInflation(0.06); }}>Savings in a price surge</ActionButton>
          <ActionButton onClick={() => { setNominal(0.6); setInflation(0.5); }}>High inflation</ActionButton>
        </div>
      </DemoControls>
    </DemoFrame>
  );
}
