'use client';

import { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { ECON } from '@/components/shared/economicsPalette';
import { ADAS_BASE, adjustmentPath, type ADAS, type PolicyResponse } from '@/lib/macroeconomics/adas';
import { fmt, intLabel, signed } from '../shared/chart';
import { TimeChart } from '../shared/TimeChart';

/**
 * What happens after a shock, year by year. Expectations catch up a
 * fraction of the way each year, and a supply shock fades. Leave the
 * economy alone, or let the central bank stabilise output or prices.
 */

type Shock = 'demand' | 'supply';
const YEARS = 12;

export function AdjustmentPath() {
  const [shock, setShock] = useState<Shock>('supply');
  const [size, setSize] = useState(4);
  const [learning, setLearning] = useState(0.4);
  const [policy, setPolicy] = useState<PolicyResponse>('none');

  const start: ADAS = shock === 'demand' ? { ...ADAS_BASE, demand: 100 - size } : { ...ADAS_BASE, supplyShock: size };
  const path = useMemo(() => adjustmentPath(start, YEARS, learning, 0.6, policy), [shock, size, learning, policy]); // eslint-disable-line react-hooks/exhaustive-deps

  const lines = [
    { pts: path.map((p, t) => [t, p.Y - 100] as [number, number]), color: ECON.output, label: 'output gap (%)', width: 2.4 },
    { pts: path.map((p, t) => [t, p.P - 100] as [number, number]), color: ECON.inflation, label: 'price level vs start (%)', width: 2.4 },
    { pts: path.map((p, t) => [t, p.demand - 100] as [number, number]), color: ECON.demand, label: 'demand set by policy', dash: [4, 3] },
  ];
  const lostOutput = path.reduce((s, p) => s + Math.min(0, p.Y - 100), 0);
  const peakPrice = Math.max(...path.map((p) => Math.abs(p.P - 100)));
  const recovered = path.findIndex((p, t) => t > 0 && Math.abs(p.Y - 100) < 0.25);
  const finalP = path[YEARS - 1].P - 100;

  return (
    <DemoFrame>
      <TimeChart
        lines={lines}
        xRange={[0, YEARS - 1]}
        yRange={[-10, 10]}
        xLabel="Years after the shock"
        yLabel="Percent"
        xFormat={intLabel}
        recessions={false}
        hoverLabel={(x) => `year ${Math.round(x)}`}
        height={290}
        ariaLabel={`Output and prices for ${YEARS} years after a ${shock} shock.`}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(-lostOutput, 1)}`} label="output lost (gap-years, %)" tone="teal" alarming={-lostOutput > 10} />
          <DemoStat value={`${fmt(peakPrice, 1)}%`} label="largest price-level move" tone="rose" />
          <DemoStat value={recovered < 0 ? `> ${YEARS - 1} yrs` : `${recovered} yrs`} label="until output is back" />
          <DemoStat value={`${signed(finalP, 1)}%`} label={`price level after ${YEARS - 1} years`} tone="amber" />
        </div>
        <DemoCallout>
          {shock === 'demand'
            ? policy === 'none'
              ? `Left alone, the slump cures itself only as prices and expectations fall, and with learning at ${fmt(learning, 2)} that takes ${recovered < 0 ? 'more than a decade' : `${recovered} years`}, losing ${fmt(-lostOutput, 0)} gap-years of output. Keynes’s reply: “In the long run we are all dead.”`
              : `Against a demand shock there is no dilemma: restoring demand holds output at potential and keeps prices steady too. Output and price targets agree, which economists call the divine coincidence (Olivier Blanchard and Jordi Galí, 2007).`
            : policy === 'none'
              ? `The cost shock lifts prices and cuts output together, then fades. With no response the price level ends ${signed(finalP, 1)}% higher and output dips for ${recovered < 0 ? 'the whole period' : `${recovered} years`}.`
              : policy === 'stabiliseOutput'
                ? `Holding output at potential means accommodating the shock: demand rises to match, and the price level climbs ${fmt(finalP, 1)}% and stays there, with expectations ratcheting up. The 1970s Fed was accused of doing this.`
                : `Holding prices steady means squeezing demand hard while the shock lasts, losing ${fmt(-lostOutput, 1)} gap-years of output. No policy delivers both: supply shocks force a choice.`}
        </DemoCallout>
        <div className="flex flex-wrap items-end gap-3">
          <OptionGroup
            aria-label="Shock"
            value={shock}
            onValueChange={setShock}
            options={[
              { value: 'supply', label: 'Cost shock' },
              { value: 'demand', label: 'Demand slump' },
            ]}
          />
          <OptionGroup
            aria-label="Policy response"
            value={policy}
            onValueChange={setPolicy}
            options={[
              { value: 'none', label: 'No response' },
              { value: 'stabiliseOutput', label: 'Stabilise output' },
              { value: 'stabilisePrices', label: 'Stabilise prices' },
            ]}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Size of the shock" value={size} displayValue={fmt(size, 1)} min={0} max={8} step={0.5} onValueChange={setSize} tone={shock === 'demand' ? 'cyan' : 'orange'} />
          <LabeledSlider label="How fast expectations learn" value={learning} displayValue={fmt(learning, 2)} min={0.05} max={1} step={0.05} onValueChange={setLearning} tone="amber" />
        </div>
        <DemoNote>
          Each year expectations close the chosen fraction of the gap to last year’s price level; a cost shock fades by 40% a
          year. The demand slump lowers demand permanently, so prices must fall for output to recover without policy.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
