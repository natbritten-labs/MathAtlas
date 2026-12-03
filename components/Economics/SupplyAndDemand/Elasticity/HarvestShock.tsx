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
} from '@/components/shared/DemoControls';
import { clamp, drawPoint, drawScreenText, drawSegment, useCanvas, type PlotView } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { demandPrice, demandThrough } from '@/lib/economics/supply-and-demand/curves';
import { percentChange } from '@/lib/economics/supply-and-demand/elasticity';
import {
  BOLD_FONT,
  SMALL_FONT,
  clearChart,
  drawDemandCurve,
  drawGuides,
  drawMarketAxes,
  fillPolygon,
  marketView,
  money,
  num,
  percent,
  useCanvasDrag,
} from '../shared/marketChart';

/**
 * Once a harvest is in, supply is a vertical line: the crop has to be sold
 * for whatever it will fetch. A good or bad harvest slides that line, and the
 * elasticity of demand decides whether the price barely moves or swings
 * wildly, and whether farmers as a group earn more from a bad year than a
 * good one (Gregory King's observation about English grain, 1690s).
 */

const HEIGHT = 380;
const Q_MAX = 80;
const P_MAX = 14;
const Q0 = 50;
const P0 = 6;

export function HarvestShock() {
  const [elasticity, setElasticity] = useState(0.4);
  const [shock, setShock] = useState(-20);
  const viewRef = useRef<PlotView | null>(null);

  const D = demandThrough(Q0, P0, elasticity);
  const harvest = Q0 * (1 + shock / 100);
  const price = Math.max(0, demandPrice(D, harvest));
  const revenue0 = P0 * Q0;
  const revenue1 = price * harvest;

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = marketView(width, height, Q_MAX, P_MAX);
      viewRef.current = view;
      clearChart(ctx, width, height);
      drawMarketAxes(ctx, view, { xLabel: 'Grain harvest (million bushels)', yLabel: 'Price per bushel ($)' });
      fillPolygon(ctx, view, [[0, 0], [harvest, 0], [harvest, price], [0, price]], ECON.revenue);
      ctx.save();
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(view.sx(0), view.sy(P0), view.sx(Q0) - view.sx(0), view.sy(0) - view.sy(P0));
      ctx.restore();
      drawDemandCurve(ctx, view, D);
      if (shock !== 0) {
        drawSegment(ctx, view, Q0, 0, Q0, P_MAX, { color: 'rgba(251, 146, 60, 0.35)', dash: [6, 5], width: 2 });
        drawPoint(ctx, view, Q0, P0, { color: ECON.muted, r: 5, hollow: true });
      }
      drawSegment(ctx, view, harvest, 0, harvest, P_MAX, { color: ECON.supply, width: 3 });
      drawScreenText(ctx, 'S (this harvest)', view.sx(harvest) + 6, view.sy(P_MAX) + 4, { color: ECON.supply, font: BOLD_FONT });
      drawGuides(ctx, view, harvest, price);
      drawPoint(ctx, view, harvest, price, { color: ECON.equilibrium, r: 7 });
      drawScreenText(ctx, `farm revenue ${money(revenue1, 0)}m`, view.sx(harvest / 2), view.sy(price / 2), {
        color: ECON.revenueLine, align: 'center', baseline: 'middle', font: SMALL_FONT,
      });
      drawScreenText(ctx, 'drag the harvest', width - 20, height - 54, { color: ECON.muted, align: 'right', font: SMALL_FONT });
    },
    [elasticity, shock]
  );

  const drag = useCanvasDrag((px) => {
    const view = viewRef.current;
    if (!view) return false;
    setShock(Math.round(clamp((view.wx(px) / Q0 - 1) * 100, -30, 30)));
  });

  const dp = percentChange(P0, price);
  const dr = percentChange(revenue0, revenue1);

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-ew-resize"
        style={{ height: HEIGHT, touchAction: 'none' }}
        role="img"
        aria-label={`Grain market: harvest ${num(harvest, 0)} million bushels sells at ${money(price)}; farm revenue changes by ${percent(dr, 1)}.`}
        {...drag}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${shock > 0 ? '+' : ''}${shock}%`} label="harvest" tone="orange" />
          <DemoStat value={percent(dp, 1)} label={`price (now ${money(price)})`} tone="amber" />
          <DemoStat value={percent(dr, 1)} label="farmers’ total revenue" tone={dr >= 0 ? 'emerald' : 'rose'} />
          <DemoStat value={num(elasticity, 2)} label="price elasticity of demand (size)" tone="cyan" />
        </div>
        <DemoCallout>
          {shock === 0 ? (
            'Drag the harvest line or use the slider to make it a good or a bad year.'
          ) : price === 0 ? (
            'The crop is so large that it cannot all be sold at any positive price on this demand curve. In practice farmers would leave some of it to rot in the fields.'
          ) : (
            <>
              A {Math.abs(shock)}% {shock < 0 ? 'smaller' : 'larger'} harvest moves the price {percent(Math.abs(dp), 0)}{' '}
              {dp > 0 ? 'up' : 'down'}.{' '}
              {(shock < 0) === dr > 0
                ? `Demand is inelastic, so the price swing outweighs the quantity change: a ${shock < 0 ? 'bad harvest makes farmers richer' : 'bumper crop leaves farmers poorer'} as a group.`
                : `Demand is elastic enough that the quantity change dominates: a ${shock < 0 ? 'bad harvest' : 'bumper crop'} ${shock < 0 ? 'lowers' : 'raises'} farmers’ revenue.`}
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider
            label="Harvest compared with a normal year"
            value={shock}
            displayValue={`${shock > 0 ? '+' : ''}${shock}%`}
            min={-30}
            max={30}
            step={1}
            onValueChange={setShock}
            tone="orange"
          />
          <LabeledSlider
            label="Price elasticity of demand at the normal year"
            value={elasticity}
            displayValue={num(elasticity, 2)}
            min={0.3}
            max={2.5}
            step={0.05}
            onValueChange={setElasticity}
            tone="cyan"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setElasticity(0.3)}>Staple food (inelastic)</ActionButton>
          <ActionButton onClick={() => setElasticity(1)}>Unit elastic</ActionButton>
          <ActionButton onClick={() => setElasticity(2)}>Many substitutes (elastic)</ActionButton>
        </div>
        <DemoNote>
          Demand is a straight line through a normal year of 50 million bushels at $6, turned to the chosen elasticity.
          The dashed rectangle is a normal year’s revenue, the violet one this year’s.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
