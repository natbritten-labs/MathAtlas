'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { ECON } from '@/components/shared/economicsPalette';
import { CPI_NSA_M } from '@/lib/macroeconomics/data/prices';
import { debtDeflation } from '@/lib/macroeconomics/crises';
import { annualAverage, valueAt } from '@/lib/macroeconomics/series';
import { fmt, intLabel, signed } from '../shared/chart';
import { TimeChart } from '../shared/TimeChart';

/**
 * Irving Fisher's debt deflation. A household or firm owes a fixed number
 * of dollars. If prices and incomes fall, the debt does not: its real
 * burden rises even while it is being repaid. "The more the debtors pay,
 * the more they owe."
 */

const CPI_A = annualAverage(CPI_NSA_M);
const FALL_1929_33 = (1 - (valueAt(CPI_A, 1933) ?? NaN) / (valueAt(CPI_A, 1929) ?? NaN)) * 100;
const YEARS = 6;

export function DebtDeflation() {
  const [inflation, setInflation] = useState(-6.5);
  const [nominal, setNominal] = useState(5);
  const [realGrowth, setRealGrowth] = useState(-6);
  const [repayment, setRepayment] = useState(5);
  const s = { inflation, nominal, realGrowth, repayment, debtToIncome0: 100, years: YEARS };
  const path = useMemo(() => debtDeflation(s), [inflation, nominal, realGrowth, repayment]); // eslint-disable-line react-hooks/exhaustive-deps
  const end = YEARS;
  const real = path.realDebt[end];
  const burden = path.debtToIncome[end];
  const nominalDebt = (path.realDebt[end] * path.prices[end]) / 100;
  const lines = [
    { pts: path.year.map((t, k) => [t, path.debtToIncome[k]] as [number, number]), color: ECON.inflation, label: 'debt ÷ income (%)', width: 2.6 },
    { pts: path.year.map((t, k) => [t, path.realDebt[k]] as [number, number]), color: ECON.counterfactual, label: 'real value of the debt', width: 2 },
    { pts: path.year.map((t, k) => [t, (path.realDebt[k] * path.prices[k]) / 100] as [number, number]), color: ECON.actual, label: 'dollars owed', width: 1.6, dash: [5, 4] },
    { pts: path.year.map((t, k) => [t, path.prices[k]] as [number, number]), color: ECON.money, label: 'price level', width: 1.4 },
  ];

  return (
    <DemoFrame>
      <TimeChart
        lines={lines}
        xRange={[0, YEARS]}
        yRange={[0, Math.max(160, Math.ceil(Math.max(...path.debtToIncome, ...path.realDebt) / 20) * 20)]}
        xLabel="Years"
        yLabel="Index, start = 100"
        xFormat={intLabel}
        recessions={false}
        hLines={[{ y: 100, color: 'rgba(226,232,240,0.3)' }]}
        hoverLabel={(x) => `year ${fmt(x, 1)}`}
        height={290}
        ariaLabel={`After ${YEARS} years of ${fmt(inflation, 1)}% inflation, the debt burden is ${fmt(burden, 0)}% of income.`}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(nominalDebt, 0)}`} label="dollars still owed (start 100)" />
          <DemoStat value={`${fmt(real, 0)}`} label="real value of the debt" tone="amber" alarming={real > 100} />
          <DemoStat value={`${fmt(burden, 0)}%`} label="debt as % of income" tone="rose" alarming={burden > 100} />
          <DemoStat value={`${signed(path.realRate[0], 1)}%`} label="real interest rate" tone="violet" />
        </div>
        <DemoCallout>
          {inflation < 0
            ? `${nominalDebt < 99.5 ? `The debtor paid back ${fmt(100 - nominalDebt, 0)} of every 100 dollars owed, yet` : nominalDebt <= 100.5 ? 'The debtor kept up every payment, so the dollars owed never grew, yet' : `Payments did not cover the interest, so the dollars owed grew to ${fmt(nominalDebt, 0)}, and`} the debt now takes ${fmt(burden, 0)}% of income instead of 100%${real > 100 ? `, and its real value has risen ${fmt(real - 100, 0)}%` : ''}. With prices falling ${fmt(-inflation, 1)}% a year, a ${fmt(nominal, 0)}% loan carries a real rate of ${fmt(path.realRate[0], 1)}%. Fisher (Econometrica, 1933): “the more the debtors pay, the more they owe.” Distressed sales push prices down further, and the spiral feeds itself.`
            : inflation > 2
              ? `Inflation of ${fmt(inflation, 1)}% erodes the debt: its real value falls to ${fmt(real, 0)} and the burden to ${fmt(burden, 0)}% of income. This is the reverse of debt deflation, and why borrowers gained from the inflation of the 1970s while lenders lost.`
              : `With prices roughly stable, the burden changes only through repayment, interest and income growth: ${fmt(burden, 0)}% of income after ${YEARS} years.`}{' '}
          From 1929 to 1933 US consumer prices fell {fmt(FALL_1929_33, 0)}%.
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => (setInflation(-6.5), setNominal(5), setRealGrowth(-6), setRepayment(5))}>1929–33</ActionButton>
          <ActionButton onClick={() => (setInflation(2), setNominal(5), setRealGrowth(2), setRepayment(10))}>Normal times</ActionButton>
          <ActionButton onClick={() => (setInflation(8), setNominal(7), setRealGrowth(2), setRepayment(10))}>1970s</ActionButton>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Inflation (negative = deflation)" value={inflation} displayValue={`${signed(inflation, 1)}% a year`} min={-15} max={15} step={0.5} onValueChange={setInflation} tone="emerald" />
          <LabeledSlider label="Interest rate on the debt" value={nominal} displayValue={`${fmt(nominal, 1)}%`} min={0} max={15} step={0.5} onValueChange={setNominal} tone="violet" />
          <LabeledSlider label="Real income growth" value={realGrowth} displayValue={`${signed(realGrowth, 1)}% a year`} min={-15} max={8} step={0.5} onValueChange={setRealGrowth} tone="teal" />
          <LabeledSlider label="Repayment a year (dollars of the original 100)" value={repayment} displayValue={fmt(repayment, 0)} min={0} max={30} step={1} onValueChange={setRepayment} />
        </div>
        <DemoNote>
          A borrower owing 100 dollars, equal to a year’s income, at a fixed nominal rate. Income grows with prices and real growth.
          The 1929–33 preset uses roughly the average annual price fall and real decline of those years. CPI: BLS (CPIAUCNS) via FRED.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
