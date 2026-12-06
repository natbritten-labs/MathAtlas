'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { drawPoint, drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/shared/economicsPalette';
import { lendingOutcome, type LendingSettings } from '@/lib/macroeconomics/banking';
import { SMALL_FONT, chartView, clearChart, drawAxes, drawHLine, drawPath, drawVLine, fmt } from '../shared/chart';

/**
 * What limits how much a bank lends? Borrowers' demand for loans falls as
 * the lending rate (policy rate plus spread) rises. The bank also needs
 * enough capital, and in the textbook world enough reserves. Modern central
 * banks supply reserves on demand at their policy rate, so the reserve wall
 * disappears and lending is set by demand, capital and the price of money.
 */

const BASE: LendingSettings = {
  policyRate: 4,
  spread: 2.5,
  demandAtZero: 1200,
  demandSlope: 80,
  equity: 70,
  capitalRequirement: 0.08,
  reserves: 40,
  reserveRequirement: 0.1,
  reservesOnDemand: true,
};

export function WhatLimitsLending() {
  const [s, setS] = useState<LendingSettings>(BASE);
  const set = (k: keyof LendingSettings) => (v: number | boolean) => setS((x) => ({ ...x, [k]: v }));
  const o = lendingOutcome(s);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = chartView(width, height, { xMin: 0, xMax: 1400, yMin: 0, yMax: 16 });
      clearChart(ctx, width, height);
      drawAxes(ctx, view, { xLabel: 'Loans ($bn)', yLabel: 'Lending rate (%)', yFormat: (v) => `${fmt(v, 0)}%` });
      // demand: L = A − b r  ⇒  r = (A − L)/b
      drawPath(ctx, view, [[0, s.demandAtZero / s.demandSlope], [s.demandAtZero, 0]], { color: ECON.demand, width: 2.5 });
      drawScreenText(ctx, 'loan demand', view.sx(Math.min(1300, s.demandAtZero * 0.8)), view.sy(s.demandAtZero * 0.2 / s.demandSlope) - 6, { color: ECON.demand, align: 'center', baseline: 'bottom', font: SMALL_FONT });
      drawHLine(ctx, view, o.rate, ECON.rate, `lending rate ${fmt(o.rate, 1)}% = policy ${fmt(s.policyRate, 1)}% + spread`);
      if (Number.isFinite(o.capitalCap)) drawVLine(ctx, view, Math.min(1400, o.capitalCap), ECON.supply, `capital limit ${fmt(o.capitalCap, 0)}`, []);
      if (Number.isFinite(o.reserveCap)) drawVLine(ctx, view, Math.min(1400, o.reserveCap), ECON.inflation, `reserve limit ${fmt(o.reserveCap, 0)}`, [6, 3]);
      drawPoint(ctx, view, o.loans, o.rate, { color: ECON.equilibrium, r: 6 });
    },
    [s, o.loans, o.rate]
  );

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: 300 }} role="img" aria-label={`The bank lends ${fmt(o.loans, 0)} billion, limited by ${o.binding}.`} />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`$${fmt(o.loans, 0)}bn`} label="loans (and new deposits)" tone="emerald" />
          <DemoStat value={`$${fmt(o.demand, 0)}bn`} label="what borrowers want at this rate" tone="cyan" />
          <DemoStat value={Number.isFinite(o.capitalCap) ? `$${fmt(o.capitalCap, 0)}bn` : '∞'} label="capital allows" tone="orange" />
          <DemoStat value={o.binding} label="the binding limit" tone="amber" />
        </div>
        <DemoCallout>
          {o.binding === 'demand'
            ? `Lending is set by borrowers: at ${fmt(o.rate, 1)}% they want $${fmt(o.demand, 0)}bn, and the bank has the capital to lend it. To change lending, the central bank changes the price, its policy rate, not the quantity of reserves.`
            : o.binding === 'capital'
              ? `Capital binds: with $${fmt(s.equity, 0)}bn of equity and an ${fmt(s.capitalRequirement * 100, 0)}% requirement the bank can lend only $${fmt(o.capitalCap, 0)}bn, though borrowers want $${fmt(o.demand, 0)}bn. This is why bank capital mattered so much in 2008.`
              : `With reserves rationed and a reserve requirement, the textbook constraint binds: $${fmt(s.reserves, 0)}bn of reserves supports only $${fmt(o.reserveCap, 0)}bn of deposits. Turn reserves on demand back on to see how central banks actually work.`}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Policy rate" value={s.policyRate} displayValue={`${fmt(s.policyRate, 2)}%`} min={0} max={12} step={0.25} onValueChange={set('policyRate')} tone="violet" />
          <LabeledSlider label="Loan demand at a zero rate" value={s.demandAtZero} displayValue={`$${fmt(s.demandAtZero, 0)}bn`} min={200} max={1400} step={20} onValueChange={set('demandAtZero')} tone="cyan" />
          <LabeledSlider label="Bank equity" value={s.equity} displayValue={`$${fmt(s.equity, 0)}bn`} min={10} max={120} step={1} onValueChange={set('equity')} tone="orange" />
          <LabeledSlider label="Capital requirement" value={s.capitalRequirement} displayValue={`${fmt(s.capitalRequirement * 100, 1)}%`} min={0.02} max={0.2} step={0.005} onValueChange={set('capitalRequirement')} tone="orange" />
          <LabeledSlider label="Reserves held" value={s.reserves} displayValue={`$${fmt(s.reserves, 0)}bn`} min={5} max={200} step={1} onValueChange={set('reserves')} tone="rose" />
          <LabeledSlider label="Reserve requirement" value={s.reserveRequirement} displayValue={`${fmt(s.reserveRequirement * 100, 0)}%`} min={0} max={0.2} step={0.01} onValueChange={set('reserveRequirement')} tone="rose" />
        </div>
        <ToggleButton pressed={s.reservesOnDemand} onPressedChange={set('reservesOnDemand')}>
          Central bank supplies reserves on demand
        </ToggleButton>
        <DemoNote>
          A stylised bank. Loans create equal deposits; the lending rate is the policy rate plus a spread for risk and costs.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
