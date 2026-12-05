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
import { clamp, drawPoint, drawScreenText, useCanvas, type PlotView } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import {
  demandPrice,
  demandThrough,
  equilibrium,
  supplyPrice,
  supplyThrough,
} from '@/lib/economics/supply-and-demand/curves';
import { freeMarket, priceCeiling, type Rationing } from '@/lib/economics/supply-and-demand/policy';
import {
  SMALL_FONT,
  clearChart,
  drawBracket,
  drawDemandCurve,
  drawLegend,
  drawMarketAxes,
  drawPriceLine,
  drawSupplyCurve,
  fillPolygon,
  marketView,
  num,
  useCanvasDrag,
} from '../shared/marketChart';

/**
 * Rent control as a price ceiling. Below the market rent, landlords offer
 * fewer flats and more people want one: a shortage. The deadweight loss is
 * the triangle of flats that would have been worth renting. Supply is much
 * more elastic in the long run (conversions, new building, decay), so the
 * same cap does more damage over time. And if flats go to lucky applicants
 * rather than the keenest, renters lose even more.
 */

const HEIGHT = 400;
const Q_MAX = 60;
const P_MAX = 3200;
const Q0 = 30;
const P0 = 1800;
const D = demandThrough(Q0, P0, 1.5);
const SUPPLY = { short: supplyThrough(Q0, P0, 0.5), long: supplyThrough(Q0, P0, 3) };

const rent = (v: number) => `$${Math.round(v).toLocaleString('en-US')}`;
/** surplus in thousands of dollars a month, shown in millions */
const millions = (v: number) => `${v < 0 ? '−' : ''}$${num(Math.abs(v) / 1000, 2)}m`;

export function RentControl() {
  const [ceiling, setCeiling] = useState(1300);
  const [run, setRun] = useState<'short' | 'long'>('short');
  const [rationing, setRationing] = useState<Rationing>('efficient');
  const viewRef = useRef<PlotView | null>(null);

  const S = SUPPLY[run];
  const free = freeMarket(D, S);
  const out = priceCeiling(D, S, ceiling, rationing);
  const efficient = priceCeiling(D, S, ceiling, 'efficient');
  const misallocation = efficient.consumerSurplus - out.consumerSurplus;
  const eq = equilibrium(D, S);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = marketView(width, height, Q_MAX, P_MAX, { left: 58 });
      viewRef.current = view;
      clearChart(ctx, width, height);
      drawMarketAxes(ctx, view, { xLabel: 'Apartments rented (thousands)', yLabel: 'Monthly rent ($)', yStep: 500 });
      const q = out.q;
      const p = out.buyerPrice;
      if (out.binding && rationing === 'random') {
        // a lottery winner gains (a − ceiling)/2 on average
        fillPolygon(ctx, view, [[0, p], [q, p], [q, p + (D.a - p) / 2], [0, p + (D.a - p) / 2]], ECON.consumerSurplus);
      } else {
        fillPolygon(ctx, view, [[0, D.a], [q, demandPrice(D, q)], [q, p], [0, p]], ECON.consumerSurplus);
      }
      fillPolygon(ctx, view, [[0, p], [q, p], [q, supplyPrice(S, q)], [0, S.c]], ECON.producerSurplus);
      if (out.binding) fillPolygon(ctx, view, [[q, demandPrice(D, q)], [eq.q, eq.p], [q, supplyPrice(S, q)]], ECON.deadweightLoss);
      drawDemandCurve(ctx, view, D);
      drawSupplyCurve(ctx, view, S, { label: run === 'short' ? 'S (short run)' : 'S (long run)' });
      drawPoint(ctx, view, eq.q, eq.p, { color: ECON.equilibrium, r: 4, hollow: true });
      drawPriceLine(ctx, view, ceiling, { color: out.binding ? ECON.shortage : ECON.muted, dash: [], width: 2, label: `rent cap ${rent(ceiling)}` });
      if (out.binding) {
        drawBracket(ctx, view, out.quantitySupplied, out.quantityDemanded, ceiling, {
          color: ECON.shortage,
          label: `shortage ${num(out.shortage, 1)}k`,
          lift: -16,
        });
        drawPriceLine(ctx, view, out.fullPrice, { color: 'rgba(244, 63, 94, 0.6)', width: 1, to: out.quantitySupplied, label: '' });
        drawScreenText(ctx, `marginal renter would pay ${rent(out.fullPrice)}`, view.sx(out.quantitySupplied) + 8, view.sy(out.fullPrice), {
          color: ECON.deadweightLossLine, baseline: 'middle', font: SMALL_FONT,
        });
      }
      drawLegend(ctx, view, [
        { color: ECON.consumerSurplus, label: rationing === 'random' && out.binding ? 'renters’ surplus (lottery)' : 'renters’ surplus' },
        { color: ECON.producerSurplus, label: 'landlords’ surplus' },
        { color: ECON.deadweightLoss, label: 'deadweight loss' },
      ]);
    },
    [ceiling, run, rationing]
  );

  const drag = useCanvasDrag((_px, py) => {
    const view = viewRef.current;
    if (!view) return false;
    setCeiling(Math.round(clamp(view.wy(py), 600, 2400) / 50) * 50);
  });

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-ns-resize"
        style={{ height: HEIGHT, touchAction: 'none' }}
        role="img"
        aria-label={`Rental market with a cap of ${rent(ceiling)}: ${num(out.q, 1)} thousand apartments rented, shortage ${num(out.shortage, 1)} thousand.`}
        {...drag}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={`${num(out.q, 1)}k`} label={`apartments rented (free market ${num(free.q, 0)}k)`} />
          <DemoStat value={`${num(out.shortage, 1)}k`} label="shortage: want one, can’t get one" alarming={out.shortage > 0} />
          <DemoStat value={millions(out.consumerSurplus - free.consumerSurplus)} label="change in renters’ surplus, per month" tone="cyan" />
          <DemoStat value={millions(out.producerSurplus - free.producerSurplus)} label="change in landlords’ surplus" tone="orange" />
          <DemoStat value={millions(out.deadweightLoss)} label="deadweight loss per month" alarming={out.deadweightLoss > 1} />
        </div>
        <DemoCallout>
          {!out.binding ? (
            <>The cap is above the market rent of {rent(eq.p)}, so it does nothing. Drag it below to make it bind.</>
          ) : (
            <>
              At {rent(ceiling)} a month, {num(out.quantityDemanded, 1)} thousand households want an apartment but landlords offer only{' '}
              {num(out.quantitySupplied, 1)} thousand.{' '}
              {out.consumerSurplus >= free.consumerSurplus
                ? 'Renters as a group gain, but landlords lose more than renters gain, and the difference is the deadweight loss. '
                : `So few flats are left that renters as a group lose too (${millions(out.consumerSurplus - free.consumerSurplus)} a month): the cheaper rent for the lucky ones doesn't make up for the flats that are gone. Everyone is worse off, and the deadweight loss is ${millions(out.deadweightLoss)} a month. `}
              {rationing === 'random'
                ? `Handing the scarce flats to lucky applicants rather than the keenest wastes another ${millions(misallocation)} a month.`
                : `The gap up to ${rent(out.fullPrice)} is what the last renter would really pay; expect it to leak out as search time, waiting lists or under-the-table key money.`}
            </>
          )}
        </DemoCallout>
        <LabeledSlider
          label="Rent cap"
          value={ceiling}
          displayValue={rent(ceiling)}
          min={600}
          max={2400}
          step={50}
          onValueChange={setCeiling}
          tone="rose"
        />
        <div className="flex flex-wrap gap-3">
          <OptionGroup
            aria-label="Time horizon"
            value={run}
            onValueChange={setRun}
            options={[
              { value: 'short', label: 'Short run (supply elasticity 0.5)' },
              { value: 'long', label: 'Long run (elasticity 3)' },
            ]}
          />
          <OptionGroup
            aria-label="Who gets the apartments"
            value={rationing}
            onValueChange={setRationing}
            options={[
              { value: 'efficient', label: 'Keenest renters get them' },
              { value: 'random', label: 'Lottery' },
            ]}
          />
        </div>
        <DemoNote>
          An illustrative city: 30,000 apartments at a market rent of $1,800 a month, with demand elasticity 1.5 there. Under the lottery,
          the blue rectangle is the number of lucky renters times their average gain.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
