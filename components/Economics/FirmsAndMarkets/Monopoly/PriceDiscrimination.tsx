'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { drawLabel, drawScreenText, drawSegment, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import {
  bestUniformPrice,
  groupPricing,
  perfectPricing,
  uniformPricing,
  type Buyer,
  type PricingResult,
} from '@/lib/economics/firms-and-markets/monopoly';
import { SMALL_FONT, drawLegend, econView, fillRect, money } from '../shared/chart';

/**
 * An airline with twelve would-be passengers for one route, each wanting a
 * single seat and willing to pay at most their value. Every bar is one
 * passenger. With one fare, some passengers keep a surplus (blue) and some
 * who would pay more than the $50 cost of flying them are priced out (rose).
 * Separate business and leisure fares capture more; charging every
 * passenger exactly their value captures everything, and serves everyone
 * worth serving.
 */

const HEIGHT = 360;
const COST = 50;
const BUYERS: Buyer[] = [
  ...[400, 350, 300, 250, 220, 200].map((value) => ({ value, group: 'A' as const })),
  ...[180, 150, 120, 100, 80, 60].map((value) => ({ value, group: 'B' as const })),
];
const COST_FILL = 'rgba(148, 163, 184, 0.22)';

type Scheme = 'one' | 'two' | 'perfect';

export function PriceDiscrimination() {
  const [scheme, setScheme] = useState<Scheme>('one');
  const [fare, setFare] = useState(250);

  const bestFare = useMemo(() => bestUniformPrice(BUYERS, COST), []);
  const groups = useMemo(() => groupPricing(BUYERS, COST), []);
  const result: PricingResult =
    scheme === 'one' ? uniformPricing(BUYERS, fare, COST) : scheme === 'two' ? groups : perfectPricing(BUYERS, COST);
  const sold = result.paid.filter((p) => p !== null).length;

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = econView(ctx, width, height, { xMax: BUYERS.length + 0.7, yMax: 440, xMin: -0.4 }, { xLabel: 'passengers, by willingness to pay', yLabel: 'dollars', xStep: 1 });
      BUYERS.forEach((b, i) => {
        const x = i + 1;
        const paid = result.paid[i];
        const w = 0.36;
        if (paid !== null) {
          fillRect(ctx, view, x - w, 0, x + w, Math.min(COST, paid), COST_FILL);
          if (paid > COST) fillRect(ctx, view, x - w, COST, x + w, paid, ECON.producerSurplus);
          if (b.value > paid) fillRect(ctx, view, x - w, paid, x + w, b.value, ECON.consumerSurplus);
        } else {
          if (b.value > COST) fillRect(ctx, view, x - w, COST, x + w, b.value, ECON.deadweightLoss);
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
          ctx.strokeRect(view.sx(x - w), view.sy(Math.min(b.value, COST)), view.sx(x + w) - view.sx(x - w), view.sy(0) - view.sy(Math.min(b.value, COST)));
        }
        // the passenger's value as a cap on the bar
        drawSegment(ctx, view, x - w, b.value, x + w, b.value, { color: b.group === 'A' ? '#e2e8f0' : 'rgba(226, 232, 240, 0.7)', width: 2 });
        drawLabel(ctx, view, `$${b.value}`, x, b.value, { color: ECON.muted, align: 'center', dx: 0, dy: -4, font: '10px ui-sans-serif, system-ui, sans-serif' });
      });
      drawSegment(ctx, view, 0, COST, view.xMax, COST, { color: ECON.marginalCost, width: 1.5, dash: [5, 4] });
      drawLabel(ctx, view, 'cost per seat $50', view.xMax, COST, { color: ECON.marginalCost, align: 'right', dx: -4, dy: 12, baseline: 'top', font: SMALL_FONT });
      // fares
      if (scheme === 'one') {
        drawSegment(ctx, view, 0, fare, view.xMax, fare, { color: ECON.price, width: 2.25 });
        drawLabel(ctx, view, `fare ${money(fare)}`, view.xMax, fare, { color: ECON.price, align: 'right', dx: -4, dy: -6 });
      } else if (scheme === 'two') {
        drawSegment(ctx, view, 0.5, groups.prices.A, 6.5, groups.prices.A, { color: ECON.price, width: 2.25 });
        drawLabel(ctx, view, `business fare ${money(groups.prices.A)}`, 6.5, groups.prices.A, { color: ECON.price, align: 'right', dx: 0, dy: -6, font: SMALL_FONT });
        drawSegment(ctx, view, 6.5, groups.prices.B, 12.5, groups.prices.B, { color: ECON.price, width: 2.25 });
        drawLabel(ctx, view, `leisure fare ${money(groups.prices.B)}`, 12.5, groups.prices.B, { color: ECON.price, align: 'right', dx: 0, dy: -6, font: SMALL_FONT });
      }
      drawSegment(ctx, view, 6.5, 0, 6.5, 300, { color: 'rgba(148, 163, 184, 0.25)', width: 1, dash: [2, 4] });
      drawScreenText(ctx, 'business', view.sx(3.5), height - 34, { color: ECON.muted, align: 'center', font: SMALL_FONT });
      drawScreenText(ctx, 'leisure', view.sx(9.5), height - 34, { color: ECON.muted, align: 'center', font: SMALL_FONT });
      drawLegend(ctx, width, [
        ['airline profit', ECON.supply],
        ['passenger surplus', ECON.demand],
        ['lost trades', ECON.deadweightLossLine],
      ], 26);
    },
    [scheme, fare, result]
  );

  const totalPossible = BUYERS.reduce((s, b) => s + Math.max(0, b.value - COST), 0);

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`Twelve passengers' willingness to pay. ${sold} fly; airline profit ${money(result.profit)}, passenger surplus ${money(result.consumerSurplus)}, lost trades ${money(result.deadweightLoss)}.`}
      />
      <DemoControls>
        <OptionGroup<Scheme>
          aria-label="Pricing scheme"
          value={scheme}
          onValueChange={setScheme}
          options={[
            { value: 'one', label: 'One fare for all' },
            { value: 'two', label: 'Business and leisure fares' },
            { value: 'perfect', label: 'Each pays their maximum' },
          ]}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${sold} of 12`} label="passengers flying" />
          <DemoStat value={money(result.profit)} label="airline profit" tone="orange" />
          <DemoStat value={money(result.consumerSurplus)} label="passenger surplus" tone="blue" />
          <DemoStat value={money(result.deadweightLoss)} label="lost trades (deadweight loss)" tone="rose" alarming={result.deadweightLoss > 0} />
        </div>
        <DemoCallout>
          {scheme === 'one' ? (
            fare === bestFare ? (
              <>The best single fare is {money(bestFare)}: high enough to earn a good margin, low enough to fill {sold} seats. Still, the airline leaves {money(result.consumerSurplus)} with high-value passengers and loses {money(result.deadweightLoss)} of trades with the rest.</>
            ) : (
              <>At {money(fare)}, {sold} passengers fly and the airline earns {money(result.profit)}. Raise the fare and you earn more per seat but lose passengers; lower it and you fill seats but give money away to people who would have paid more.</>
            )
          ) : scheme === 'two' ? (
            <>Fares that differ by group (refundable business tickets, cheap fares that require a Saturday-night stay) let the airline charge {money(groups.prices.A)} to business travellers and {money(groups.prices.B)} to leisure travellers. Profit rises to {money(result.profit)} and more passengers fly than under the best single fare.</>
          ) : (
            <>If the airline could read every passenger’s mind, it would charge each one their maximum. Everyone who values a seat above its $50 cost flies, so no trades are lost, but the whole {money(totalPossible)} of gains goes to the airline and passengers keep nothing.</>
          )}
        </DemoCallout>
        {scheme === 'one' && (
          <div className="flex flex-wrap items-end gap-3">
            <LabeledSlider className="min-w-[220px] flex-1" label="Single fare" value={fare} displayValue={money(fare)} min={50} max={400} step={10} tone="amber" onValueChange={setFare} />
            <ActionButton primary onClick={() => setFare(bestFare)}>
              Best single fare
            </ActionButton>
          </div>
        )}
        <DemoNote>
          Each bar runs from $0 up to a passenger’s maximum. The grey base is the cost of flying them, orange is what the airline
          keeps above cost, and blue is what the passenger keeps. Rose bars are passengers worth more than $50 who stay home.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
