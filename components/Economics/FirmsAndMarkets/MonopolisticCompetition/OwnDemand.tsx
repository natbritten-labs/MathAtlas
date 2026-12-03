'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawFunction, drawLabel, drawPoint, drawSegment, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { BAKERY_COST, averageTotalCost, marginalCost } from '@/lib/economics/firms-and-markets/costs';
import { differentiatedChoice, firmDemandPrice, firmMarginalRevenue, type FirmDemand } from '@/lib/economics/firms-and-markets/monopolistic-competition';
import { lernerIndex } from '@/lib/economics/firms-and-markets/monopoly';
import { SMALL_FONT, drawLegend, econView, fillRect, money, num } from '../shared/chart';

/**
 * A bakery with a signature sourdough faces its own downward-sloping demand:
 * raise the price and some regulars switch to other bakeries, but not all.
 * It chooses output like a small monopolist, where MR = MC, and charges
 * what its demand curve allows. Make the loaf more distinctive (a steeper
 * demand curve) and the markup over marginal cost grows; make it generic
 * and the demand curve flattens toward the horizontal line of a price taker.
 */

const HEIGHT = 380;
const Q_MAX = 14;

export function OwnDemand() {
  const [intercept, setIntercept] = useState(130);
  const [slope, setSlope] = useState(6);

  const d: FirmDemand = { intercept, slope };
  const k = BAKERY_COST;
  const c = differentiatedChoice(k, d);
  const lerner = c.shutDown ? 0 : lernerIndex(c.price, c.marginalCost);
  // point elasticity of this demand at the chosen output: P / (B q)
  const elasticity = c.shutDown ? Infinity : c.price / (slope * c.quantity);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = econView(ctx, width, height, { xMax: Q_MAX, yMax: 200 }, { xLabel: 'trays of sourdough q', yLabel: 'dollars per tray' });
      if (!c.shutDown) {
        fillRect(ctx, view, 0, c.averageTotalCost, c.quantity, c.price, c.profit >= 0 ? ECON.profit : ECON.loss);
        drawLabel(ctx, view, c.profit >= 0 ? `profit ${money(c.profit)}` : `loss ${money(-c.profit)}`, c.quantity / 2, (c.price + c.averageTotalCost) / 2, {
          color: c.profit >= 0 ? ECON.averageCost : ECON.deadweightLossLine, align: 'center', baseline: 'middle', dx: 0, dy: 0, font: SMALL_FONT,
        });
      }
      drawFunction(ctx, view, (x) => averageTotalCost(k, x), { from: 1.4, to: Q_MAX, color: ECON.averageCost, width: 2.5 });
      drawFunction(ctx, view, (x) => marginalCost(k, x), { from: 0, to: Q_MAX, color: ECON.marginalCost, width: 2.5 });
      drawFunction(ctx, view, (x) => firmDemandPrice(d, x), { from: 0, to: Q_MAX, color: ECON.demand, width: 2.5 });
      drawFunction(ctx, view, (x) => firmMarginalRevenue(d, x), { from: 0, to: intercept / (2 * slope), color: ECON.marginalRevenue, width: 2.25 });
      if (!c.shutDown) {
        drawSegment(ctx, view, c.quantity, 0, c.quantity, c.price, { color: 'rgba(226, 232, 240, 0.3)', width: 1, dash: [3, 4] });
        drawPoint(ctx, view, c.quantity, c.marginalCost, { color: ECON.marginalRevenue, r: 4.5 });
        drawLabel(ctx, view, 'MR = MC', c.quantity, c.marginalCost, { color: ECON.marginalRevenue, dx: 8, dy: 4, baseline: 'top', font: SMALL_FONT });
        // the markup, as a bracket from MC up to the price
        drawSegment(ctx, view, c.quantity + 0.25, c.marginalCost, c.quantity + 0.25, c.price, { color: ECON.price, width: 2.5 });
        drawLabel(ctx, view, `markup ${money(c.markup)}`, c.quantity + 0.25, (c.price + c.marginalCost) / 2, { color: ECON.price, dx: 6, dy: 0, baseline: 'middle', font: SMALL_FONT });
        drawPoint(ctx, view, c.quantity, c.price, { color: ECON.demand, r: 6 });
      }
      drawLegend(ctx, width, [['your demand', ECON.demand], ['MR', ECON.marginalRevenue], ['MC', ECON.marginalCost], ['ATC', ECON.averageCost]]);
    },
    [intercept, slope, c]
  );

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={c.shutDown ? 'The bakery cannot cover its costs and shuts down.' : `The bakery sells ${num(c.quantity, 2)} trays at ${money(c.price)}, a markup of ${money(c.markup)} over marginal cost.`}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={c.shutDown ? '—' : money(c.price)} label="price per tray" tone="blue" />
          <DemoStat value={c.shutDown ? '0' : num(c.quantity, 2)} label="trays per day" />
          <DemoStat value={c.shutDown ? '—' : money(c.markup)} label="markup over marginal cost" tone="amber" />
          <DemoStat value={money(c.profit)} label="profit" tone="emerald" alarming={c.profit < 0} />
          <DemoStat value={c.shutDown ? '—' : `${num(lerner, 2)} = 1/${num(elasticity, 2)}`} label="Lerner index = 1/elasticity" />
        </div>
        <DemoCallout>
          {c.shutDown ? (
            <>Demand is too weak to cover even the variable cost of baking: the bakery closes.</>
          ) : slope <= 1.5 ? (
            <>With a nearly generic loaf, a small price rise loses most customers. The demand curve is almost flat, MR almost equals price, and the markup is a thin {money(c.markup)}: close to perfect competition.</>
          ) : (
            <>Loyal customers give this bakery some market power. It produces where MR = MC ({num(c.quantity, 2)} trays) and charges {money(c.price)}, {money(c.markup)} above marginal cost. {c.profit > 0 ? 'It earns a profit, which will attract imitators.' : 'It is losing money; in the long run, some bakeries leave.'}</>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Demand: how many customers want your loaf" value={intercept} displayValue={money(intercept)} min={50} max={200} step={1} tone="blue" onValueChange={setIntercept} />
          <LabeledSlider label="How distinctive the loaf is (demand steepness)" value={slope} displayValue={num(slope, 1)} min={0.5} max={15} step={0.5} tone="blue" onValueChange={setSlope} />
        </div>
        <DemoNote>
          The demand slider moves the intercept (the most anyone pays); the steepness slider sets how many customers you lose per
          dollar of price increase. Same cost curves as the Costs lesson. Even with zero profit, a markup remains as long as the
          demand curve slopes down.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
