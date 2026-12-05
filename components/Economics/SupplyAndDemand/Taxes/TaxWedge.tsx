'use client';

import React, { useRef, useState } from 'react';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { clamp, drawPoint, drawScreenText, drawSegment, useCanvas, type PlotView } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { equilibrium, type LinearDemand, type LinearSupply } from '@/lib/economics/supply-and-demand/curves';
import { perUnitTax, revenueMaximizingTax } from '@/lib/economics/supply-and-demand/policy';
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
  useCanvasDrag,
} from '../shared/marketChart';

/**
 * A per-gallon tax on gasoline drives a wedge between what drivers pay and
 * what stations keep. Collect it from sellers and supply shifts up by the
 * tax; collect it from buyers and demand shifts down. Either way the wedge
 * lands in the same place. Beside the market, revenue and deadweight loss
 * are traced against the tax rate: revenue rises and then falls, while the
 * loss grows with the square of the tax.
 */

const HEIGHT = 380;
const Q_MAX = 200;
const P_MAX = 6.5;
const D: LinearDemand = { a: 6, b: 0.03 };
const S: LinearSupply = { c: 1, d: 0.02 };
const EQ = equilibrium(D, S);
const T_MAX = 5;
const T_PEAK = revenueMaximizingTax(D, S);

export function TaxWedge() {
  const [tax, setTax] = useState(1);
  const [collector, setCollector] = useState<'sellers' | 'buyers'>('sellers');
  const viewRef = useRef<PlotView | null>(null);

  const out = perUnitTax(D, S, tax);
  const { q, buyerPrice: pb, sellerPrice: ps } = out;

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = marketView(width, height, Q_MAX, P_MAX);
      viewRef.current = view;
      clearChart(ctx, width, height);
      drawMarketAxes(ctx, view, { xLabel: 'Gasoline (million gallons per day)', yLabel: 'Price per gallon ($)' });
      fillPolygon(ctx, view, [[0, D.a], [q, pb], [0, pb]], ECON.consumerSurplus);
      fillPolygon(ctx, view, [[0, ps], [q, ps], [0, S.c]], ECON.producerSurplus);
      fillPolygon(ctx, view, [[0, ps], [q, ps], [q, pb], [0, pb]], ECON.revenue);
      fillPolygon(ctx, view, [[q, pb], [EQ.q, EQ.p], [q, ps]], ECON.deadweightLoss);
      drawDemandCurve(ctx, view, D);
      drawSupplyCurve(ctx, view, S);
      if (tax > 0) {
        if (collector === 'sellers') drawSupplyCurve(ctx, view, { c: S.c + tax, d: S.d }, { dash: [6, 5], width: 2, label: 'S + tax' });
        else drawDemandCurve(ctx, view, { a: D.a - tax, b: D.b }, { dash: [6, 5], width: 2, label: 'D − tax' });
      }
      drawPriceLine(ctx, view, pb, { color: ECON.demand, width: 1, to: q, label: '' });
      drawPriceLine(ctx, view, ps, { color: ECON.supply, width: 1, to: q, label: '' });
      drawScreenText(ctx, `buyers pay ${money(pb)}`, view.sx(0) + 6, view.sy(pb) - 3, { color: ECON.demand, baseline: 'bottom', font: SMALL_FONT });
      drawScreenText(ctx, `sellers keep ${money(ps)}`, view.sx(0) + 6, view.sy(ps) + 3, { color: ECON.supply, font: SMALL_FONT });
      if (tax > 0) {
        drawSegment(ctx, view, q, ps, q, pb, { color: ECON.revenueLine, width: 3 });
        drawScreenText(ctx, `tax ${money(tax)}`, view.sx(q) + 6, view.sy((pb + ps) / 2), { color: ECON.revenueLine, baseline: 'middle', font: SMALL_FONT });
      }
      drawPoint(ctx, view, EQ.q, EQ.p, { color: ECON.equilibrium, r: 4, hollow: true });
      drawLegend(ctx, view, [
        { color: ECON.consumerSurplus, label: 'consumer surplus' },
        { color: ECON.producerSurplus, label: 'producer surplus' },
        { color: ECON.revenue, label: 'tax revenue' },
        { color: ECON.deadweightLoss, label: 'deadweight loss' },
      ]);
    },
    [tax, collector, q, pb, ps]
  );

  const { canvasRef: curvesRef } = useCanvas(
    (ctx, width, height) => {
      const yMax = 260;
      const view = marketView(width, height, T_MAX, yMax, { left: 50 });
      clearChart(ctx, width, height);
      drawMarketAxes(ctx, view, { xLabel: 'Tax per gallon ($)', yLabel: '$ million per day', yStep: 50 });
      for (const [f, color] of [
        [(t: number) => perUnitTax(D, S, t).government, ECON.revenueLine],
        [(t: number) => Math.min(perUnitTax(D, S, t).deadweightLoss, yMax), ECON.deadweightLossLine],
      ] as const) {
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let k = 0; k <= 200; k++) {
          const t = (T_MAX * k) / 200;
          if (k) ctx.lineTo(view.sx(t), view.sy(f(t)));
          else ctx.moveTo(view.sx(t), view.sy(f(t)));
        }
        ctx.stroke();
      }
      drawSegment(ctx, view, tax, 0, tax, yMax, { color: 'rgba(226, 232, 240, 0.35)', dash: [3, 4], width: 1 });
      drawPoint(ctx, view, tax, out.government, { color: ECON.revenueLine, r: 6 });
      drawPoint(ctx, view, tax, Math.min(out.deadweightLoss, yMax), { color: ECON.deadweightLossLine, r: 6 });
      drawScreenText(ctx, 'revenue', view.sx(T_PEAK), view.sy(perUnitTax(D, S, T_PEAK).government) - 6, {
        color: ECON.revenueLine, align: 'center', baseline: 'bottom', font: SMALL_FONT,
      });
      drawScreenText(ctx, 'deadweight loss', view.sx(4.4) - 6, view.sy(perUnitTax(D, S, 4.4).deadweightLoss), {
        color: ECON.deadweightLossLine, align: 'right', baseline: 'middle', font: SMALL_FONT,
      });
    },
    [tax, out]
  );

  const drag = useCanvasDrag((_px, py) => {
    const view = viewRef.current;
    if (!view) return false;
    // drag the buyers' price up from the old equilibrium; the tax follows
    const target = clamp(view.wy(py), EQ.p, D.a);
    const t = ((target - EQ.p) * (D.b + S.d)) / D.b;
    setTax(Math.round(clamp(t, 0, T_MAX) * 20) / 20);
  });

  const excessBurden = out.government > 0 ? out.deadweightLoss / out.government : 0;

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-[3fr_2fr]">
        <canvas
          ref={canvasRef}
          className="block w-full cursor-ns-resize"
          style={{ height: HEIGHT, touchAction: 'none' }}
          role="img"
          aria-label={`Gasoline market with a ${money(tax)} tax: buyers pay ${money(pb)}, sellers keep ${money(ps)}, revenue ${money(out.government, 0)} million a day.`}
          {...drag}
        />
        <canvas
          ref={curvesRef}
          className="block w-full border-t md:border-l md:border-t-0"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`Tax revenue and deadweight loss against the tax rate; revenue peaks at a tax of ${money(T_PEAK)}.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={money(pb)} label={`buyers pay (was ${money(EQ.p)})`} tone="cyan" />
          <DemoStat value={money(ps)} label="sellers keep" tone="orange" />
          <DemoStat value={`${num(q, 0)}m gal`} label={`sold per day (was ${num(EQ.q, 0)}m)`} />
          <DemoStat value={`$${num(out.government, 1)}m`} label="tax revenue per day" tone="violet" />
          <DemoStat value={`$${num(out.deadweightLoss, 1)}m`} label="deadweight loss per day" alarming={out.deadweightLoss > 0.01} />
        </div>
        <DemoCallout>
          {tax === 0 ? (
            'No tax: drivers and stations trade at the market price. Raise the tax, or drag the buyers’ price up on the chart.'
          ) : q < 1e-6 ? (
            <>
              At {money(tax)} a gallon the tax has closed the market: no driver will pay what a station would need to charge, so
              nothing is sold, the tax raises nothing, and all ${num(out.deadweightLoss, 1)}m a day of the old surplus is lost.
            </>
          ) : (
            <>
              The {money(tax)} wedge raises what drivers pay by {money(pb - EQ.p)} and cuts what stations keep by {money(EQ.p - ps)}
              {collector === 'buyers' ? ', even though drivers hand the tax over' : ', even though stations hand the tax over'}. For every
              dollar raised, {money(excessBurden)} of extra surplus is lost.{' '}
              {tax > T_PEAK
                ? `Past ${money(T_PEAK)} a higher tax raises less revenue: the base shrinks faster than the rate grows.`
                : 'Doubling the tax roughly quadruples the deadweight loss.'}
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-[2fr_1fr] sm:items-end">
          <LabeledSlider label="Tax per gallon" value={tax} displayValue={money(tax)} min={0} max={T_MAX} step={0.05} onValueChange={setTax} tone="violet" />
          <OptionGroup
            aria-label="Who hands the tax to the government"
            value={collector}
            onValueChange={setCollector}
            options={[
              { value: 'sellers', label: 'Stations pay it' },
              { value: 'buyers', label: 'Drivers pay it' },
            ]}
          />
        </div>
        <DemoNote>
          Illustrative market: 100 million gallons a day at $3. Switching who pays only changes which curve is drawn shifted; prices,
          quantity, revenue and loss are identical.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
