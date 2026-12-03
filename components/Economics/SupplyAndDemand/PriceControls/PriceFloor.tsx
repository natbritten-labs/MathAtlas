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
  ToggleButton,
} from '@/components/shared/DemoControls';
import { clamp, drawPoint, drawScreenText, useCanvas, type PlotView } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import {
  demandPrice,
  equilibrium,
  supplyPrice,
  type LinearDemand,
  type LinearSupply,
} from '@/lib/economics/supply-and-demand/curves';
import { freeMarket, priceFloor } from '@/lib/economics/supply-and-demand/policy';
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
  money,
  num,
  useCanvasDrag,
} from '../shared/marketChart';

/**
 * Price floors in two markets. In a labour market the floor is a minimum
 * wage: employers are the buyers, workers the sellers, and the glut is
 * people who want a job at that wage but cannot find one. In the milk market
 * the floor is a farm price support, and the government can promise to buy
 * whatever farmers cannot sell, which removes the glut from the shops but
 * not from the warehouse.
 */

const HEIGHT = 400;

interface FloorMarket {
  D: LinearDemand;
  S: LinearSupply;
  qMax: number;
  pMax: number;
  min: number;
  max: number;
  step: number;
  start: number;
  xLabel: string;
  yLabel: string;
}

const MARKETS: Record<'labor' | 'milk', FloorMarket> = {
  labor: {
    D: { a: 24, b: 0.12 },
    S: { c: 4, d: 0.08 },
    qMax: 200,
    pMax: 26,
    min: 8,
    max: 20,
    step: 0.25,
    start: 15,
    xLabel: 'Workers employed (thousands)',
    yLabel: 'Hourly wage ($)',
  },
  milk: {
    D: { a: 2, b: 0.1 },
    S: { c: 0.2, d: 0.05 },
    qMax: 22,
    pMax: 2.2,
    min: 0.6,
    max: 1.4,
    step: 0.01,
    start: 1.1,
    xLabel: 'Milk (billion litres per year)',
    yLabel: 'Price per litre ($)',
  },
};

export function PriceFloor() {
  const [marketId, setMarketId] = useState<'labor' | 'milk'>('labor');
  const [floors, setFloors] = useState({ labor: MARKETS.labor.start, milk: MARKETS.milk.start });
  const [buys, setBuys] = useState(false);
  const viewRef = useRef<PlotView | null>(null);

  const m = MARKETS[marketId];
  const floor = floors[marketId];
  const governmentBuys = marketId === 'milk' && buys;
  const out = priceFloor(m.D, m.S, floor, { governmentBuys });
  const free = freeMarket(m.D, m.S);
  const eq = equilibrium(m.D, m.S);
  const labor = marketId === 'labor';
  const setFloor = (v: number) => setFloors((f) => ({ ...f, [marketId]: v }));

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = marketView(width, height, m.qMax, m.pMax);
      viewRef.current = view;
      clearChart(ctx, width, height);
      drawMarketAxes(ctx, view, { xLabel: m.xLabel, yLabel: m.yLabel });
      const qd = out.quantityDemanded;
      const sold = out.q;
      fillPolygon(ctx, view, [[0, m.D.a], [qd, demandPrice(m.D, qd)], [qd, floor], [0, floor]], ECON.consumerSurplus);
      fillPolygon(ctx, view, [[0, floor], [sold, floor], [sold, supplyPrice(m.S, sold)], [0, m.S.c]], ECON.producerSurplus);
      if (out.binding && !governmentBuys)
        fillPolygon(ctx, view, [[qd, demandPrice(m.D, qd)], [eq.q, eq.p], [qd, supplyPrice(m.S, qd)]], ECON.deadweightLoss);
      if (governmentBuys && out.binding) {
        fillPolygon(ctx, view, [[qd, 0], [out.quantitySupplied, 0], [out.quantitySupplied, floor], [qd, floor]], ECON.revenue);
        drawScreenText(ctx, 'bought by the government', view.sx((qd + out.quantitySupplied) / 2), view.sy(floor / 2), {
          color: ECON.revenueLine, align: 'center', baseline: 'middle', font: SMALL_FONT,
        });
      }
      drawDemandCurve(ctx, view, m.D, { label: labor ? 'D (employers)' : 'D' });
      drawSupplyCurve(ctx, view, m.S, { label: labor ? 'S (workers)' : 'S (farmers)' });
      drawPoint(ctx, view, eq.q, eq.p, { color: ECON.equilibrium, r: 4, hollow: true });
      drawPriceLine(ctx, view, floor, {
        color: out.binding ? ECON.glut : ECON.muted,
        dash: [],
        width: 2,
        label: `${labor ? 'minimum wage' : 'support price'} ${money(floor)}`,
      });
      if (out.binding)
        drawBracket(ctx, view, out.quantityDemanded, out.quantitySupplied, floor, {
          color: ECON.glut,
          label: labor ? `unemployed ${num(out.glut, 0)}k` : `glut ${num(out.glut, 1)}bn L`,
        });
      drawLegend(ctx, view, [
        { color: ECON.consumerSurplus, label: labor ? 'employers’ surplus' : 'consumers’ surplus' },
        { color: ECON.producerSurplus, label: labor ? 'workers’ surplus' : 'farmers’ surplus' },
        governmentBuys ? { color: ECON.revenue, label: 'government purchases' } : { color: ECON.deadweightLoss, label: 'deadweight loss' },
      ]);
    },
    [marketId, floor, governmentBuys]
  );

  const drag = useCanvasDrag((_px, py) => {
    const view = viewRef.current;
    if (!view) return false;
    setFloor(Math.round(clamp(view.wy(py), m.min, m.max) / m.step) * m.step);
  });

  // labour figures are thousands of workers × $/hour; milk figures are billions of litres × $/litre
  const amount = (v: number) => (labor ? `${v < 0 ? '−' : ''}$${num(Math.abs(v), 0)}k/h` : `${v < 0 ? '−' : ''}$${num(Math.abs(v), 2)}bn`);

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-ns-resize"
        style={{ height: HEIGHT, touchAction: 'none' }}
        role="img"
        aria-label={`${labor ? 'Labour market with a minimum wage' : 'Milk market with a support price'} of ${money(floor)}; ${out.binding ? `glut of ${num(out.glut, 1)}` : 'not binding'}.`}
        {...drag}
      />
      <DemoControls>
        <OptionGroup
          aria-label="Market"
          value={marketId}
          onValueChange={setMarketId}
          options={[
            { value: 'labor', label: 'Minimum wage' },
            { value: 'milk', label: 'Milk price support' },
          ]}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={labor ? `${num(out.quantityDemanded, 0)}k` : `${num(out.quantityDemanded, 1)}bn L`} label={labor ? `jobs (free market ${num(free.q, 0)}k)` : `bought by consumers (free market ${num(free.q, 0)}bn L)`} />
          <DemoStat value={labor ? `${num(out.glut, 0)}k` : `${num(out.glut, 1)}bn L`} label={labor ? 'want work at this wage but can’t find it' : 'unsold at this price'} tone="emerald" />
          <DemoStat value={amount(out.producerSurplus - free.producerSurplus)} label={labor ? 'change in workers’ surplus' : 'change in farmers’ surplus'} tone="orange" />
          <DemoStat value={amount(out.consumerSurplus - free.consumerSurplus)} label={labor ? 'change in employers’ surplus' : 'change in consumers’ surplus'} tone="cyan" />
          <DemoStat
            value={governmentBuys ? amount(-out.government) : amount(out.deadweightLoss)}
            label={governmentBuys ? `taxpayers spend (deadweight loss ${amount(out.deadweightLoss)})` : 'deadweight loss'}
            tone={governmentBuys ? 'violet' : undefined}
            alarming={!governmentBuys && out.deadweightLoss > 0.001}
          />
        </div>
        <DemoCallout>
          {!out.binding ? (
            <>The floor is below the market price of {money(eq.p)}, so it does nothing. Raise it above to make it bind.</>
          ) : labor ? (
            <>
              At {money(floor)} an hour employers hire {num(out.quantityDemanded, 0)} thousand workers, fewer than the {num(free.q, 0)} thousand
              they would at the market wage, while {num(out.quantitySupplied, 0)} thousand want a job. Those who keep their jobs earn more; those
              priced out lose. In this simple competitive model, workers as a whole{' '}
              {out.producerSurplus > free.producerSurplus ? 'still come out ahead' : 'end up worse off'}, and the triangle is lost.
            </>
          ) : governmentBuys ? (
            <>
              The government buys the {num(out.glut, 1)} billion litres that shoppers won’t, at {money(floor)} a litre. Farmers produce
              more and gain, shoppers pay more and lose, and taxpayers foot a bill of {amount(-out.government)} for milk that ends up as
              stockpiled butter and powder. That is how the European “butter mountains” of the 1980s grew.
            </>
          ) : (
            <>
              At {money(floor)} a litre shoppers buy {num(out.quantityDemanded, 1)} billion litres and farmers would like to sell{' '}
              {num(out.quantitySupplied, 1)}. Without anyone to buy the rest, the floor just caps sales at what shoppers want.
            </>
          )}
        </DemoCallout>
        <LabeledSlider
          label={labor ? 'Minimum wage' : 'Support price'}
          value={floor}
          displayValue={money(floor)}
          min={m.min}
          max={m.max}
          step={m.step}
          onValueChange={setFloor}
          tone="emerald"
        />
        {!labor && (
          <ToggleButton pressed={buys} onPressedChange={setBuys}>
            Government buys the surplus
          </ToggleButton>
        )}
        <DemoNote>
          {labor
            ? 'A textbook competitive labour market with illustrative numbers. Real minimum-wage effects are smaller than this picture suggests in many studies, partly because employers often have some power to set wages (see the Deep Dive).'
            : 'Illustrative numbers. With purchases, the purchased milk is counted as worth nothing, which overstates the loss if it is later sold abroad or given away.'}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
