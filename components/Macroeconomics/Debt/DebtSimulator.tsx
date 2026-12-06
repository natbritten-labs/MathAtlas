'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { ECON } from '@/components/shared/economicsPalette';
import { DEBT_HELD_BY_PUBLIC_PCT_GDP_A } from '@/lib/macroeconomics/data/fiscal';
import { debtPath, stabilisingPrimary, steadyDebt, yearsTo } from '@/lib/macroeconomics/debt';
import { endYear, valueAt } from '@/lib/macroeconomics/series';
import { fmt, signed } from '../shared/chart';
import { TimeChart } from '../shared/TimeChart';

/**
 * Drive the debt. Starting from today's US debt ratio, choose the interest
 * rate on the debt, nominal growth and the primary balance, add random
 * shocks and a risk premium that rises with debt, and project fifty years.
 * Twenty faint runs with different shocks show the spread.
 */

const START_YEAR = Math.round(endYear(DEBT_HELD_BY_PUBLIC_PCT_GDP_A)) - 1;
const START_DEBT = Math.round(valueAt(DEBT_HELD_BY_PUBLIC_PCT_GDP_A, START_YEAR) ?? 100);
const YEARS = 50;
const RUNS = 20;

const PRESETS = [
  { label: 'CBO-like', r: 3.4, g: 3.8, primary: -2.2 },
  { label: 'Low rates (2010s)', r: 2.2, g: 4, primary: -2.5 },
  { label: 'r above g', r: 5, g: 4, primary: -2.5 },
  { label: 'Consolidation', r: 3.4, g: 3.8, primary: 1 },
];

export function DebtSimulator() {
  const [r, setR] = useState(3.4);
  const [g, setG] = useState(3.8);
  const [primary, setPrimary] = useState(-2.2);
  const [volatility, setVolatility] = useState(0);
  const [premium, setPremium] = useState(0);
  const [seed, setSeed] = useState(1);

  const base = { debt0: START_DEBT, r, g, primary, years: YEARS, riskPremium: premium };
  const main = useMemo(() => debtPath({ ...base, volatility: 0 }), [r, g, primary, premium]); // eslint-disable-line react-hooks/exhaustive-deps
  const runs = useMemo(
    () => (volatility > 0 ? Array.from({ length: RUNS }, (_, k) => debtPath({ ...base, volatility, seed: seed * 100 + k })) : []),
    [r, g, primary, premium, volatility, seed] // eslint-disable-line react-hooks/exhaustive-deps
  );
  const final = main.debt.at(-1) ?? START_DEBT;
  const needed = stabilisingPrimary(START_DEBT, r, g);
  const steady = steadyDebt(r, g, primary);
  const to150 = yearsTo(main, 150);
  const above150 = runs.filter((p) => Math.max(...p.debt) >= 150).length;
  const interestEnd = main.interest.at(-1) ?? 0;
  const yMax = Math.min(400, Math.max(160, Math.ceil(Math.max(final, ...runs.map((p) => Math.max(...p.debt))) / 50) * 50));

  const lines = [
    ...runs.map((p) => ({ pts: p.year.map((t, k) => [START_YEAR + t, p.debt[k]] as [number, number]), color: 'rgba(251,113,133,0.18)', label: 'with shocks', width: 1, quiet: true })),
    { pts: main.year.map((t, k) => [START_YEAR + t, main.debt[k]] as [number, number]), color: ECON.inflation, label: 'debt, % of GDP', width: 2.6 },
    { pts: main.year.map((t, k) => [START_YEAR + t, main.interest[k] * 10] as [number, number]), color: ECON.rate, label: 'interest cost × 10 (% of GDP)', width: 1.4, dash: [4, 3] },
  ];

  return (
    <DemoFrame>
      <TimeChart
        lines={lines}
        xRange={[START_YEAR, START_YEAR + YEARS]}
        yRange={[0, yMax]}
        yLabel="Percent of GDP"
        yFormat={(v) => `${fmt(v, 0)}%`}
        recessions={false}
        hLines={[{ y: START_DEBT, color: ECON.muted, label: `today ${START_DEBT}%` }]}
        hoverLabel={(x) => `${Math.round(x)}`}
        height={300}
        ariaLabel={`Projected US debt reaching ${fmt(final, 0)}% of GDP after ${YEARS} years.`}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={main.exploded ? '> 1000%' : `${fmt(final, 0)}%`} label={`debt in ${START_YEAR + YEARS}`} tone="rose" alarming={final > 150} />
          <DemoStat value={`${signed(r - g, 1)} pts`} label="r − g" tone={r > g ? 'rose' : 'emerald'} />
          <DemoStat value={`${signed(needed, 1)}%`} label="primary balance that holds debt steady" tone="amber" />
          <DemoStat value={`${fmt(interestEnd, 1)}%`} label={`interest cost in ${START_YEAR + YEARS}, % of GDP`} tone="violet" />
        </div>
        <DemoCallout>
          {main.exploded
            ? `The debt explodes: interest compounds faster than the economy grows and the primary balance never catches up. ${premium > 0 ? 'The risk premium makes it worse: as debt rises, lenders demand more, which raises the debt further, the doom loop of Greece in 2010–12.' : ''}`
            : r < g && primary < 0
              ? `With r below g, the debt ratio does not grow forever even with a primary deficit of ${fmt(-primary, 1)}%: it converges toward ${fmt(steady, 0)}% of GDP. ${steady > 200 ? 'That is stable but very high, and a rise in rates would change the arithmetic.' : 'This is Olivier Blanchard’s point in his 2019 presidential address: when r < g, debt has lower fiscal costs than it seems.'}`
              : r > g && primary < needed
                ? `With r above g, the debt grows faster than GDP unless the primary balance reaches ${signed(needed, 1)}% of GDP; at ${signed(primary, 1)}% it ${to150 ? `passes 150% in ${START_YEAR + to150}` : 'keeps rising'}. Every year of delay raises the surplus needed.`
                : `With these settings the debt ratio falls to ${fmt(final, 0)}%. ${primary > 0 ? `A primary surplus of ${fmt(primary, 1)}% is large by US standards: the last were in 1998–2001.` : ''}`}{' '}
          {volatility > 0 ? `With random shocks, ${above150} of ${RUNS} runs pass 150% at some point.` : ''}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p.label} onClick={() => (setR(p.r), setG(p.g), setPrimary(p.primary))}>
              {p.label}
            </ActionButton>
          ))}
          <ActionButton onClick={() => setSeed((s) => s + 1)} disabled={volatility === 0}>
            New shocks
          </ActionButton>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <LabeledSlider label="Interest rate on the debt r" value={r} displayValue={`${fmt(r, 1)}%`} min={0} max={10} step={0.1} onValueChange={setR} tone="violet" />
          <LabeledSlider label="Nominal GDP growth g" value={g} displayValue={`${fmt(g, 1)}%`} min={-2} max={10} step={0.1} onValueChange={setG} tone="teal" />
          <LabeledSlider label="Primary balance (surplus +)" value={primary} displayValue={`${signed(primary, 1)}%`} min={-8} max={5} step={0.1} onValueChange={setPrimary} tone="amber" />
          <LabeledSlider label="Shocks to r and g (sd)" value={volatility} displayValue={`${fmt(volatility, 1)} pts`} min={0} max={4} step={0.1} onValueChange={setVolatility} tone="rose" />
          <LabeledSlider label="Risk premium per 10 pts of debt over 100%" value={premium} displayValue={`${fmt(premium, 2)} pts`} min={0} max={1} step={0.05} onValueChange={setPremium} tone="rose" />
        </div>
        <DemoNote>
          debt(t+1) = debt(t) × (1 + r)/(1 + g) − primary balance. Starts from debt held by the public in fiscal {START_YEAR} (OMB
          Table 7.1). The CBO-like preset is a rough simplification inspired by the Congressional Budget Office’s Long-Term
          Budget Outlook (March 2025: 156% of GDP in 2055; the March 2026 update raised this to 175% in 2056); it is not CBO’s
          projection. All paths are illustrations, not forecasts.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
