'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { drawFunction, drawLabel, drawPoint, drawScreenText, drawSegment, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import {
  competitiveOutcome,
  demandPrice,
  lernerIndex,
  marginalRevenue,
  monopolyMarginalCost,
  monopolyOutcome,
  type MonopolyMarket,
} from '@/lib/economics/firms-and-markets/monopoly';
import { SMALL_FONT, drawLegend, econView, fillPolygon, money, num } from '../shared/chart';

/**
 * The cost of market power. The same market is served either by many
 * competitive firms (output where demand meets marginal cost) or by one
 * monopolist (output where marginal revenue meets marginal cost). Switch
 * between them and watch the areas: consumer surplus shrinks, part of it
 * becomes the monopolist's profit, and a triangle of trades that would have
 * benefited both sides simply disappears — the deadweight loss.
 */

const HEIGHT = 380;
/** Wide enough for the largest competitive output: demand reaches zero at Q = a ≤ 140. */
const Q_MAX = 140;

type Regime = 'competition' | 'monopoly';

export function MarketPowerCost() {
  const [regime, setRegime] = useState<Regime>('monopoly');
  const [a, setA] = useState(100);
  const [c, setC] = useState(20);
  const [d, setD] = useState(0);
  // animate the quantity between the two outcomes
  const [shownQ, setShownQ] = useState<number | null>(null);

  const m: MonopolyMarket = { a, b: 1, c, d };
  const mono = monopolyOutcome(m);
  const comp = competitiveOutcome(m);
  const goal = regime === 'monopoly' ? mono.quantity : comp.quantity;
  const q = shownQ ?? goal;
  const animating = shownQ !== null && Math.abs(shownQ - goal) > 0.05;

  useAnimationFrame((dt) => {
    if (shownQ === null) return;
    const next = shownQ + (goal - shownQ) * (1 - Math.exp(-dt * 6));
    setShownQ(Math.abs(next - goal) < 0.05 ? null : next);
  }, animating);

  // price at the displayed quantity: on demand for both regimes
  const p = demandPrice(m, q);
  const cs = 0.5 * (a - p) * q;
  const ps = p * q - (c * q + (d * q * q) / 2);
  const dwl = q < comp.quantity ? 0.5 * (comp.quantity - q) * (p - monopolyMarginalCost(m, q)) : 0;

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = econView(ctx, width, height, { xMax: Q_MAX, yMax: 150 }, { xLabel: 'quantity Q', yLabel: 'price' });
      // consumer surplus: under demand, above price
      fillPolygon(ctx, view, [[0, a], [0, p], [q, p]], ECON.consumerSurplus);
      // producer surplus: above MC, below price
      fillPolygon(ctx, view, [[0, p], [q, p], [q, monopolyMarginalCost(m, q)], [0, c]], ECON.producerSurplus);
      // deadweight loss: between demand and MC from q to the competitive quantity
      if (dwl > 0.5) {
        fillPolygon(ctx, view, [[q, p], [comp.quantity, comp.price], [q, monopolyMarginalCost(m, q)]], ECON.deadweightLoss);
        drawLabel(ctx, view, 'deadweight loss', (2 * q + comp.quantity) / 3, (p + comp.price + monopolyMarginalCost(m, q)) / 3, {
          color: ECON.deadweightLossLine, dx: 8, dy: 0, baseline: 'middle', font: SMALL_FONT,
        });
      }
      if (q > 6) {
        drawLabel(ctx, view, 'consumer surplus', q / 3, p + (a - p) / 3, { color: ECON.demand, align: 'center', baseline: 'middle', dx: 0, dy: 0, font: SMALL_FONT });
        if (p - c > 8) drawLabel(ctx, view, regime === 'monopoly' ? 'profit' : 'producer surplus', q / 2, (p + c) / 2, { color: ECON.supply, align: 'center', baseline: 'middle', dx: 0, dy: 0, font: SMALL_FONT });
      }
      drawFunction(ctx, view, (x) => demandPrice(m, x), { from: 0, to: Q_MAX, color: ECON.demand, width: 2.5 });
      if (regime === 'monopoly') drawFunction(ctx, view, (x) => marginalRevenue(m, x), { from: 0, to: a / 2, color: ECON.marginalRevenue, width: 2.25 });
      drawFunction(ctx, view, (x) => monopolyMarginalCost(m, x), { from: 0, to: Q_MAX, color: ECON.marginalCost, width: 2.5 });
      drawSegment(ctx, view, 0, p, q, p, { color: ECON.price, width: 1.5, dash: [4, 4] });
      drawSegment(ctx, view, q, 0, q, p, { color: 'rgba(226, 232, 240, 0.3)', width: 1, dash: [3, 4] });
      drawPoint(ctx, view, comp.quantity, comp.price, { color: ECON.marginalCost, r: 5, hollow: true });
      drawPoint(ctx, view, q, p, { color: ECON.equilibrium, r: 6 });
      drawLabel(ctx, view, money(p), 0, p, { color: ECON.price, dx: 30, dy: -4, font: SMALL_FONT });
      drawLegend(ctx, width, [
        ['demand', ECON.demand],
        ...(regime === 'monopoly' ? [['MR', ECON.marginalRevenue] as [string, string]] : []),
        ['MC (supply under competition)', ECON.marginalCost],
      ]);
      drawScreenText(ctx, regime === 'monopoly' ? 'one seller: MR = MC' : 'many sellers: P = MC', 10, 8, { color: ECON.text });
    },
    [q, p, a, c, d, regime, dwl]
  );

  const total = cs + ps;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`${regime === 'monopoly' ? 'Monopoly' : 'Competitive'} outcome: quantity ${num(q)}, price ${money(p)}, consumer surplus ${money(cs)}, deadweight loss ${money(dwl)}.`}
      />
      <DemoControls>
        <OptionGroup<Regime>
          aria-label="Market structure"
          value={regime}
          onValueChange={(r) => {
            setShownQ(q);
            setRegime(r);
          }}
          options={[
            { value: 'competition', label: 'Many competing firms', tone: 'teal' },
            { value: 'monopoly', label: 'One monopolist', tone: 'fuchsia' },
          ]}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={`${num(q)} at ${money(p)}`} label="quantity and price" tone="amber" />
          <DemoStat value={money(cs)} label="consumer surplus" tone="blue" />
          <DemoStat value={money(ps)} label={regime === 'monopoly' ? 'producer surplus (profit)' : 'producer surplus'} tone="orange" />
          <DemoStat value={money(dwl)} label="deadweight loss" alarming={dwl > 1} tone="rose" />
          <DemoStat value={num(lernerIndex(p, monopolyMarginalCost(m, q)), 2)} label="Lerner index (P − MC)/P" />
        </div>
        <DemoCallout>
          {regime === 'monopoly' ? (
            <>
              The monopolist sells {num(mono.quantity)} units instead of {num(comp.quantity)}, at {money(mono.price)} instead of{' '}
              {money(comp.price)}. Consumers lose {money(comp.consumerSurplus - mono.consumerSurplus)} of surplus; the firm gains{' '}
              {money(mono.producerSurplus - comp.producerSurplus)}; the remaining {money(mono.deadweightLoss)} goes to nobody. Those
              are buyers who would happily pay more than the cost of making their unit, yet are priced out.
            </>
          ) : (
            <>
              With many sellers, output expands until price equals marginal cost: every buyer who values a unit above what it
              costs to make gets one. Total surplus, {money(total)}, is as large as it can be.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Demand: top price buyers pay" value={a} displayValue={money(a)} min={50} max={140} step={1} tone="blue" onValueChange={setA} />
          <LabeledSlider label="Marginal cost at zero output" value={c} displayValue={money(c)} min={0} max={45} step={1} tone="teal" onValueChange={setC} />
          <LabeledSlider label="Marginal cost slope" value={d} displayValue={num(d, 2)} min={0} max={1.5} step={0.05} tone="teal" onValueChange={setD} />
        </div>
        <DemoNote>
          Demand is P = a − Q and marginal cost is c + dQ. Under competition the MC curve is the industry supply curve; the
          monopolist is assumed to have the same costs, so the comparison isolates the effect of market power.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
