'use client';

import React, { useRef, useState } from 'react';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { clamp, drawFunction, drawLabel, drawPoint, drawScreenText, drawSegment, useCanvas, type PlotView } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { BAKERY_COST, averageTotalCost, averageVariableCost, marginalCost, totalCost } from '@/lib/economics/firms-and-markets/costs';
import { keyPrices, priceTakerChoice, profitAt } from '@/lib/economics/firms-and-markets/competition';
import { CHART_HEIGHT, SMALL_FONT, drawLegend, econView, fillRect, money, num, useCanvasDrag } from '../shared/chart';

/**
 * A price-taking bakery. Drag the market price up and down: the firm sells
 * every tray at that price, so the price line is also its demand and its
 * marginal revenue. It produces where the price line meets marginal cost;
 * the rectangle between price and average total cost at that output is the
 * profit (or loss). The right-hand chart shows profit against output, a
 * hill whose top sits exactly where P = MC. Switch to choosing the output
 * yourself to see that any other output earns less.
 */

const Q_MAX = 12;
const P_MAX = 130;
const AVC_COLOR = '#86efac';

export function PriceTaker() {
  const [price, setPrice] = useState(87);
  const [manual, setManual] = useState(false);
  const [manualQ, setManualQ] = useState(6);
  const firmView = useRef<PlotView | null>(null);
  const hillView = useRef<PlotView | null>(null);

  const k = BAKERY_COST;
  const best = priceTakerChoice(k, price);
  const { shutdown, breakEven, shutdownQ, breakEvenQ } = keyPrices(k);
  const q = manual ? manualQ : best.quantity;
  const profit = manual ? profitAt(k, price, q) : best.profit;
  const atc = q > 0 ? averageTotalCost(k, q) : NaN;

  const { canvasRef: firmRef } = useCanvas(
    (ctx, width, height) => {
      const view = econView(ctx, width, height, { xMax: Q_MAX, yMax: P_MAX }, { xLabel: 'trays q', yLabel: 'dollars per tray' });
      firmView.current = view;
      if (q > 0) {
        fillRect(ctx, view, 0, atc, q, price, profit >= 0 ? ECON.profit : ECON.loss);
        drawLabel(ctx, view, profit >= 0 ? `profit ${money(profit)}` : `loss ${money(-profit)}`, q / 2, (atc + price) / 2, {
          color: profit >= 0 ? ECON.averageCost : ECON.deadweightLossLine, align: 'center', baseline: 'middle', dx: 0, dy: 0,
        });
        drawSegment(ctx, view, q, 0, q, Math.max(price, atc), { color: 'rgba(226, 232, 240, 0.3)', dash: [3, 4], width: 1 });
      }
      drawFunction(ctx, view, (x) => averageVariableCost(k, x), { from: 0, to: Q_MAX, color: AVC_COLOR, width: 1.75, dash: [6, 4] });
      drawFunction(ctx, view, (x) => averageTotalCost(k, x), { from: 1.5, to: Q_MAX, color: ECON.averageCost, width: 2.5 });
      drawFunction(ctx, view, (x) => marginalCost(k, x), { from: 0, to: Q_MAX, color: ECON.marginalCost, width: 2.5 });
      // price line = demand facing the firm = marginal revenue
      drawSegment(ctx, view, 0, price, Q_MAX, price, { color: ECON.price, width: 2.5 });
      drawLabel(ctx, view, `P = MR = ${money(price)}`, Q_MAX, price, { color: ECON.price, align: 'right', dx: -4, dy: -6 });
      drawPoint(ctx, view, shutdownQ, shutdown, { color: AVC_COLOR, r: 5, hollow: true });
      drawLabel(ctx, view, 'shutdown', shutdownQ, shutdown, { color: AVC_COLOR, dx: 0, dy: 10, align: 'center', baseline: 'top', font: SMALL_FONT });
      drawPoint(ctx, view, breakEvenQ, breakEven, { color: ECON.averageCost, r: 5, hollow: true });
      drawLabel(ctx, view, 'break-even', breakEvenQ, breakEven, { color: ECON.averageCost, dx: 10, dy: 6, baseline: 'top', font: SMALL_FONT });
      if (q > 0) drawPoint(ctx, view, q, manual ? marginalCost(k, q) : price, { color: ECON.text, r: 6 });
      drawLegend(ctx, width, [['MC', ECON.marginalCost], ['ATC', ECON.averageCost], ['AVC', AVC_COLOR]]);
      drawScreenText(ctx, 'drag up and down to set the price', width - 10, height - 18, { color: ECON.muted, align: 'right', font: SMALL_FONT });
    },
    [price, q, profit, atc, manual]
  );

  const { canvasRef: hillRef } = useCanvas(
    (ctx, width, height) => {
      const view = econView(ctx, width, height, { xMax: Q_MAX, yMax: 700, yMin: -600, xMin: -0.8 }, { xLabel: 'trays q', yLabel: 'profit, dollars per day' });
      hillView.current = view;
      drawSegment(ctx, view, 0, -k.fixed, Q_MAX, -k.fixed, { color: 'rgba(244, 63, 94, 0.55)', dash: [5, 4], width: 1.25 });
      drawLabel(ctx, view, `close: lose the fixed cost ${money(k.fixed)}`, Q_MAX, -k.fixed, { color: ECON.deadweightLossLine, align: 'right', dx: -4, dy: 14, baseline: 'top', font: SMALL_FONT });
      drawFunction(ctx, view, (x) => profitAt(k, price, x), { from: 0, to: Q_MAX, color: ECON.averageCost, width: 2.5 });
      if (!best.shutDown) {
        drawPoint(ctx, view, best.quantity, best.profit, { color: ECON.price, r: 5, hollow: true });
        drawLabel(ctx, view, 'P = MC', best.quantity, best.profit, { color: ECON.price, dx: 0, dy: -10, align: 'center', font: SMALL_FONT });
      }
      if (q > 0) drawPoint(ctx, view, q, profit, { color: ECON.text, r: 6 });
      drawScreenText(ctx, `profit = ${money(price)} × q − TC(q)`, 10, 8, { color: ECON.averageCost, font: SMALL_FONT });
      if (manual) drawScreenText(ctx, 'drag to choose the output', width - 10, height - 18, { color: ECON.muted, align: 'right', font: SMALL_FONT });
    },
    [price, q, profit, manual, best]
  );

  const firmDrag = useCanvasDrag((_px, py) => firmView.current && setPrice(Math.round(clamp(firmView.current.wy(py), 5, 125))));
  const hillDrag = useCanvasDrag((px) => {
    if (!hillView.current) return;
    setManual(true);
    setManualQ(clamp(hillView.current.wx(px), 0.5, Q_MAX));
  });

  let message: React.ReactNode;
  if (manual) {
    const gap = best.profit - profit;
    message =
      gap < 1
        ? <>You found the top of the hill: at {num(q, 2)} trays the price equals marginal cost.</>
        : <>At {num(q, 2)} trays profit is {money(profit)}, which is {money(gap)} less than at {num(best.quantity, 2)} trays, where P = MC. {marginalCost(k, q) < price ? 'Here the next tray costs less than it sells for, so make more.' : 'Here the last tray cost more than it sold for, so make fewer.'}</>;
  } else if (best.shutDown) {
    message = <>At {money(price)} the price does not even cover the lowest average variable cost ({money(shutdown)}). Every tray loses money on top of the rent, so the bakery shuts down and loses only its fixed cost.</>;
  } else if (price < breakEven) {
    message = <>The price is below average total cost, so the bakery loses {money(-best.profit)} a day. But that is less than the {money(k.fixed)} it would lose by closing, because the price still covers average variable cost and chips in toward the rent. In the short run it keeps baking.</>;
  } else if (price - breakEven < 1) {
    message = <>At the break-even price the price line touches the bottom of average total cost: zero economic profit, which still pays everyone, including the owner, their normal return.</>;
  } else {
    message = <>The bakery makes {num(best.quantity, 2)} trays, where the price line crosses marginal cost, and earns {money(best.profit)} a day: the green rectangle, (price − average total cost) × quantity.</>;
  }

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-2">
        <canvas
          ref={firmRef}
          className="block w-full cursor-ns-resize"
          style={{ height: CHART_HEIGHT, touchAction: 'none' }}
          role="img"
          aria-label={`A price-taking firm's cost curves with the market price at ${money(price)}; it produces ${num(q, 2)} trays for a profit of ${money(profit)}.`}
          {...firmDrag}
        />
        <canvas
          ref={hillRef}
          className="block w-full border-t md:border-l md:border-t-0"
          style={{ height: CHART_HEIGHT, touchAction: 'none', cursor: 'ew-resize' }}
          role="img"
          aria-label={`Profit against output at a price of ${money(price)}, highest at ${num(best.quantity, 2)} trays.`}
          {...hillDrag}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={num(q, 2)} label="trays per day" />
          <DemoStat value={money(price * q)} label="revenue" tone="amber" />
          <DemoStat value={money(q > 0 ? totalCost(k, q) : k.fixed)} label="total cost" />
          <DemoStat value={money(profit)} label="profit" alarming={profit < 0} tone="emerald" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Market price" value={price} displayValue={money(price)} min={5} max={125} step={1} onValueChange={setPrice} tone="amber" />
          <LabeledSlider
            label="Output (when choosing it yourself)"
            value={manual ? manualQ : best.quantity}
            displayValue={num(q, 2)}
            min={0.5}
            max={Q_MAX}
            step={0.05}
            disabled={!manual}
            onValueChange={setManualQ}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <ToggleButton
            pressed={manual}
            onPressedChange={(on) => {
              setManual(on);
              if (on) setManualQ(best.quantity > 0 ? best.quantity : 6);
            }}
          >
            Choose the output myself
          </ToggleButton>
        </div>
        <DemoNote>
          Landmarks: shutdown price {money(shutdown)} (minimum AVC, at {shutdownQ} trays); break-even price {money(breakEven)}{' '}
          (minimum ATC, at {num(breakEvenQ)} trays). Costs here include the owner’s time and money at their best alternative
          use, so zero economic profit is a normal return, not a failure.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
