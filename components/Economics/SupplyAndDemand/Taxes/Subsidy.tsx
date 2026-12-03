'use client';

import React, { useState } from 'react';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { drawPoint, drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { equilibrium, type LinearDemand, type LinearSupply } from '@/lib/economics/supply-and-demand/curves';
import { freeMarket, perUnitTax } from '@/lib/economics/supply-and-demand/policy';
import {
  SMALL_FONT,
  clearChart,
  drawDemandCurve,
  drawLegend,
  drawMarketAxes,
  drawPriceLine,
  drawSupplyCurve,
  fillPolygon,
  marketView,
  money,
  num,
} from '../shared/marketChart';

/**
 * A per-unit subsidy is a negative tax: the wedge now has sellers receiving
 * more than buyers pay, and the government pays the difference on every unit.
 * The spending rectangle splits into the buyers' gain, the sellers' gain and
 * a triangle that nobody gets: units whose cost exceeds their value to the
 * buyer. (If the good benefits other people too, as with a positive
 * externality, the picture changes; here it does not.)
 */

const HEIGHT = 400;
const Q_MAX = 100;
const P_MAX = 3200;
const D: LinearDemand = { a: 3000, b: 20 };
const S: LinearSupply = { c: 500, d: 30 };
const EQ = equilibrium(D, S);

const dollars = (v: number) => `$${Math.round(v).toLocaleString('en-US')}`;
/** thousands of bikes × $ per bike → $ millions */
const millions = (v: number) => `$${num(v / 1000, 1)}m`;

export function Subsidy() {
  const [subsidy, setSubsidy] = useState(500);
  const [recipient, setRecipient] = useState<'buyers' | 'sellers'>('buyers');
  const out = perUnitTax(D, S, -subsidy);
  const free = freeMarket(D, S);
  const { q, buyerPrice: pb, sellerPrice: ps } = out;
  const cost = -out.government;
  const csGain = out.consumerSurplus - free.consumerSurplus;
  const psGain = out.producerSurplus - free.producerSurplus;

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = marketView(width, height, Q_MAX, P_MAX, { left: 58 });
      clearChart(ctx, width, height);
      drawMarketAxes(ctx, view, { xLabel: 'Electric bikes (thousands per year)', yLabel: 'Price per bike ($)', yStep: 500 });
      if (subsidy > 0) {
        fillPolygon(ctx, view, [[0, EQ.p], [EQ.q, EQ.p], [q, pb], [0, pb]], ECON.consumerSurplus);
        fillPolygon(ctx, view, [[0, ps], [q, ps], [EQ.q, EQ.p], [0, EQ.p]], ECON.producerSurplus);
        fillPolygon(ctx, view, [[EQ.q, EQ.p], [q, ps], [q, pb]], ECON.deadweightLoss);
        ctx.save();
        ctx.strokeStyle = ECON.revenueLine;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.strokeRect(view.sx(0), view.sy(ps), view.sx(q) - view.sx(0), view.sy(pb) - view.sy(ps));
        ctx.restore();
        if (recipient === 'buyers') drawDemandCurve(ctx, view, { a: D.a + subsidy, b: D.b }, { dash: [6, 5], width: 2, label: 'D + subsidy' });
        else drawSupplyCurve(ctx, view, { c: S.c - subsidy, d: S.d }, { dash: [6, 5], width: 2, label: 'S − subsidy' });
      }
      drawDemandCurve(ctx, view, D);
      drawSupplyCurve(ctx, view, S);
      drawPoint(ctx, view, EQ.q, EQ.p, { color: ECON.equilibrium, r: 4, hollow: true });
      if (subsidy > 0) {
        drawPriceLine(ctx, view, ps, { color: ECON.supply, width: 1, to: q, label: '' });
        drawPriceLine(ctx, view, pb, { color: ECON.demand, width: 1, to: q, label: '' });
        drawScreenText(ctx, `sellers get ${dollars(ps)}`, view.sx(q) + 8, view.sy(ps), { color: ECON.supply, baseline: 'middle', font: SMALL_FONT });
        drawScreenText(ctx, `buyers pay ${dollars(pb)}`, view.sx(q) + 8, view.sy(pb), { color: ECON.demand, baseline: 'middle', font: SMALL_FONT });
      }
      drawLegend(ctx, view, [
        { color: ECON.consumerSurplus, label: 'buyers’ gain' },
        { color: ECON.producerSurplus, label: 'sellers’ gain' },
        { color: ECON.deadweightLoss, label: 'deadweight loss' },
        { color: ECON.revenueLine, label: 'government spending (box)' },
      ]);
    },
    [subsidy, recipient, q, pb, ps]
  );

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`Electric bike market with a ${dollars(subsidy)} subsidy: buyers pay ${dollars(pb)}, sellers get ${dollars(ps)}, ${num(q, 1)} thousand bikes a year.`}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={dollars(pb)} label={`buyers pay (was ${dollars(EQ.p)})`} tone="cyan" />
          <DemoStat value={dollars(ps)} label="sellers receive" tone="orange" />
          <DemoStat value={`${num(q, 1)}k`} label={`bikes a year (was ${num(EQ.q, 0)}k)`} />
          <DemoStat value={millions(cost)} label="government spends per year" tone="violet" />
          <DemoStat value={millions(out.deadweightLoss)} label="deadweight loss" alarming={out.deadweightLoss > 1} />
        </div>
        <DemoCallout>
          {subsidy === 0 ? (
            'No subsidy yet. Slide it up and watch the government’s box appear.'
          ) : (
            <>
              The government spends {millions(cost)} a year. Buyers gain {millions(csGain)} and sellers {millions(psGain)}, together{' '}
              {millions(csGain + psGain)}: every dollar spent delivers about {money((csGain + psGain) / cost)} of benefit. The missing{' '}
              {millions(out.deadweightLoss)} is the cost of the extra {num(q - EQ.q, 1)} thousand bikes whose production costs more than
              their buyers value them, counted before any wider benefits such as cleaner air.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-[2fr_1fr] sm:items-end">
          <LabeledSlider label="Subsidy per bike" value={subsidy} displayValue={dollars(subsidy)} min={0} max={1000} step={25} onValueChange={setSubsidy} tone="violet" />
          <OptionGroup
            aria-label="Who receives the subsidy"
            value={recipient}
            onValueChange={setRecipient}
            options={[
              { value: 'buyers', label: 'Rebate to buyers' },
              { value: 'sellers', label: 'Paid to makers' },
            ]}
          />
        </div>
        <DemoNote>
          Illustrative market of 50 thousand bikes a year at $2,000. Paying buyers or makers only changes which curve is drawn shifted;
          the split of the gains depends on the elasticities, exactly as for a tax.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
