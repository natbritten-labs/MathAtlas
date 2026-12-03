'use client';

import React, { useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  ToggleButton,
} from '@/components/shared/DemoControls';
import {
  clamp,
  drawFunction,
  drawLabel,
  drawPoint,
  drawScreenText,
  drawSegment,
  useAnimationFrame,
  useCanvas,
  type PlotView,
} from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import {
  MONOPOLY_EXAMPLE,
  demandPrice,
  elasticity,
  marginalRevenue,
  monopolyCost,
  monopolyOutcome,
  monopolyProfit,
  totalRevenue,
  type MonopolyMarket,
} from '@/lib/economics/firms-and-markets/monopoly';
import { CHART_HEIGHT, SMALL_FONT, drawLegend, econView, fillRect, money, num, useCanvasDrag } from '../shared/chart';

/**
 * The only seller in town picks a quantity, and demand tells it the price.
 * Drag the quantity: the revenue rectangle grows and then shrinks, because
 * selling more means cutting the price on every unit. Turn on "why MR is
 * below price" to see the two effects of selling a few more: the new units'
 * revenue (green) and the revenue lost on all the old units (rose).
 * Profit peaks where marginal revenue meets marginal cost.
 */

const Q_MAX = 100;
const STEP = 5;

export function MonopolistQuantity() {
  const [q, setQ] = useState(20);
  const [mcLevel, setMcLevel] = useState(MONOPOLY_EXAMPLE.c);
  const [showEffects, setShowEffects] = useState(false);
  const [target, setTarget] = useState<number | null>(null);
  const priceView = useRef<PlotView | null>(null);
  const moneyView = useRef<PlotView | null>(null);

  const m: MonopolyMarket = { ...MONOPOLY_EXAMPLE, c: mcLevel };
  const p = demandPrice(m, q);
  const mr = marginalRevenue(m, q);
  const tr = totalRevenue(m, q);
  const profit = monopolyProfit(m, q);
  const best = monopolyOutcome(m);
  const bestProfit = monopolyProfit(m, best.quantity);

  useAnimationFrame((dt) => {
    if (target === null) return;
    const next = q + (target - q) * (1 - Math.exp(-dt * 5));
    if (Math.abs(next - target) < 0.05) {
      setQ(target);
      setTarget(null);
    } else setQ(next);
  }, target !== null);

  const { canvasRef: priceRef } = useCanvas(
    (ctx, width, height) => {
      const view = econView(ctx, width, height, { xMax: Q_MAX, yMax: 110, yMin: -12 }, { xLabel: 'quantity Q', yLabel: 'price' });
      priceView.current = view;
      if (showEffects && q + STEP <= Q_MAX) {
        const p2 = demandPrice(m, q + STEP);
        fillRect(ctx, view, q, 0, q + STEP, p2, 'rgba(52, 211, 153, 0.55)');
        fillRect(ctx, view, 0, p2, q, p, 'rgba(244, 63, 94, 0.55)');
        drawLabel(ctx, view, `+${money(p2 * STEP)}`, q + STEP, p2 / 2, { color: ECON.averageCost, dx: 4, dy: 0, baseline: 'middle', font: SMALL_FONT });
        drawLabel(ctx, view, `−${money((p - p2) * q)}`, q / 2, p, { color: ECON.deadweightLossLine, align: 'center', dx: 0, dy: -6, font: SMALL_FONT });
      } else {
        // revenue rectangle split into cost and profit
        fillRect(ctx, view, 0, 0, q, Math.min(p, mcLevel), 'rgba(45, 212, 191, 0.14)');
        if (p > mcLevel) fillRect(ctx, view, 0, mcLevel, q, p, ECON.profit);
        if (q > 8 && p > mcLevel + 8) drawLabel(ctx, view, 'profit', q / 2, (p + mcLevel) / 2, { color: ECON.averageCost, align: 'center', baseline: 'middle', dx: 0, dy: 0, font: SMALL_FONT });
      }
      drawFunction(ctx, view, (x) => demandPrice(m, x), { from: 0, to: Q_MAX, color: ECON.demand, width: 2.5 });
      drawFunction(ctx, view, (x) => marginalRevenue(m, x), { from: 0, to: 56, color: ECON.marginalRevenue, width: 2.5 });
      drawSegment(ctx, view, 0, mcLevel, Q_MAX, mcLevel, { color: ECON.marginalCost, width: 2.25 });
      drawPoint(ctx, view, best.quantity, mcLevel, { color: ECON.marginalRevenue, r: 4, hollow: true });
      drawSegment(ctx, view, q, mr, q, p, { color: 'rgba(226, 232, 240, 0.3)', width: 1, dash: [3, 4] });
      drawPoint(ctx, view, q, mr, { color: ECON.marginalRevenue, r: 4.5 });
      drawPoint(ctx, view, q, p, { color: ECON.demand, r: 6 });
      drawLabel(ctx, view, money(p), q, p, { color: ECON.demand, dx: 8, dy: -6 });
      drawLegend(ctx, width, [['demand (price)', ECON.demand], ['MR', ECON.marginalRevenue], ['MC', ECON.marginalCost]]);
      drawScreenText(ctx, 'drag to choose the quantity', width - 10, height - 18, { color: ECON.muted, align: 'right', font: SMALL_FONT });
    },
    [q, mcLevel, showEffects]
  );

  const { canvasRef: moneyRef } = useCanvas(
    (ctx, width, height) => {
      const view = econView(ctx, width, height, { xMax: Q_MAX, yMax: 2800, yMin: -600 }, { xLabel: 'quantity Q', yLabel: 'dollars' });
      moneyView.current = view;
      drawFunction(ctx, view, (x) => totalRevenue(m, x), { from: 0, to: Q_MAX, color: ECON.revenueLine, width: 2.5 });
      drawFunction(ctx, view, (x) => monopolyCost(m, x), { from: 0, to: Q_MAX, color: ECON.marginalCost, width: 2 });
      drawFunction(ctx, view, (x) => monopolyProfit(m, x), { from: 0, to: Q_MAX, color: ECON.averageCost, width: 2.5 });
      drawPoint(ctx, view, 50, totalRevenue(m, 50), { color: ECON.revenueLine, r: 4, hollow: true });
      drawLabel(ctx, view, 'most revenue', 50, totalRevenue(m, 50), { color: ECON.revenueLine, align: 'center', dx: 0, dy: -8, font: SMALL_FONT });
      drawPoint(ctx, view, best.quantity, bestProfit, { color: ECON.averageCost, r: 4, hollow: true });
      drawLabel(ctx, view, 'most profit', best.quantity, bestProfit, { color: ECON.averageCost, align: 'center', dx: 0, dy: -8, font: SMALL_FONT });
      drawSegment(ctx, view, q, view.yMin, q, view.yMax, { color: 'rgba(226, 232, 240, 0.25)', width: 1 });
      drawPoint(ctx, view, q, tr, { color: ECON.revenueLine, r: 5 });
      drawPoint(ctx, view, q, profit, { color: ECON.averageCost, r: 5 });
      drawLegend(ctx, width, [['revenue', ECON.revenueLine], ['cost', ECON.marginalCost], ['profit', ECON.averageCost]]);
    },
    [q, mcLevel]
  );

  const setFromPx = (view: PlotView | null, px: number) => {
    if (!view) return;
    setTarget(null);
    setQ(clamp(view.wx(px), 0, Q_MAX));
  };
  const priceDrag = useCanvasDrag((px) => setFromPx(priceView.current, px));
  const moneyDrag = useCanvasDrag((px) => setFromPx(moneyView.current, px));

  const atBest = Math.abs(q - best.quantity) < 0.6;
  const e = q > 0 ? elasticity(m, q) : Infinity;
  let message: React.ReactNode;
  if (atBest) {
    message = <>Marginal revenue equals marginal cost: the last unit adds exactly as much revenue as cost. The monopolist sells {num(best.quantity)} units at {money(best.price)} for a profit of {money(bestProfit)}. Notice the price is well above marginal cost.</>;
  } else if (mr > mcLevel) {
    message = <>One more unit would bring in {money(mr, true)} of extra revenue (less than its {money(p, true)} price, since the price falls on every unit) but cost only {money(mcLevel)}. Sell more.</>;
  } else if (mr > 0) {
    message = <>The extra revenue from one more unit, {money(mr, true)}, is now below its {money(mcLevel)} cost. Sell less, and charge more.</>;
  } else {
    message = <>Marginal revenue is negative: selling more would actually reduce revenue, because the price cut on all units outweighs the extra sale. Demand is inelastic here (elasticity {num(e, 2)}), and no monopolist ever operates on this stretch.</>;
  }

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-2">
        <canvas
          ref={priceRef}
          className="block w-full cursor-ew-resize"
          style={{ height: CHART_HEIGHT, touchAction: 'none' }}
          role="img"
          aria-label={`Demand, marginal revenue and marginal cost. At quantity ${num(q)} the price is ${money(p)} and marginal revenue is ${money(mr)}.`}
          {...priceDrag}
        />
        <canvas
          ref={moneyRef}
          className="block w-full cursor-ew-resize border-t md:border-l md:border-t-0"
          style={{ height: CHART_HEIGHT, touchAction: 'none' }}
          role="img"
          aria-label={`Total revenue, cost and profit against quantity; profit is ${money(profit)} at quantity ${num(q)}.`}
          {...moneyDrag}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={money(p)} label="price" tone="blue" />
          <DemoStat value={money(tr)} label="total revenue" tone="violet" />
          <DemoStat value={money(mr, true)} label="marginal revenue" tone="fuchsia" alarming={mr < 0} />
          <DemoStat value={money(profit)} label="profit" tone="emerald" alarming={profit < 0} />
          <DemoStat value={Number.isFinite(e) ? num(e, 2) : '∞'} label="price elasticity of demand" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Quantity" value={q} displayValue={num(q)} min={0} max={Q_MAX} step={0.5} onValueChange={(v) => { setTarget(null); setQ(v); }} />
          <LabeledSlider label="Marginal cost" value={mcLevel} displayValue={money(mcLevel)} min={0} max={70} step={1} tone="teal" onValueChange={setMcLevel} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setTarget(best.quantity)}>
            Find the best quantity
          </ActionButton>
          <ToggleButton pressed={showEffects} onPressedChange={setShowEffects} tone="rose">
            Why MR is below price
          </ToggleButton>
        </div>
        <DemoNote>
          Demand is P = 100 − Q, so revenue is 100Q − Q² and marginal revenue is 100 − 2Q: the MR line starts at the same
          height as demand but falls twice as fast. The strips show selling {STEP} more units at once.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
