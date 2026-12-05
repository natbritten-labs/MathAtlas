'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { drawPoint, drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/shared/economicsPalette';
import { crowdingOut, type LoanableFunds } from '@/lib/macroeconomics/fiscal';
import { SMALL_FONT, chartView, clearChart, drawAxes, drawHLine, drawPath, fmt } from '../shared/chart';

/**
 * The market for loanable funds. Saving (plus foreign inflows, in an open
 * economy) supplies funds; private investment plus government borrowing
 * demands them. More borrowing raises the real interest rate and crowds out
 * private investment, unless foreign capital fills the gap, in which case
 * the cost shows up as a trade deficit instead.
 */

const BASE: LoanableFunds = { saving0: 14, savingSlope: 1, investment0: 22, investmentSlope: 2, borrowing: 2, foreignSlope: 0, worldRate: 2 };

export function CrowdingOut() {
  const [borrowing, setBorrowing] = useState(6);
  const [economy, setEconomy] = useState<'closed' | 'open' | 'small'>('closed');
  const [savingSlope, setSavingSlope] = useState(1);
  const foreignSlope = economy === 'closed' ? 0 : economy === 'open' ? 2 : 40;
  const m: LoanableFunds = { ...BASE, savingSlope, foreignSlope };
  const c = crowdingOut(m, BASE.borrowing, borrowing);
  const extra = borrowing - BASE.borrowing;
  const savedShare = extra ? c.extraSaving / extra : 0;
  const foreignShare = extra ? c.foreignInflow / extra : 0;

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = chartView(width, height, { xMin: 0, xMax: 30, yMin: -2, yMax: 8 });
      clearChart(ctx, width, height);
      drawAxes(ctx, view, { xLabel: 'Funds ($bn a year, scaled)', yLabel: 'Real interest rate (%)', yFormat: (v) => `${fmt(v, 0)}%`, zeroLine: true });
      const supply = (r: number) => m.saving0 + m.savingSlope * r + m.foreignSlope * (r - m.worldRate);
      const demand = (r: number, B: number) => m.investment0 - m.investmentSlope * r + B;
      const rs = [-2, 8];
      const curve = (f: (r: number) => number) => rs.map((r) => [f(r), r] as [number, number]);
      drawPath(ctx, view, curve((r) => m.saving0 + m.savingSlope * r), { color: 'rgba(52,211,153,0.4)', width: 1.5, dash: [4, 3] });
      drawPath(ctx, view, curve(supply), { color: ECON.money, width: 2.5 });
      drawPath(ctx, view, curve((r) => demand(r, BASE.borrowing)), { color: 'rgba(56,189,248,0.35)', width: 1.5 });
      drawPath(ctx, view, curve((r) => demand(r, borrowing)), { color: ECON.demand, width: 2.5 });
      drawPath(ctx, view, curve((r) => Math.max(0, m.investment0 - m.investmentSlope * r)), { color: ECON.output, width: 1.5, dash: [5, 4] });
      if (economy !== 'closed') drawHLine(ctx, view, m.worldRate, ECON.muted, 'world rate');
      drawPoint(ctx, view, supply(c.before.rate), c.before.rate, { color: ECON.muted, r: 5 });
      drawPoint(ctx, view, supply(c.after.rate), c.after.rate, { color: ECON.equilibrium, r: 6 });
      drawScreenText(ctx, 'saving + inflows', view.sx(supply(7)) + 6, view.sy(7), { color: ECON.money, font: SMALL_FONT });
      drawScreenText(ctx, 'investment + borrowing', view.sx(demand(6.5, borrowing)) + 6, view.sy(6.5), { color: ECON.demand, font: SMALL_FONT });
      drawScreenText(ctx, 'private investment', view.sx(Math.max(0, m.investment0 - m.investmentSlope * -1.2)) - 6, view.sy(-1.2), { color: ECON.output, align: 'right', font: SMALL_FONT });
    },
    [borrowing, economy, savingSlope, c.after.rate]
  );

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: 300 }} role="img" aria-label={`Loanable funds: borrowing of ${borrowing} raises the real rate to ${fmt(c.after.rate, 2)}%.`} />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${c.rateRise >= 0 ? '+' : ''}${fmt(c.rateRise, 2)} pts`} label="rise in the real rate" tone="violet" />
          <DemoStat value={`${fmt(c.crowdedShare * 100, 0)}%`} label="paid for by lost investment" tone="teal" alarming={c.crowdedShare > 0.6} />
          <DemoStat value={`${fmt(savedShare * 100, 0)}%`} label="by extra domestic saving" tone="emerald" />
          <DemoStat value={`${fmt(foreignShare * 100, 0)}%`} label="by foreign inflows (trade deficit)" tone="cyan" />
        </div>
        <DemoCallout>
          {extra <= 0
            ? 'Borrowing is at or below the starting level. Raise it to see who lends the government the extra.'
            : economy === 'closed'
              ? `In a closed economy the extra $${fmt(extra, 0)} of borrowing must come from somewhere at home: the real rate rises ${fmt(c.rateRise, 2)} points, private investment falls by ${fmt(c.crowdedShare * 100, 0)}% of the new borrowing, and saving rises to cover the rest. Less investment today means less capital tomorrow.`
              : economy === 'small'
                ? `A small open economy borrows at the world rate, so the rate hardly moves and investment is spared. Instead ${fmt(foreignShare * 100, 0)}% of the borrowing comes from abroad, matched by a trade deficit: the “twin deficits” of the 1980s US.`
                : `Partly open: the rate rises ${fmt(c.rateRise, 2)} points, and the borrowing is split between lost investment, extra saving and foreign inflows. Foreigners now own the claims, so future income flows abroad.`}{' '}
          {extra > 0 ? 'In a slump, when saving piles up unused and the central bank holds rates at zero, crowding out is much weaker than this full-employment picture suggests.' : ''}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Government borrowing" value={borrowing} displayValue={fmt(borrowing, 1)} min={0} max={14} step={0.5} onValueChange={setBorrowing} tone="cyan" />
          <LabeledSlider label="How much saving responds to rates" value={savingSlope} displayValue={fmt(savingSlope, 2)} min={0} max={4} step={0.1} onValueChange={setSavingSlope} tone="emerald" />
        </div>
        <OptionGroup
          aria-label="Economy"
          value={economy}
          onValueChange={setEconomy}
          options={[
            { value: 'closed', label: 'Closed economy' },
            { value: 'open', label: 'Partly open' },
            { value: 'small', label: 'Small open economy' },
          ]}
        />
        <DemoNote>
          Stylised, at full employment. Faint lines show the starting borrowing of {BASE.borrowing} and domestic saving alone; the
          dashed teal line is private investment.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
